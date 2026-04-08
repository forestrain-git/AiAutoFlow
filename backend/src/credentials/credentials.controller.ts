import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { CredentialsService } from './credentials.service';
import { CredentialType } from '@prisma/client';

@Controller('credentials')
export class CredentialsController {
  constructor(private credentialsService: CredentialsService) {}

  @Post()
  async create(@Body() data: {
    name: string;
    type: CredentialType;
    value: string;
    ownerId: string;
  }) {
    return this.credentialsService.create(data);
  }

  @Get()
  async findAll(@Query('ownerId') ownerId: string) {
    return this.credentialsService.findAll(ownerId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Query('ownerId') ownerId: string) {
    return this.credentialsService.findOne(id, ownerId);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Query('ownerId') ownerId: string,
    @Body() data: { name?: string; value?: string },
  ) {
    return this.credentialsService.update(id, ownerId, data);
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Query('ownerId') ownerId: string) {
    return this.credentialsService.delete(id, ownerId);
  }
}
