import { Module } from '@nestjs/common';
import { CommonService } from './services.service';
import { ConfigApiModule } from '@common/config/api/api.module';
import { LogsDbModule } from '@common/config/db/logs-db/logs-db.module';

@Module({
  imports: [ConfigApiModule, LogsDbModule],
  providers: [CommonService],
})
export class CommonModule {}
