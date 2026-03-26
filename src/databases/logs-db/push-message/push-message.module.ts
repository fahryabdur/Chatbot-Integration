import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PushMessage } from './push-message.entity';
import { PushMessageRepository } from './push-message.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PushMessage], 'logs_connection')],
  providers: [PushMessageRepository],
  exports: [TypeOrmModule, PushMessageRepository],
})
export class PushMessageModule {}
