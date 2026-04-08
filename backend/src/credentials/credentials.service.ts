import { Injectable, Logger } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { PrismaService } from '../config/prisma.service';
import { CredentialType } from '@prisma/client';

@Injectable()
export class CredentialsService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly key: Buffer;
  private readonly logger = new Logger(CredentialsService.name);

  constructor(private prisma: PrismaService) {
    const secret = process.env.ENCRYPTION_KEY;
    if (!secret) {
      throw new Error('ENCRYPTION_KEY environment variable is required');
    }
    if (secret.length < 32) {
      throw new Error('ENCRYPTION_KEY must be at least 32 characters');
    }
    // 使用环境特定salt，或随机生成并存储
    const salt = process.env.ENCRYPTION_SALT || randomBytes(16).toString('hex');
    this.key = scryptSync(secret, salt, 32);
  }

  async create(data: {
    name: string;
    type: CredentialType;
    value: string;
    ownerId: string;
  }) {
    const { encryptedValue, iv } = this.encrypt(data.value);

    return this.prisma.credential.create({
      data: {
        name: data.name,
        type: data.type,
        value: encryptedValue,
        iv,
        ownerId: data.ownerId,
      },
    });
  }

  async findAll(ownerId: string) {
    return this.prisma.credential.findMany({
      where: { ownerId },
      select: {
        id: true,
        name: true,
        type: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string, ownerId: string) {
    const credential = await this.prisma.credential.findFirst({
      where: { id, ownerId },
    });

    if (!credential) {
      return null;
    }

    return {
      ...credential,
      value: this.decrypt(credential.value, credential.iv),
    };
  }

  async update(id: string, ownerId: string, data: { name?: string; value?: string }) {
    // 先验证所有权
    const existing = await this.prisma.credential.findFirst({
      where: { id, ownerId },
    });

    if (!existing) {
      throw new Error('Credential not found or access denied');
    }

    const updateData: any = {};

    if (data.name) {
      updateData.name = data.name;
    }

    if (data.value) {
      const { encryptedValue, iv } = this.encrypt(data.value);
      updateData.value = encryptedValue;
      updateData.iv = iv;
    }

    return this.prisma.credential.update({
      where: { id },
      data: updateData,
    });
  }

  async delete(id: string, ownerId: string) {
    // 先验证所有权
    const existing = await this.prisma.credential.findFirst({
      where: { id, ownerId },
    });

    if (!existing) {
      throw new Error('Credential not found or access denied');
    }

    return this.prisma.credential.delete({
      where: { id },
    });
  }

  async getDecryptedCredentials(ownerId: string, types?: CredentialType[]) {
    const credentials = await this.prisma.credential.findMany({
      where: {
        ownerId,
        type: types ? { in: types } : undefined,
      },
    });

    const result: Record<string, string> = {};
    for (const cred of credentials) {
      result[`${cred.type}_${cred.name}`] = this.decrypt(cred.value, cred.iv);
    }

    return result;
  }

  private encrypt(text: string): { encryptedValue: string; iv: string } {
    const iv = randomBytes(16);
    const cipher = createCipheriv(this.algorithm, this.key, iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
      encryptedValue: encrypted + authTag.toString('hex'),
      iv: iv.toString('hex'),
    };
  }

  private decrypt(encryptedValue: string, ivHex: string): string {
    const iv = Buffer.from(ivHex, 'hex');
    const encrypted = encryptedValue.slice(0, -32);
    const authTag = Buffer.from(encryptedValue.slice(-32), 'hex');

    const decipher = createDecipheriv(this.algorithm, this.key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}
