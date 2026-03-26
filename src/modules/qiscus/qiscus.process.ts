import { ConfigApiService } from '@common/config/api/api.service';
import { CommonService } from '@common/services/services.service';
import {
  Processor,
  InjectQueue,
  OnQueueCompleted,
  Process,
} from '@nestjs/bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Job, Queue } from 'bull';
import axios from 'axios';
import * as moment from 'moment';
import * as fs from 'fs';
import * as appRoot from 'app-root-path';
import {
  IQiscusIncomingMessageQueue,
  IQiscusOutgoingMessageQueue,
  IResultIncomingMessageQueue,
} from 'src/interfaces/qiscus.interface';
import { IDownloadPhoto, ParsedText } from 'src/interfaces/common.interface';
import { OutgoingMessageRepository } from 'src/databases/logs-db/outgoing-message/outgoing-message.repository';

@Processor('incoming_message')
export class ProcessIncomingMessage {
  constructor(
    private readonly configApiService: ConfigApiService,
    @InjectQueue('outgoing_message') private outgoingMessageQueue: Queue,
  ) {}

  @Process()
  async processIncomingMessage(
    job: Job<IQiscusIncomingMessageQueue>,
  ): Promise<IQiscusOutgoingMessageQueue> {
    try {
      const { name, message, sender, rcvdTime, photo, messageId, qiscusWa } =
        job.data;

      const media = '300';
      const currentDate =
        rcvdTime == '0' ? new Date() : new Date(parseInt(rcvdTime) * 1000);
      const formatRcvdTime = moment(currentDate).format('YYYY-MM-DD HH:mm:ss');

      const body = {
        waName: name,
        sender: sender,
        message: message,
        rcvdTime: formatRcvdTime,
        media: media,
        photo: photo,
      };

      const sendRequest = await axios.post(
        this.configApiService.VALIDATION_SERVICE_URL,
        body,
        {
          headers: {
            'api-user': process.env.API_USER,
            'api-key': process.env.API_KEY,
          },
        },
      );

      const reply = sendRequest?.data?.data.reply
        ? sendRequest.data.data.reply
        : '';
      const isJson = sendRequest?.data?.data?.isJson;
      const type = sendRequest?.data?.data?.replyType;

      return {
        messageId,
        senderFrom: qiscusWa,
        sender,
        media,
        timestamp: formatRcvdTime,
        message,
        reply,
        isJson,
        type,
      };
    } catch (error) {
      throw new Error('Incoming Message: ' + error);
    }
  }

  @OnQueueCompleted()
  async onCompleted(
    job: Job<IResultIncomingMessageQueue>,
    result: IResultIncomingMessageQueue,
  ) {
    await this.outgoingMessageQueue.add(result, {
      attempts: 10, // If job fails it will retry till 5 times
      backoff: 5000, // static 5 sec delay between retry,
      timeout: 60000,
    });
  }
}

@Processor('outgoing_message')
export class ProcessOutgoingMessage {
  constructor(
    private readonly commonService: CommonService,
    private readonly configApiService: ConfigApiService,
  ) {}
  @InjectRepository(OutgoingMessageRepository, 'logs_connection')
  private outgoingMessageRepository: OutgoingMessageRepository;

