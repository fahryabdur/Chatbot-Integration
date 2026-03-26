import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ConfigApiService } from './api.service';
import configuration from './index';
import * as Joi from 'joi';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath:
        process.env.NODE_ENV === 'development'
          ? `.env.${process.env.NODE_ENV}`
          : `.env`,
      load: [configuration],
      validationSchema: Joi.object({
        ENV: Joi.string(),
        PORT: Joi.string(),
        VERSION: Joi.string(),
        NAME_PROGRAM: Joi.string(),
        SWAGGER_TITLE: Joi.string(),
        PROGRAM_ID: Joi.string(),
        KEYWORD: Joi.string(),
        DOMAIN_APP: Joi.string(),
        API_USER: Joi.string(),
        API_KEY: Joi.string(),
        VALIDATION_SERVICE_URL: Joi.string(),
        QISCUS_WA_GATEWAY_NUMBER: Joi.number(),
        QISCUS_APP_ID: Joi.string().allow(''),
        QISCUS_SECRET_KEY: Joi.string().allow(''),
        QISCUS_CHANNEL_ID: Joi.number().allow(''),
        QISCUS_TOKEN_UPLOAD: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAMESPACE: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAME_APPROVE_VOUCHER: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAME_APPROVE_PULSA: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAME_APPROVED_WA_HARDPRIZE: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAME_APPROVED_WA_PRIZE: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAME_REJECT_WA_KTP: Joi.string().allow(''),
        QISCUS_TEMPLATE_NAME_REJECT_WA: Joi.string().allow(''),
        QISCUS_SEND_MESSAGE_URL: Joi.string().allow(''),
        QISCUS_UPLOAD_URL: Joi.string().allow(''),
        AWS_BUCKET_NAME: Joi.string().allow(''),
        AWS_BUCKET_URL: Joi.string().allow(''),
        AWS_ACCESS_KEY: Joi.string().allow(''),
        AWS_SECRET_ACCESS_KEY: Joi.string().allow(''),
      }),
    }),
  ],
  providers: [ConfigService, ConfigApiService],
  exports: [ConfigService, ConfigApiService],
})
export class ConfigApiModule {}
