import { TransformInterceptor } from '@common/interceptors/transform.interceptor';
import { Body, Controller, Post, UseInterceptors } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { QiscusBodyDTO } from 'src/dto/qiscus.dto';
import { QiscusService } from './qiscus.service';

@UseInterceptors(TransformInterceptor)
@ApiExcludeController()
@Controller('/api/qiscus')
export class QiscusController {
  constructor(private readonly qiscusService: QiscusService) {}

  @Post('')
  async onIncoming(@Body() body: QiscusBodyDTO) {
    return await this.qiscusService.onIncoming(body);
  }
}