  @Process()
  async processReplyMessage(job: Job<IQiscusOutgoingMessageQueue>) {
    const { sender, senderFrom, reply, messageId, isJson, type } = job.data;

    const replyType = type === 'template' ? 2 : 1;
    const recipient_id = this.commonService.changePhone(sender, '62');
    const baseConfig = {
      headers: {
        'Qiscus-App-Id': this.configApiService.QISCUS_APP_ID,
        'Qiscus-Secret-Key': this.configApiService.QISCUS_SECRET_KEY,
        'Content-Type': 'application/json',
      },
    };

    const insertPushMessage = await this.outgoingMessageRepository.insert({
      messageId,
      message: reply,
      from: senderFrom,
      to: +recipient_id,
      template: '',
      type: replyType,
      status: 0,
      sendDate: '',
    });

    const pushMessageId = insertPushMessage.raw.insertedId;
    const submitDate = moment().format('YYYY-MM-DD HH:mm:ss');

    let data: any;
    const dataArray: any[] = [];
    let parsedText: ParsedText;

    const createTextData = (recipient_id: string, body: string) => ({
      recipient_type: 'individual',
      to: recipient_id,
      type: 'text',
      text: { body },
    });

    const createButtonData = (
      recipient_id: string,
      body: string,
      buttons: any,
    ) => ({
      recipient_type: 'individual',
      to: recipient_id,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: body },
        action: { buttons },
      },
    });

    const sendDataArray = async (dataArray: any[]) => {
      for (const data of dataArray) {
        try {
          await axios.post(
            `https://multichannel.qiscus.com/whatsapp/v1/${this.configApiService.QISCUS_APP_ID}/${this.configApiService.QISCUS_CHANNEL_ID}/messages`,
            data,
            baseConfig,
          );
        } catch (error) {
          // Skip logging Facebook API errors for empty text body as they don't affect system functionality
          if (
            error.response?.data?.error?.message?.includes(
              "text['body'] is required",
            )
          ) {
            console.log('Skipped empty text message - not critical for system');
            return; // Skip this message without throwing error
          }
          console.error(error.response.data);
          throw new Error(error);
        }
      }
    };

    switch (type) {
      case 'text':
        if (isJson === 0) {
          data = createTextData(recipient_id, reply);
          dataArray.push(data);
        } else {
          parsedText = JSON.parse(reply);
          parsedText.text.forEach((body) => {
            data = createTextData(recipient_id, body);
            dataArray.push(data);
          });
        }
        break;

      case 'button':
        parsedText = JSON.parse(reply);
        parsedText.text.slice(0, -1).forEach((body) => {
          data = createTextData(recipient_id, body);
          dataArray.push(data);
        });
        data = createButtonData(
          recipient_id,
          parsedText.text.slice(-1)[0],
          parsedText.button,
        );
        dataArray.push(data);
        break;

      case 'mixed':
        parsedText = JSON.parse(reply);
        parsedText.image.forEach((link) => {
          data = {
            recipient_type: 'individual',
            to: recipient_id,
            type: 'image',
            image: { link },
          };
          dataArray.push(data);
        });
        parsedText.text.forEach((body, i) => {
          if (
            parsedText.button.length > 0 &&
            i === parsedText.text.length - 1
          ) {
            data = createButtonData(
              recipient_id,
              parsedText.text.slice(-1)[0],
              parsedText.button,
            );
          } else {
            data = createTextData(recipient_id, body);
          }

          dataArray.push(data);
        });
        break;

      case 'list':
        parsedText = JSON.parse(reply);
        data = {
          recipient_type: 'individual',
          to: recipient_id,
          type: 'interactive',
          interactive: {
            type: 'list',
            body: { text: parsedText.text },
            action: {
              button: parsedText.button,
              sections: [{ rows: parsedText.list }],
            },
          },
        };
        dataArray.push(data);
        break;

      case 'flow':
        parsedText = JSON.parse(reply);
        data = {
          recipient_type: 'individual',
          to: recipient_id,
          type: 'interactive',
          interactive: {
            type: 'flow',
            header: parsedText.header,
            body: parsedText.body,
            action: {
              name: 'flow',
              parameters: {
                ...parsedText.parameters,
                flow_message_version: '3',
              },
            },
          },
        };
        dataArray.push(data);
        break;

      default:
        break;
    }

    if (dataArray.length > 0) {
      await sendDataArray(dataArray);
    }

    await this.outgoingMessageRepository.update(
      {
        id: pushMessageId,
      },
      {
        status: 0,
        sendDate: submitDate,
        reason: '',
      },
    );

    return;
  }
}

@Processor('download_photo')
export class ProcessDownloadPhoto {
  constructor(
    private readonly configApiService: ConfigApiService,
    private readonly commonService: CommonService,
  ) {}

  @Process()
  async downloadPhoto(job: Job<IDownloadPhoto>): Promise<string> {
    const { filename, mediaId } = job.data;
    const tempPath = `${appRoot}/../temp`;

    try {
      if (!fs.existsSync(tempPath)) {
        fs.mkdirSync(tempPath);
      }

      const tempFilePath = `${tempPath}/${filename}`;
      const result = await this._processDownloadPhoto(mediaId, tempFilePath);

      if (result) {
        // Upload the image to S3
        await this.commonService.uploadToS3(tempFilePath, filename);

        // Delete the temporary file
        fs.unlinkSync(tempFilePath);
        return filename;
      }

      throw new Error('failed to download');
    } catch (error) {
      throw new Error('Download Photo' + error);
    }
  }

  private async _processDownloadPhoto(mediaId: string, filePath: string) {
    try {
      const url = `https://multichannel.qiscus.com/whatsapp/v1/${this.configApiService.QISCUS_APP_ID}/${this.configApiService.QISCUS_CHANNEL_ID}/media/${mediaId}`;
      const headers = {
        'Qiscus-App-Id': this.configApiService.QISCUS_APP_ID,
        'Qiscus-Secret-Key': this.configApiService.QISCUS_SECRET_KEY,
        'Content-Type': 'application/json',
      };

      const response = await axios({
        method: 'GET',
        url,
        headers,
        responseType: 'arraybuffer',
      });

      // Check status code
      if (response.status !== 200) {
        throw new Error(
          `Failed to download photo, status code: ${response.status}`,
        );
      }

      // Validate content type (assuming image/jpeg for example)
      const contentType = response.headers['content-type'];
      if (!contentType.startsWith('image/')) {
        throw new Error(`Unexpected content type: ${contentType}`);
      }

      fs.writeFileSync(filePath, response.data);
      return true;
    } catch (error) {
      throw new Error('Process Download Photo' + error);
    }
  }
}
