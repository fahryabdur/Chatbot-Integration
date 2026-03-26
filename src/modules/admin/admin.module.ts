import { BullAdapter } from '@bull-board/api/bullAdapter';
import { BullBoardModule } from '@bull-board/nestjs';
import { ConfigApiModule } from '@common/config/api/api.module';
import { LogsDbModule } from '@common/config/db/logs-db/logs-db.module';
import { ProjectDbModule } from '@common/config/db/project-db/project-db.module';
import { CommonService } from '@common/services/services.service';
import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { PushMessageModule } from 'src/databases/logs-db/push-message/push-message.module';
import { SessionModule } from 'src/databases/logs-db/session/session.module';
import { AllocationModule } from 'src/databases/project-db/allocation/allocation.module';
import { BlackListModule } from 'src/databases/project-db/black_list/black_list.module';
import { EntriesModule } from 'src/databases/project-db/entries/entries.module';
import { InvalidReasonModule } from 'src/databases/project-db/invalid_reason/invalid_reason.module';
import { PrizeModule } from 'src/databases/project-db/prize/prize.module';
import { ReplyModule } from 'src/databases/project-db/reply/reply.module';
import { TransactionModule } from 'src/databases/project-db/transaction/transaction.module';
import { UsersModule } from 'src/databases/project-db/user/user.module';
import { UserMobileModule } from 'src/databases/project-db/user_mobile/user_mobile.module';
import { WinnerModule } from 'src/databases/project-db/winner/winner.module';
import { GeneralParameterModule } from '../../databases/project-db/general_parameter/general_parameter.module';
import { AdminController } from './admin.controller';
import { ProcessPushMessage, ProcessPushTemplate } from './admin.process';
import { AdminService } from './admin.service';

@Module({
  imports: [
    ConfigApiModule,
    ProjectDbModule,
    LogsDbModule,
    PushMessageModule,
    SessionModule,
    SessionModule,
    EntriesModule,
    ReplyModule,
    BlackListModule,
    PrizeModule,
    WinnerModule,
    InvalidReasonModule,
    EntriesModule,
    GeneralParameterModule,
    UsersModule,
    UserMobileModule,
    TransactionModule,
    AllocationModule,
    BullModule.registerQueue(
      {
        name: 'push_message',
      },
      {
        name: 'push_template',
      },
    ),
    BullBoardModule.forFeature({
      name: 'push_message',
      adapter: BullAdapter, //or use BullAdapter if you're using bull instead of bullMQ
    }),
  ],

  controllers: [AdminController],
  providers: [
    AdminService,
    CommonService,
    ProcessPushMessage,
    ProcessPushTemplate,
  ],
})
export class AdminModule {}
