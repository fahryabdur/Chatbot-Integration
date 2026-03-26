import { ExpressAdapter } from '@bull-board/express';
import { BullBoardModule } from '@bull-board/nestjs';
import { LogsDbModule } from '@common/config/db/logs-db/logs-db.module';
import { LogsDbService } from '@common/config/db/logs-db/logs-db.service';
import { CommonService } from '@common/services/services.service';
import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigApiModule } from './common/config/api/api.module';
import { ProjectDbModule } from './common/config/db/project-db/project-db.module';
import { ProjectDbService } from './common/config/db/project-db/project-db.service';
import { CommonModule } from './common/services/services.module';
import { AdminModule } from './modules/admin/admin.module';
import { QiscusModule } from './modules/qiscus/qiscus.module';

@Module({
  imports: [
    ConfigApiModule,
    CommonModule,
    ProjectDbModule,
    TypeOrmModule.forRootAsync({
      imports: [ProjectDbModule],
      inject: [ProjectDbService],
      // Use useFactory, useClass, or useExisting
      // to configure the DataSourceOptions.
      useFactory: (config: ProjectDbService) => config.typeORMConfig(),
      // dataSource receives the configured DataSourceOptions
      // and returns a Promise<DataSource>.
      dataSourceFactory: async (options) => {
        const dataSource = new DataSource(options);
        await dataSource.initialize();
        return dataSource;
      },
    }),
    LogsDbModule,
    TypeOrmModule.forRootAsync({
      name: 'logs_connection',
      imports: [LogsDbModule],
      inject: [LogsDbService],
      // Use useFactory, useClass, or useExisting
      // to configure the DataSourceOptions.
      useFactory: (config: LogsDbService) => config.typeORMConfig(),
      // dataSource receives the configured DataSourceOptions
      // and returns a Promise<DataSource>.
      dataSourceFactory: async (options) => {
        const dataSource = new DataSource(options);
        await dataSource.initialize();
        return dataSource;
      },
    }),
    BullModule.forRoot({
      redis: {
        host: 'localhost',
        port: 6379,
      },
    }),
    BullBoardModule.forRoot({
      route: '/admin/queues',
      adapter: ExpressAdapter, // Or FastifyAdapter from `@bull-board/fastify`
    }),
    QiscusModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService, CommonService],
})
export class AppModule {}
