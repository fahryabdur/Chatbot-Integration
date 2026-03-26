import { ConfigApiService } from '@common/config/api/api.service';
import { OnQueueFailed, Process, Processor } from '@nestjs/bull';
import { BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import { Job } from 'bull';
import { PushMessageRepository } from 'src/databases/logs-db/push-message/push-message.repository';
import {
  IPushTemplateProcessParams,
  IQiscusReplyMessage,
} from 'src/dto/admin.dto';

@Processor('push_template')
export class ProcessPushTemplate {
  constructor(private readonly appConfig: ConfigApiService) {}
  @InjectRepository(PushMessageRepository, 'logs_connection')
  private pushMessageRepository: PushMessageRepository;

  @Process()
  async processPushTemplate(job: Job<IPushTemplateProcessParams>) {
    const { to, namespace, components, name, pushMessageId } = job.data;
    const configPush = {
      headers: {
        'Qiscus-App-Id': `${this.appConfig.QISCUS_APP_ID}`,
        'Qiscus-Secret-Key': `${this.appConfig.QISCUS_SECRET_KEY}`,
        'content-type': 'application/json',
      },
    };

    const requestDataPush = {
      to,
      type: 'template',
      template: {
        namespace,
        name,
        language: {
          policy: 'deterministic',
          code: 'id',
        },
        components,
      },
    };

    try {
      const response = await axios.post(
        `https://multichannel.qiscus.com/whatsapp/v1/${this.appConfig.QISCUS_APP_ID}/${this.appConfig.QISCUS_CHANNEL_ID}/messages`,
        requestDataPush,
        configPush,
      );

      if (response?.status < 400) {
        // Don't update status here - let webhook callback handle it
        return response.data;
      } else {
        // Handle non-200 status codes
        const errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        if (pushMessageId) {
          await this.pushMessageRepository.update(pushMessageId, {
            status: 2, // failed (sesuai permintaan: gagal = 2)
            error_message: errorMessage,
            error_code: response.status.toString(),
          });
        }
        throw new BadRequestException(errorMessage);
      }
    } catch (error) {
      // Log error to database
      if (pushMessageId) {
        const errorMessage =
          error.response?.data?.errors?.message ||
          error.response?.data?.error?.message ||
          error.response?.data?.message ||
          error.message ||
          'Unknown error';
        const errorCode =
          error.response?.status?.toString() || error.code || 'UNKNOWN';

        try {
          await this.pushMessageRepository.update(pushMessageId, {
            status: 2, // failed (sesuai permintaan: gagal = 2)
            error_message: errorMessage,
            error_code: errorCode,
          });
        } catch (updateError) {
          console.error('Failed to update push message:', updateError.message);
        }
      }

      // Log error for monitoring
      console.error('Push Template Error:', {
        pushMessageId,
        to,
        template: name,
        error: error.response?.data || error.message,
      });

      throw new BadRequestException(
        `Push template failed: ${error.response?.data?.error?.message || error.message}`,
      );
    }
  }

  @OnQueueFailed()
  async onFailed(job: Job<IPushTemplateProcessParams>, error: Error) {
    const { pushMessageId } = job.data;

    console.log('Queue failed handler triggered:', {
      jobId: job.id,
      pushMessageId,
      error: error.message,
    });

    if (pushMessageId) {
      try {
        // Check if error message already exists (from ProcessPushTemplate)
        const existingMessage =
          await this.pushMessageRepository.findOneById(pushMessageId);

        if (
          existingMessage &&
          existingMessage.error_message &&
          existingMessage.error_message !== ''
        ) {
          console.log(
            'Error message already exists, skipping queue failed handler update:',
            {
              existingError: existingMessage.error_message,
              existingCode: existingMessage.error_code,
            },
          );
          return; // Don't override existing error message
        }

        // Only update if no error message exists yet
        await this.pushMessageRepository.update(pushMessageId, {
          status: 2, // failed (sesuai permintaan: gagal = 2)
          error_message: error.message || 'Queue processing failed',
          error_code: 'QUEUE_FAILED',
        });
        console.log(
          'Successfully updated push message in queue failed handler',
        );
      } catch (updateError) {
        console.error(
          'Failed to update push message in queue failed handler:',
          updateError.message,
        );
      }
    }

    console.error('Push Template Queue Failed:', {
      jobId: job.id,
      pushMessageId,
      error: error.message,
    });
  }
}

@Processor('push_message')
export class ProcessPushMessage {
  constructor(private readonly appConfig: ConfigApiService) {}

  @Process()
  async processPushMessage(job: Job<IQiscusReplyMessage>) {
    const { text, to } = job.data;

    const baseConfig = {
      headers: {
        'Qiscus-App-Id': this.appConfig.QISCUS_APP_ID,
        'Qiscus-Secret-Key': this.appConfig.QISCUS_SECRET_KEY,
        'Content-Type': 'application/json',
      },
    };

    const data = {
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        body: text,
      },
    };

    await axios
      .post(
        `https://multichannel.qiscus.com/whatsapp/v1/${this.appConfig.QISCUS_APP_ID}/${this.appConfig.QISCUS_CHANNEL_ID}/messages`,
        data,
        baseConfig,
      )
      .catch((v) => {
        throw new Error(v);
      });
    return null;
  }
}
