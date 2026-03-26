import { BullAdapter } from '@bull-board/api/bullAdapter';
import { BullBoardModule } from '@bull-board/nestjs';
import { ConfigApiModule } from '@common/config/api/api.module';
import { LogsDbModule } from '@common/config/db/logs-db/logs-db.module';
import { ProjectDbModule } from '@common/config/db/project-db/project-db.module';
import { CommonService } from '@common/services/services.service';
import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { IncomingMessageModule } from 'src/databases/logs-db/incoming-message/incoming-message.module';
import { OutgoingMessageModule } from 'src/databases/logs-db/outgoing-message/outgoing-message.module';
import { PushMessageModule } from 'src/databases/logs-db/push-message/push-message.module';
import { SessionModule } from 'src/databases/logs-db/session/session.module';
import { BlackListModule } from 'src/databases/project-db/black_list/black_list.module';
import { EntriesModule } from 'src/databases/project-db/entries/entries.module';
import { ReplyModule } from 'src/databases/project-db/reply/reply.module';
import { QiscusController } from './qiscus.controller';
import {
  ProcessDownloadPhoto,
  ProcessIncomingMessage,
  ProcessOutgoingMessage,
} from './qiscus.process';
import { QiscusService } from './qiscus.service';

@Module({
  imports: [
    ConfigApiModule,
    ProjectDbModule,
    LogsDbModule,
    IncomingMessageModule,
    OutgoingMessageModule,
    PushMessageModule,
    SessionModule,
    EntriesModule,
    ReplyModule,
    BlackListModule,
    BullModule.registerQueue(
      {
        name: 'incoming_message',
      },
      {
        name: 'outgoing_message',
      },
      {
        name: 'download_photo',
      },
    ),
    BullBoardModule.forFeature(
      {
        name: 'incoming_message',
        adapter: BullAdapter, //or use BullAdapter if you're using bull instead of bullMQ
      },
      {
        name: 'outgoing_message',
        adapter: BullAdapter, //or use BullAdapter if you're using bull instead of bullMQ
      },
      {
        name: 'download_photo',
        adapter: BullAdapter, //or use BullAdapter if you're using bull instead of bullMQ
      },
    ),
  ],

  controllers: [QiscusController],
  providers: [
    QiscusService,
    CommonService,
    ProcessIncomingMessage,
    ProcessOutgoingMessage,
    ProcessDownloadPhoto,
  ],
})
export class QiscusModule {}
