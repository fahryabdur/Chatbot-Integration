import { ConfigApiService } from '@common/config/api/api.service';
import { CommonService } from '@common/services/services.service';
import { InjectQueue } from '@nestjs/bull';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bull';
import { IncomingMessageRepository } from 'src/databases/logs-db/incoming-message/incoming-message.repository';
import { PushMessageRepository } from 'src/databases/logs-db/push-message/push-message.repository';
import { SessionRepository } from 'src/databases/logs-db/session/session.repository';
import { BlackListRepository } from 'src/databases/project-db/black_list/black_list.repository';
import { ReplyRepository } from 'src/databases/project-db/reply/reply.repository';
import { QiscusBodyDTO } from 'src/dto/qiscus.dto';
import {
  IQiscusDownloadPhotoQueue,
  IQiscusIncomingMessageQueue,
} from 'src/interfaces/qiscus.interface';
import { LessThan } from 'typeorm';

@Injectable()
export class QiscusService {
  constructor(
    private readonly configApiService: ConfigApiService,
    private readonly commonService: CommonService,
    private readonly moduleRef: ModuleRef,
    @InjectQueue('incoming_message') private incomingMessageQueue: Queue,
    @InjectQueue('outgoing_message') private outgoingMessageQueue: Queue,
    @InjectQueue('download_photo') private downloadPhotoQueue: Queue,
  ) {}

  @InjectRepository(ReplyRepository)
  private replyRepository: ReplyRepository;
  @InjectRepository(IncomingMessageRepository, 'logs_connection')
  private incomingMessageRepository: IncomingMessageRepository;
  @InjectRepository(SessionRepository, 'logs_connection')
  private sessionRepository: SessionRepository;
  @InjectRepository(PushMessageRepository, 'logs_connection')
  private pushMessageRepository: PushMessageRepository;
  @InjectRepository(BlackListRepository)
  private blackListRepository: BlackListRepository;

