import { Module } from '@nestjs/common';
import { ProjectDbService } from './project-db.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import configuration from './index';
import * as Joi from 'joi';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath:
        process.env.NODE_ENV === 'development'
          ? `.env.${process.env.NODE_ENV}`
          : '.env',
      load: [configuration],
      validationSchema: Joi.object({
        HOST: Joi.string(),
        USER: Joi.string(),
        PASS: Joi.string().allow(''),
        PORT: Joi.string(),
        NAME: Joi.string(),
      }),
    }),
  ],
  providers: [ConfigService, ProjectDbService],
  exports: [ConfigService, ProjectDbService],
})
export class ProjectDbModule {}
