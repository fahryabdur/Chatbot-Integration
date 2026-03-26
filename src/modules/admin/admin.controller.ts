import { TransformInterceptor } from '@common/interceptors/transform.interceptor';
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminBodyDTO, AdminBodyRejectDTO } from 'src/dto/admin.dto';
import { Admin } from 'typeorm';
import { AdminService } from './admin.service';

@UseInterceptors(TransformInterceptor)
@ApiTags('Admin')
@Controller('/api/admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('/approval')
  async onApproval(@Body() body: AdminBodyDTO) {
    return await this.adminService.onApproval(body);
  }

  @Post('/reject')
  async onReject(@Body() body: AdminBodyRejectDTO) {
    return await this.adminService.onReject(body);
  }

  @Post('/sendResiTemplate')
  async onResiTemplate(@Body() body: AdminBodyDTO) {
    return await this.adminService.onResi(body);
  }

  @Get('/lastReminder')
  async lastReminder() {
    return await this.adminService.lastReminder();
  }

  @Get('/lastMinuteReminder')
  async lastMinuteReminder() {
    return await this.adminService.lastMinuteReminder();
  }

  @Get('/idle')
  async idle() {
    return await this.adminService.idle();
  }
}