  public async onIncoming(body: QiscusBodyDTO) {
    const qiscusWa = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;

    let text = '';
    let mediaExt = '';
    let filename = '';
    let blackListProfile = false;

    // Handle webhook status updates
    if (body.statuses && body.statuses.length > 0) {
      return await this.handleStatusUpdate(body.statuses);
    }

    const profileName = body.contacts[0].profile.name
      ? this.commonService.convertEmoji(body.contacts[0].profile.name)
      : '';
    const bodyMessage = body.messages[0];
    const message = bodyMessage.text?.body || '';
    const messageId = bodyMessage.id || '';
    const timestamp = bodyMessage.timestamp || '0';
    const sender = bodyMessage.from;
    const messageType = bodyMessage.type;

    if (!sender) {
      throw new BadRequestException('parameter not valid!');
    }

    // check if blacklist user
    const checkUser = await this.blackListRepository.findOne({
      where: {
        sender: sender,
      },
    });

    if (checkUser && checkUser.sender) {
      blackListProfile = true;
    }

    const randStr = await this.commonService.randString(
      5,
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
      '',
    );

    switch (messageType) {
      case 'text':
        text = message ? this.commonService.convertEmoji(message) : '';
        break;
      case 'image':
        const { id, mime_type, caption } = bodyMessage[messageType];

        mediaExt = mime_type.split('/')[1];
        filename = `${sender}_${randStr}_${new Date().getTime()}.${mediaExt}`;
        text = caption ? this.commonService.convertEmoji(caption) : '';

        const paramDownloadPhoto: IQiscusDownloadPhotoQueue = {
          sender,
          filename,
          mediaId: id,
        };

        if (!blackListProfile) {
          await this.downloadPhotoQueue.add(paramDownloadPhoto, {
            attempts: 10, // If job fails it will retry till 5 times
            backoff: 5000, // static 5 sec delay between retry,
            timeout: 60000,
          });
        }

        break;

      case 'video':
        text = `VIDEO#`;
        break;
      case 'document':
        text = `DOCUMENT#`;
        break;
      case 'contacts':
        text = `CONTACTS#`;
        break;
      case 'sticker':
        text = `STICKER#`;
        break;
      case 'voice':
        text = `VOICE#`;
        break;
      case 'interactive':
        if (bodyMessage['interactive']?.type === 'button_reply') {
          text = `BUTTON#${bodyMessage[messageType].button_reply.id}`;
        }

        if (bodyMessage['interactive']?.type === 'list_reply') {
          text = `LIST#${bodyMessage[messageType].list_reply.id}`;
        }

        if (bodyMessage['interactive']?.type === 'nfm_reply') {
          const inputObject = JSON.parse(
            bodyMessage['interactive']?.nfm_reply?.response_json,
          );

          switch (inputObject['flow_token']) {
            case '1':
              text = `FLOW#${inputObject['fullName']}#${inputObject['noKTP']}#${inputObject['kota']}#${inputObject['phone']}`;
              break;
            case '3':
              text = `FLOW#${inputObject['coupon']}#${inputObject['place']}`;
              break;
            case '2':
              const id = inputObject['photo_coupon'][0].id;
              const mime_type =
                inputObject['photo_coupon'][0].mime_type.split('/')[1];
              filename = `${sender}_${randStr}_${new Date().getTime()}.${mime_type}`;
              const paramDownloadPhoto: IQiscusDownloadPhotoQueue = {
                sender,
                filename,
                mediaId: id,
              };

              if (!blackListProfile) {
                await this.downloadPhotoQueue.add(paramDownloadPhoto, {
                  attempts: 10, // If job fails it will retry till 5 times
                  backoff: 5000, // static 5 sec delay between retry,
                  timeout: 60000,
                });
              }

              text = `FLOW#${inputObject['coupon']}#${filename}`;
              break;
            case '3':
              for (const photos of inputObject['photos']) {
                const id = photos.id;
                const mime_type = photos.mime_type.split('/')[1];
                const filename = `${sender}_${randStr}_${new Date().getTime()}.${mime_type}`;

                const paramDownloadPhoto: IQiscusDownloadPhotoQueue = {
                  sender,
                  filename,
                  mediaId: id,
                };

                if (!blackListProfile) {
                  await this.downloadPhotoQueue.add(paramDownloadPhoto, {
                    attempts: 10, // If job fails it will retry till 10 times
                    backoff: 5000, // static 5 sec delay between retry,
                    timeout: 60000,
                  });
                }
              }
              text = `FLOW#${inputObject['photos'][0]}#${inputObject['photos'][1]}`;
              break;
            default:
              break;
          }
        }
        break;
      default:
        break;
    }

    // Skip processing for unsupported message types
    if (messageType === 'unsupported') {
      return { message: 'ok', data: { skipped: 'unsupported message type' } };
    }

    if (!blackListProfile) {
      await this.incomingMessageRepository.insert({
        message: text,
        from: qiscusWa,
        to: +sender,
        messageId,
        receiveTime: timestamp,
        mediaType: messageType,
        media: filename,
        waName: profileName,
      });
    }

    const validationQueueParam: IQiscusIncomingMessageQueue = {
      name: profileName,
      sender,
      message: text,
      rcvdTime: timestamp,
      photo: filename,
      messageType,
      messageId,
      qiscusWa,
    };

    await this.incomingMessageQueue.add(validationQueueParam, {
      attempts: 10,
      backoff: 5000,
      timeout: 60000,
    });

    return { message: 'ok', data: {} };
  }

  public async onIdle() {
    const currentTime = new Date().getTime();
    const getSession = await this.sessionRepository.find({
      where: {
        status: 1,
        expired: LessThan(currentTime),
      },
    });

    if (getSession.length < 1) {
      return 'all users sessions not expired';
    }

    const getReply = await this.replyRepository.findOne({
      where: {
        id: 18,
      },
    });

    for (let index = 0; index < getSession.length; index++) {
      const sender = getSession[index].sender;
      const reply = getReply.reply_message;

      await this.sessionRepository.update({ sender: sender }, { status: 0 });

      const requestData = {
        senderFrom: this.configApiService.QISCUS_WA_GATEWAY_NUMBER,
        sender: sender,
        reply: reply,
        template: '',
        messageId: '',
        isJson: 0,
        type: 'text',
      };

      await this.outgoingMessageQueue.add(requestData, {
        attempts: 10,
        backoff: 5000,
        timeout: 60000,
      });
    }

    return 'ok';
  }

  private async handleStatusUpdate(statuses: any[]) {
    for (const status of statuses) {
      const { status: messageStatus, recipient_id, errors, error } = status;

      // Find push message by recipient_id (phone number)
      // Look for messages with status 0 (created) or 1 (processing)
      // Use separate queries since TypeORM MongoDB doesn't support $or well
      const createdMessages = await this.pushMessageRepository.find({
        where: { to: +recipient_id, status: 0 },
        order: { created_at: 'DESC' },
        take: 1,
      });

      const processingMessages = await this.pushMessageRepository.find({
        where: { to: +recipient_id, status: 1 },
        order: { created_at: 'DESC' },
        take: 1,
      });

      // Combine and sort by created_at
      const pushMessages = [...createdMessages, ...processingMessages]
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        )
        .slice(0, 1);

      if (pushMessages.length > 0) {
        const pushMessage = pushMessages[0];

        let newStatus = 1; // Default to processing
        let errorMessage = '';
        let errorCode = '';

        switch (messageStatus) {
          case 'sent':
            newStatus = 1; // Success (sesuai permintaan: berhasil = 1)
            break;
          case 'delivered':
            newStatus = 1; // Success (sesuai permintaan: berhasil = 1)
            break;
          case 'read':
            newStatus = 1; // Success (sesuai permintaan: berhasil = 1)
            break;
          case 'failed':
            newStatus = 2; // Failed (sesuai permintaan: gagal = 2)

            // Check if there's additional error information in the status object
            let errorInfo: any = {};

            // Handle different error formats from Qiscus
            if (errors && Array.isArray(errors) && errors.length > 0) {
              // Format: status.errors array
              errorInfo = errors[0];
            } else if (error) {
              // Format: status.error object
              errorInfo = error;
            } else {
              // No specific error info, use default
              errorInfo = { message: 'Message delivery failed' };
            }

            errorMessage = errorInfo.message || 'Message delivery failed';
            errorCode = errorInfo.code || 'DELIVERY_FAILED';

            // Handle specific error messages from Qiscus
            if (errorMessage.includes('healthy ecosystem engagement')) {
              errorMessage =
                'Failed to send message: This message was not delivered to maintain healthy ecosystem engagement';
              errorCode = 'ECOSYSTEM_ENGAGEMENT_FAILED';
            } else if (errorMessage.includes('parameter text')) {
              errorMessage = `Failed to send message: ${errorMessage}`;
              errorCode = 'INVALID_PARAMETER';
            } else if (
              errorMessage.includes('Insufficient whatsapp balance') ||
              errorMessage.includes('insufficient balance')
            ) {
              errorMessage = `Failed to send message: ${errorMessage}`;
              errorCode = 'INSUFFICIENT_BALANCE';
            }

            break;
          default:
            // Handle other statuses or keep as processing
            break;
        }

        // Update push message status
        try {
          await this.pushMessageRepository.update(pushMessage.id, {
            status: newStatus,
            error_message: errorMessage,
            error_code: errorCode,
          });

          // Jika status berubah menjadi success (1), update push_count di winner table
          if (newStatus === 1 && pushMessage.winnerId) {
            try {
              // Import WinnerRepository untuk mengupdate push_count
              const { WinnerRepository } =
                await import('../../databases/project-db/winner/winner.repository');
              const winnerRepository = this.moduleRef.get(WinnerRepository);

              const currentWinner = await winnerRepository.findOne({
                where: { id: pushMessage.winnerId },
              });

              if (currentWinner && currentWinner.push_count < 1) {
                await winnerRepository.update(
                  { id: pushMessage.winnerId },
                  { push_count: currentWinner.push_count + 1 },
                );

                console.log('Updated winner push_count:', {
                  winnerId: pushMessage.winnerId,
                  oldPushCount: currentWinner.push_count,
                  newPushCount: currentWinner.push_count + 1,
                });
              }
            } catch (winnerUpdateError) {
              console.error('Failed to update winner push_count:', {
                winnerId: pushMessage.winnerId,
                error: winnerUpdateError.message,
              });
            }
          }
        } catch (updateError) {
          console.error('Failed to update push message:', {
            pushMessageId: pushMessage.id,
            error: updateError.message,
          });
        }
      }
    }

    return { message: 'ok', data: { processed: statuses.length } };
  }
}
