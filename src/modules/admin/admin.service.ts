import { ConfigApiService } from '@common/config/api/api.service';
import { CommonService } from '@common/services/services.service';
import { InjectQueue } from '@nestjs/bull';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bull';
import { PushMessageRepository } from 'src/databases/logs-db/push-message/push-message.repository';
import { SessionRepository } from 'src/databases/logs-db/session/session.repository';
import { AllocationRepository } from 'src/databases/project-db/allocation/allocation.repository';
import { EntriesRepository } from 'src/databases/project-db/entries/entries.repository';
import { GeneralParameterRepository } from 'src/databases/project-db/general_parameter/general_parameter.repository';
import { InvalidReasonRepository } from 'src/databases/project-db/invalid_reason/invalid_reason.repository';
import { PrizeRepository } from 'src/databases/project-db/prize/prize.repository';
import { ReplyRepository } from 'src/databases/project-db/reply/reply.repository';
import { TransactionRepository } from 'src/databases/project-db/transaction/transaction.repository';
import { Users } from 'src/databases/project-db/user/user.entity';
import { UsersRepository } from 'src/databases/project-db/user/user.repository';
import { UserMobileRepository } from 'src/databases/project-db/user_mobile/user_mobile.repository';
import { WinnerRepository } from 'src/databases/project-db/winner/winner.repository';
import {
  AdminBodyDTO,
  AdminBodyRejectDTO,
  IParameter2,
  IPushTemplateProcessParams,
  IQiscusReplyMessage,
} from 'src/dto/admin.dto';
import { LessThan } from 'typeorm';

@Injectable()
export class AdminService {
  constructor(
    private readonly configApiService: ConfigApiService,
    private readonly commonService: CommonService,
    @InjectQueue('push_template') private pushTemplateQueue: Queue,
    @InjectQueue('push_message') private pushMessageQueue: Queue,
    @InjectRepository(PushMessageRepository, 'logs_connection')
    private pushMessageRepository: PushMessageRepository,
    @InjectRepository(SessionRepository, 'logs_connection')
    private sessionRepository: SessionRepository,
    @InjectRepository(PrizeRepository)
    private prizeRepository: PrizeRepository,
    @InjectRepository(WinnerRepository)
    private winnerRepository: WinnerRepository,
    @InjectRepository(InvalidReasonRepository)
    private invalidReasonRepository: InvalidReasonRepository,
    @InjectRepository(UserMobileRepository)
    private userMobileRepository: UserMobileRepository,
    @InjectRepository(EntriesRepository)
    private entriesRepository: EntriesRepository,
    @InjectRepository(GeneralParameterRepository)
    private generalParameterRepository: GeneralParameterRepository,
    @InjectRepository(UsersRepository)
    private usersRepository: UsersRepository,
    @InjectRepository(ReplyRepository)
    private replyRepository: ReplyRepository,
    @InjectRepository(AllocationRepository)
    private allocationRepository: AllocationRepository,
    @InjectRepository(TransactionRepository)
    private transactionRepository: TransactionRepository,
  ) {}

  // push message
  public async reminderPhoto() {
    try {
      const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
      const gnrlParam = await this.generalParameterRepository.findOne({
        where: { name: 'expiredSession', status: 1 },
      });
      const listEntries = await this.entriesRepository.find({
        where: {
          is_valid: 1,
          status: 2,
          totalUpload: LessThan(3),
        },
      });

      if (!listEntries || listEntries.length < 1) {
        return {
          message: 'ok',
          data: {
            message: 'no list entries',
          },
        };
      }

      const reminder = await this.replyRepository.findOne({
        where: { name: 'Reminder' },
      });

      return { message: 'ok', data: {} };
    } catch (error) {
      console.error(error);
      throw new Error('Push Message ' + error);
    }
  }

  // push message < 24 jam
  public async reminderPhotoKK() {
    const session = await this.sessionRepository.find({
      where: { last_journey: '66', status: 1 },
    });

    if (!session) {
      return 'Sesi tidak ditemukan, tidak ada reminder';
    }

    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
    const gnrlParam = await this.generalParameterRepository.findOne({
      where: { name: 'expiredSession', status: 1 },
    });

    const gnrlParam2 = await this.generalParameterRepository.findOne({
      where: { name: 'expiredPhotoKK', status: 1 },
    });

    const getValue = JSON.parse(gnrlParam.value);
    const replyId = getValue[getValue.length - 1].replyId;
    const expiredTime = gnrlParam2
      ? gnrlParam2.value
      : getValue[getValue.length - 1].time;

    const reply = await this.replyRepository.findOne({
      where: { id: replyId },
    });

    const invalidReason = await this.invalidReasonRepository.findOne({
      where: { alias: 'notKKPhoto' },
    });

    for (let i = 0; i < session.length; i++) {
      const id = session[i].id;
      const sender = session[i].sender;
      const entriesId = session[i].entries_id;
      const expired = session[i].expired;

      const users = await this.usersRepository.findOne({
        where: { hp: sender },
      });

      const date = new Date(expired * 1000);
      const expiredDate = new Date(date.getTime() + expiredTime * 60 * 1000);
      const now = new Date();

      if (now >= expiredDate) {
        const replyMessage = reply.reply_message.replace(
          '{{1}}',
          users.fullname,
        );

        const data: IQiscusReplyMessage = {
          template: '',
          text: replyMessage,
          to: users.hp,
          messageId: '',
          from: waPhone,
        };

        await this.winnerRepository.update(
          { entriesId: entriesId },
          { invalidReasonId: invalidReason.id, is_approved: 2 },
        );

        await this.pushMessageQueue.add(data, {
          attempts: 10,
          backoff: 5000,
          timeout: 60000,
        });

        await this.sessionRepository.update(
          { id: id },
          { last_journey: '99', status: 0 },
        );
      }
    }

    return 'OK';
  }

  // push template
  public async sendVoucher() {
    try {
      const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
      const listWinner = await this.winnerRepository.find({
        where: {
          status: 2,
          is_approved: 1,
          is_late: 0,
        },
      });

      if (!listWinner || listWinner.length < 1) {
        return {
          message: 'ok',
          data: {
            message: 'no winner',
          },
        };
      }

      for (let i = 0; i < listWinner.length; i++) {
        const user = await this.usersRepository.findOne({
          where: {
            id: listWinner[i].userId,
            status: 1,
          },
        });

        const prize = await this.prizeRepository.findOne({
          where: {
            id: listWinner[i].prizeId,
          },
        });

        const voucher = await this.transactionRepository.find({
          where: {
            winnerId: listWinner[i].id,
          },
          order: {
            id: 'DESC',
          },
        });

        const vData = voucher.map((i: any) => i.sn).toString();

        const isPulsa = prize.name_sub.includes('pulsa');

        const formattedNumber = isPulsa
          ? 'Rp ' +
            prize.amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') +
            ',-'
          : '';

        const parametersVoucher: IParameter2[] = [
          // 1. nama
          { type: 'text', text: user.fullname } as IParameter2,
          // 2. hadiah
          { type: 'text', text: prize.prize_reply } as IParameter2,
          // 3. kode voucher
          { type: 'text', text: vData } as IParameter2,
          // 4. masa berlaku
          {
            type: 'text',
            text: this.formatDate(new Date(voucher[0]?.expired), true),
          } as IParameter2,
        ];

        const parametersPulsa: IParameter2[] = [
          // 1. nama
          { type: 'text', text: user.fullname } as IParameter2,
          // 2. hadiah
          { type: 'text', text: formattedNumber } as IParameter2,
        ];

        const requestData: IPushTemplateProcessParams = {
          namespace: this.configApiService.QISCUS_TEMPLATE_NAMESPACE,
          name: isPulsa
            ? this.configApiService.QISCUS_TEMPLATE_NAME_APPROVE_PULSA
            : this.configApiService.QISCUS_TEMPLATE_NAME_APPROVE_VOUCHER,
          to: user.hp,
          components: [
            { type: 'header', parameters: [] },
            {
              type: 'body',
              parameters: isPulsa ? parametersPulsa : parametersVoucher,
            },
          ],
        };

        const newPushMessage = await this.pushMessageRepository.save({
          template_namespace: requestData.namespace,
          template_name: requestData.name,
          from: +waPhone,
          to: +user.hp,
          status: 0,
          sendDate: '',
        });

        try {
          await this.pushTemplateQueue.add(requestData, {
            attempts: 10,
            backoff: 5000,
            timeout: 60000,
          });

          const pushMessageUpdate = await this.pushMessageRepository.update(
            newPushMessage.id,
            {
              status: 1,
              sendDate: this.formatDate(new Date(), false),
            },
          );

          if (pushMessageUpdate.affected < 1) {
            throw new BadRequestException('Gagal update push message!');
          }

          const updateWinner = await this.winnerRepository.update(
            { id: listWinner[i].id },
            { is_late: 1 },
          );

          if (updateWinner.affected < 1) {
            throw new BadRequestException('Gagal Update Winner!');
          }
        } catch (error) {
          throw new BadRequestException('Terjadi kesalahan: ', error);
        }
      }

      return { message: 'ok', data: {} };
    } catch (error) {
      console.error(error);
      throw new Error('Push Message ' + error);
    }
  }

  // push template winner
  public async onApproval(body: AdminBodyDTO) {
    const { winnerId } = body;

    const result = 'Berhasil Approve!';

    const validWinner = await this.winnerRepository.findOne({
      where: {
        id: winnerId,
      },
      relations: ['user', 'entries', 'prize'],
    });

    if (!validWinner) {
      throw new BadRequestException('Winner ID Tidak Ditemukan');
    }

    if (validWinner.push_count >= 1) {
      throw new BadRequestException('Winner sudah pernah diproses Admin!');
    }

    // cari nama wanya
    const session = await this.sessionRepository.findOne({
      where: { sender: validWinner.user.hp },
    });

    const waName = session?.wa_name || validWinner.user.fullname;

    // cari dan konversi tanggal input
    const dateString = validWinner.created_at;
    const date = new Date(dateString);

    const formattedDate = this.formatDate(date, true);

    // Pastikan data adalah string dan konversi ke uppercase

    let requestData: any;
    const to = validWinner.user.hp;

    const reply = await this.replyRepository.findOne({
      where: { name: 'approveWinnerAdmin' },
    });

    if (!reply) {
      throw new BadRequestException('Reply Approve Admin Tidak Ditemukan');
    }
    const namespace = reply.namespace;
    const templateName = reply.template_name;

    // approve

    try {
      requestData = this.getRequestDataApproveTemplate(
        namespace,
        templateName,
        to,
        waName,
        formattedDate,
        validWinner.entries.coupon,
      );

      await this.winnerRepository.update(
        { id: winnerId },
        { push_count: () => `push_count+1` },
      );

      await this.processTemplateMessageApprove(requestData, to);

      return result;
    } catch (error) {
      console.error(error);
      throw new Error('Push Message ' + error);
    }
  }

  public async onResi(body: AdminBodyDTO) {
    const { winnerId } = body;

    const result = 'Berhasil Approve!';

    const validWinner = await this.winnerRepository.findOne({
      where: {
        id: winnerId,
      },
      relations: ['user', 'entries', 'prize'],
    });

    if (!validWinner) {
      throw new BadRequestException('Winner ID Tidak Ditemukan');
    }

    if (validWinner.push_count == 0) {
      throw new BadRequestException('Winner belum di proses oleh Admin!');
    }
    if (validWinner.push_count >= 2) {
      throw new BadRequestException(
        'Winner sudah pernah  di push notifikasi resi diterima oleh Admin!',
      );
    }

    // cari nama wanya
    const session = await this.sessionRepository.findOne({
      where: { sender: validWinner.user.hp },
    });

    const waName = session?.wa_name || validWinner.user.fullname;

    // cari dan konversi tanggal input
    const dateString = validWinner.created_at;
    const date = new Date(dateString);

    const formattedDate = this.formatDate(date, true);

    // Pastikan data adalah string dan konversi ke uppercase

    let requestData: any;
    const to = validWinner.user.hp;

    const reply = await this.replyRepository.findOne({
      where: { name: 'resiWinnerAdmin' },
    });

    if (!reply) {
      throw new BadRequestException('Reply Approve Admin Tidak Ditemukan');
    }
    const namespace = reply.namespace;
    const templateName = reply.template_name;

    // approve

    try {
      requestData = this.getRequestDataResiTemplate(
        namespace,
        templateName,
        to,
        waName,
      );

      await this.winnerRepository.update(
        { id: winnerId },
        { push_count: () => `push_count+1` },
      );

      await this.processTemplateMessageResi(requestData, to);

      return result;
    } catch (error) {
      console.error(error);
      throw new Error('Push Message ' + error);
    }
  }

  public async onReject(body: AdminBodyRejectDTO) {
    const { winnerId, invalidReasonId } = body;

    const result = 'Berhasil Mereject Winner!';

    const validWinner = await this.winnerRepository.findOne({
      where: {
        id: winnerId,
      },
      relations: ['user', 'entries', 'prize'],
    });

    if (!validWinner) {
      throw new BadRequestException('Winner ID Tidak Ditemukan');
    }

    if (validWinner.push_count >= 1) {
      throw new BadRequestException('Winner sudah pernah diproses Admin!');
    }

    const validReason = await this.invalidReasonRepository.findOne({
      where: { id: invalidReasonId },
    });

    if (!validReason) {
      throw new BadRequestException('Reason tidak ditemukan');
    }

    // cari nama wanya
    const session = await this.sessionRepository.findOne({
      where: { sender: validWinner.user.hp },
    });

    const waName = session?.wa_name || validWinner.user.fullname;

    // cari dan konversi tanggal input
    const dateString = validWinner.created_at;
    const date = new Date(dateString);

    const formattedDate = this.formatDate(date, true);

    // Pastikan data adalah string dan konversi ke uppercase

    let requestData: any;
    const to = validWinner.user.hp;

    const reply = await this.replyRepository.findOne({
      where: { name: 'rejectWinnerAdmin' },
    });

    if (!reply) {
      throw new BadRequestException('Reply Approve Admin Tidak Ditemukan');
    }

    const namespace = reply.namespace;
    const templateName = reply.template_name;

    // approve

    try {
      requestData = this.getRequestDataRejectTemplate(
        namespace,
        templateName,
        to,
        waName,
        formattedDate,
        validWinner.entries.coupon,
        validReason.name,
      );

      await this.winnerRepository.update(
        { id: winnerId },
        { push_count: () => `push_count+1` },
      );

      await this.processTemplateMessageReject(requestData, to);

      return result;
    } catch (error) {
      console.error(error);
      throw new Error('Push Message ' + error);
    }
  }

  private getStatusText(status: number): string {
    switch (status) {
      case 0:
        return 'Created - Siap diproses';
      case 1:
        return 'Success - Berhasil dikirim';
      case 2:
        return 'Failed - Gagal dikirim';
      default:
        return 'Unknown Status';
    }
  }

  private getErrorDetails(errorMessage: string, errorCode: string): any {
    if (!errorMessage && !errorCode) {
      return null;
    }

    const errorDetails = {
      message: errorMessage || 'Unknown error',
      code: errorCode || 'UNKNOWN',
      type: 'unknown',
      description: '',
      action: '',
    };

    // Handle specific Qiscus error types
    if (errorMessage.includes('healthy ecosystem engagement')) {
      errorDetails.type = 'ecosystem_engagement';
      errorDetails.description =
        'Pesan tidak dapat dikirim karena melanggar kebijakan engagement ecosystem WhatsApp';
      errorDetails.action =
        'Coba kirim ulang setelah beberapa saat atau gunakan template yang berbeda';
    } else if (errorMessage.includes('parameter text')) {
      errorDetails.type = 'invalid_parameter';
      errorDetails.description =
        'Parameter template tidak valid atau tidak sesuai format';
      errorDetails.action =
        'Periksa format parameter template dan pastikan sesuai dengan yang terdaftar di WhatsApp Business';
    } else if (errorMessage.includes('template not found')) {
      errorDetails.type = 'template_not_found';
      errorDetails.description =
        'Template tidak ditemukan atau belum disetujui';
      errorDetails.action =
        'Pastikan template sudah disetujui di WhatsApp Business Manager';
    } else if (errorMessage.includes('rate limit')) {
      errorDetails.type = 'rate_limit';
      errorDetails.description =
        'Terlalu banyak pesan dikirim dalam waktu singkat';
      errorDetails.action = 'Tunggu beberapa saat sebelum mengirim pesan lagi';
    } else if (errorMessage.includes('invalid phone number')) {
      errorDetails.type = 'invalid_phone';
      errorDetails.description =
        'Nomor telepon tidak valid atau tidak terdaftar di WhatsApp';
      errorDetails.action =
        'Periksa format nomor telepon dan pastikan sudah terdaftar di WhatsApp';
    } else if (errorCode === 'QUEUE_ADD_FAILED') {
      errorDetails.type = 'queue_failed';
      errorDetails.description =
        'Gagal menambahkan pesan ke antrian pengiriman';
      errorDetails.action =
        'Coba kirim ulang atau hubungi administrator sistem';
    } else if (errorCode === 'QUEUE_FAILED') {
      errorDetails.type = 'queue_processing_failed';
      errorDetails.description = 'Gagal memproses pesan dalam antrian';
      errorDetails.action =
        'Coba kirim ulang atau hubungi administrator sistem';
    } else if (errorMessage.includes('timeout')) {
      errorDetails.type = 'timeout';
      errorDetails.description = 'Timeout saat mengirim pesan ke WhatsApp API';
      errorDetails.action = 'Coba kirim ulang atau periksa koneksi internet';
    } else if (errorMessage.includes('unauthorized')) {
      errorDetails.type = 'unauthorized';
      errorDetails.description = 'Tidak memiliki izin untuk mengirim pesan';
      errorDetails.action =
        'Periksa konfigurasi API key dan izin WhatsApp Business';
    } else if (errorMessage.includes('Insufficient whatsapp balance')) {
      errorDetails.type = 'insufficient_balance';
      errorDetails.description =
        'Saldo WhatsApp Business tidak mencukupi untuk mengirim pesan';
      errorDetails.action =
        'Hubungi administrator untuk top up saldo WhatsApp Business atau coba kirim ulang nanti';
    } else if (errorMessage.includes('insufficient balance')) {
      errorDetails.type = 'insufficient_balance';
      errorDetails.description =
        'Saldo WhatsApp Business tidak mencukupi untuk mengirim pesan';
      errorDetails.action =
        'Hubungi administrator untuk top up saldo WhatsApp Business atau coba kirim ulang nanti';
    } else {
      errorDetails.type = 'general_error';
      errorDetails.description = 'Terjadi kesalahan umum saat mengirim pesan';
      errorDetails.action =
        'Coba kirim ulang atau hubungi administrator sistem';
    }

    return errorDetails;
  }

  public async lastReminder() {
    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;

    const allSessions = await this.sessionRepository.find();
    const filteredSessions = allSessions.filter(
      (session) => session.last_journey === '66' && session.push_count < 1,
    );

    const reply = await this.replyRepository.findOne({
      where: { name: 'Reminder', status: 1 },
    });

    const reminders = await this.generalParameterRepository.findOne({
      where: { name: 'reminderPhoto', status: 1 },
    });

    const now = new Date();
    const REMINDER_AFTER_MINUTES = +reminders.value;

    for (const session of filteredSessions) {
      const { id, expired, sender, push_count } = session;

      /**
       * 🔹 KONDISI TAMBAHAN
       * Kalau TIDAK ada entries valid → skip reminder
       */
      const listEntries = await this.entriesRepository.find({
        where: {
          is_valid: 1,
          status: 2,
          totalUpload: LessThan(3),
          sender: sender,
        },
      });

      if (!listEntries || listEntries.length < 1) {
        continue; // ❗ BUKAN return
      }

      // session start
      const sessionStart = new Date(expired * 1000);

      const elapsedMinutes =
        (now.getTime() - sessionStart.getTime()) / (1000 * 60);

      // Kirim reminder mulai menit ke-31 (sekali saja)
      if (elapsedMinutes >= REMINDER_AFTER_MINUTES) {
        const replyMessage = reply.reply_message.replace(
          '{{1}}',
          this.formatRemainingTime(REMINDER_AFTER_MINUTES),
        );

        await this.pushMessageQueue.add(
          {
            template: '',
            text: replyMessage,
            to: sender,
            messageId: '',
            from: waPhone,
          },
          { attempts: 10, backoff: 5000, timeout: 60000 },
        );

        await this.sessionRepository.update(
          { id },
          { push_count: push_count + 1 },
        );
      }
    }

    return 'ok';
  }

  // hangus untuk 1 menit terakhir
  public async lastMinuteReminder() {
    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;

    const allSessions = await this.sessionRepository.find();
    const filteredSessions = allSessions.filter(
      (session) => session.last_journey === '66' && session.push_count == 1,
    );

    const reply = await this.replyRepository.findOne({
      where: { name: 'ReminderLastMinute', status: 1 },
    });

    const now = new Date();

    const TOTAL_SESSION_MINUTES = 24 * 60; // 1440
    const LAST_MINUTE_TRIGGER = TOTAL_SESSION_MINUTES - 1; // 1439
    for (const session of filteredSessions) {
      const { id, expired, sender, entries_id } = session;

      const hasEntries = await this.entriesRepository.find({
        where: {
          is_valid: 1,
          status: 2,
          totalUpload: LessThan(3),
          sender: sender,
        },
      });

      if (!hasEntries) continue;

      const sessionStart = new Date(expired * 1000);
      const elapsedMinutes =
        (now.getTime() - sessionStart.getTime()) / (1000 * 60);

      /**
       * 🔔 Trigger hanya di 1 menit terakhir
       * 23:59 – 24:00
       */
      if (
        elapsedMinutes < LAST_MINUTE_TRIGGER ||
        elapsedMinutes >= TOTAL_SESSION_MINUTES
      ) {
        continue;
      }

      const replyMessage = reply.reply_message;

      await this.pushMessageQueue.add(
        {
          template: '',
          text: replyMessage,
          to: sender,
          messageId: '',
          from: waPhone,
        },
        { attempts: 10, backoff: 5000, timeout: 60000 },
      );

      const getEntries = await this.entriesRepository.findOne({
        where: { id: entries_id },
      });

      await this.prizeRepository.update(
        {
          id: getEntries.prizeId,
        },
        { quantity: () => `"quantity" + 1` },
      );

      await this.entriesRepository.update(
        {
          id: entries_id,
        },
        { status: 0, invalidReasonId: 44 },
      );

      await this.winnerRepository.update(
        {
          entriesId: entries_id,
        },
        { status: 3, invalidReasonId: 44 },
      );

      await this.sessionRepository.update(
        { id, push_count: 1 },
        { push_count: () => `"push_count" + 1`, last_journey: '99', status: 0 },
      );
    }

    return 'ok';
  }

  public async idle() {
    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
    const allSessions = await this.sessionRepository.find();
    const filteredSessions = allSessions.filter(
      (session) =>
        session.last_journey === '4' ||
        session.last_journey === '5' ||
        session.last_journey === '6' ||
        session.last_journey === '11' ||
        session.last_journey === '12',
    );
    const idleTime = await this.generalParameterRepository.findOne({
      where: { name: 'idleTime', status: 1 },
    });

    const timeExpired: number = +idleTime.value;

    const reply = await this.replyRepository.findOne({
      where: { name: 'Idle', status: 1 },
    });

    const replyMessage = reply.reply_message.replace(
      '{{1}}',
      String(timeExpired),
    );

    for (let i = 0; i < filteredSessions.length; i++) {
      const id = filteredSessions[i].id;
      const expired = filteredSessions[i].expired;
      // const last_journey = filteredSessions[i].last_journey;
      const sender = filteredSessions[i].sender;

      const date = new Date(expired * 1000);
      // const formattedDate = date.toLocaleString();

      const expiredDate = new Date(date.getTime() + timeExpired * 60 * 1000);
      const now = new Date();

      if (now >= expiredDate) {
        const updateSession = await this.sessionRepository.update(
          { id },
          { last_journey: '99', status: 0 },
        );

        const data: IQiscusReplyMessage = {
          template: '',
          text: replyMessage,
          to: sender,
          messageId: '',
          from: waPhone,
        };

        await this.pushMessageQueue.add(data, {
          attempts: 10,
          backoff: 5000,
          timeout: 60000,
        });

        if (updateSession.affected < 1) {
          throw new Error('Push Session 60 minute Failed!');
        }
      }
    }

    return 'ok';
  }

  private formatRemainingTime(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} menit`;
    } else if (minutes < 1440) {
      // Less than 24 hours (1 day)
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;

      if (remainingMinutes === 0) {
        return `${hours} jam`;
      } else {
        return `${hours} jam ${remainingMinutes} menit`;
      }
    } else {
      // 24 hours or more
      const days = Math.floor(minutes / 1440);
      const remainingHours = Math.floor((minutes % 1440) / 60);
      const remainingMinutes = minutes % 60;

      let result = `${days} hari`;

      if (remainingHours > 0) {
        result += ` ${remainingHours} jam`;
      }

      if (remainingMinutes > 0) {
        result += ` ${remainingMinutes} menit`;
      }

      return result;
    }
  }

  private formatDate(date: Date, isParameter: boolean): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    let data: string;
    if (isParameter) {
      data = `${day}/${month}/${year}`;
    } else {
      data = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }

    return data;
  }

  private getRequestDataApproveTemplate(
    namespace: string,
    templateName: string,
    to: string,
    parameter1: string,
    parameter2?: string,
    parameter3?: string,
  ): IPushTemplateProcessParams {
    const parameters: IParameter2[] = [
      { type: 'text', text: parameter1 } as IParameter2,
      parameter2 ? ({ type: 'text', text: parameter2 } as IParameter2) : null,
      parameter3 ? ({ type: 'text', text: parameter3 } as IParameter2) : null,
    ].filter((param): param is IParameter2 => param !== null);

    return {
      namespace: namespace,
      name: templateName,
      to: to,
      components: [
        { type: 'header', parameters: [] },
        {
          type: 'body',
          parameters: parameters,
        },
      ],
    };
  }

  private getRequestDataResiTemplate(
    namespace: string,
    templateName: string,
    to: string,
    parameter1: string,
  ): IPushTemplateProcessParams {
    const parameters: IParameter2[] = [
      { type: 'text', text: parameter1 } as IParameter2,
    ].filter((param): param is IParameter2 => param !== null);

    return {
      namespace: namespace,
      name: templateName,
      to: to,
      components: [
        { type: 'header', parameters: [] },
        {
          type: 'body',
          parameters: parameters,
        },
      ],
    };
  }

  private getRequestDataRejectTemplate(
    namespace: string,
    templateName: string,
    to: string,
    parameter1: string,
    parameter2?: string,
    parameter3?: string,
    parameter4?: string,
  ): IPushTemplateProcessParams {
    const parameters: IParameter2[] = [
      { type: 'text', text: parameter1 } as IParameter2,
      parameter2 ? ({ type: 'text', text: parameter2 } as IParameter2) : null,
      parameter3 ? ({ type: 'text', text: parameter3 } as IParameter2) : null,
      parameter4 ? ({ type: 'text', text: parameter4 } as IParameter2) : null,
    ].filter((param): param is IParameter2 => param !== null);

    return {
      namespace: namespace,
      name: templateName,
      to: to,
      components: [
        { type: 'header', parameters: [] },
        {
          type: 'body',
          parameters: parameters,
        },
      ],
    };
  }

  private async processTemplateMessageReject(
    requestData: IPushTemplateProcessParams,
    hp: any,
  ) {
    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
    const newPushMessage = await this.pushMessageRepository.save({
      template_namespace: requestData.namespace,
      template_name: requestData.name,
      from: +waPhone,
      to: +hp,
      status: 0,
      sendDate: '',
    });

    try {
      await this.pushTemplateQueue.add(requestData, {
        attempts: 10,
        backoff: 5000,
        timeout: 60000,
      });

      const pushMessageUpdate = await this.pushMessageRepository.update(
        newPushMessage.id,
        {
          status: 1,
          sendDate: this.formatDate(new Date(), false),
        },
      );

      if (pushMessageUpdate.affected < 1) {
        throw new BadRequestException('Gagal update push message!');
      }
    } catch (error) {
      throw new BadRequestException('Terjadi kesalahan: ', error);
    }
  }

  private async processTemplateMessageApprove(
    requestData: IPushTemplateProcessParams,
    hp: any,
  ) {
    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
    const newPushMessage = await this.pushMessageRepository.save({
      template_namespace: requestData.namespace,
      template_name: requestData.name,
      from: +waPhone,
      to: +hp,
      status: 0,
      sendDate: '',
    });

    try {
      await this.pushTemplateQueue.add(requestData, {
        attempts: 10,
        backoff: 5000,
        timeout: 60000,
      });

      const pushMessageUpdate = await this.pushMessageRepository.update(
        newPushMessage.id,
        {
          status: 1,
          sendDate: this.formatDate(new Date(), false),
        },
      );

      if (pushMessageUpdate.affected < 1) {
        throw new BadRequestException('Gagal update push message!');
      }

      return 'ok';
    } catch (error) {
      throw new BadRequestException('Terjadi kesalahan: ', error);
    }
  }

  private async processTemplateMessageResi(
    requestData: IPushTemplateProcessParams,
    hp: any,
  ) {
    const waPhone = this.configApiService.QISCUS_WA_GATEWAY_NUMBER;
    const newPushMessage = await this.pushMessageRepository.save({
      template_namespace: requestData.namespace,
      template_name: requestData.name,
      from: +waPhone,
      to: +hp,
      status: 0,
      sendDate: '',
    });

    try {
      await this.pushTemplateQueue.add(requestData, {
        attempts: 10,
        backoff: 5000,
        timeout: 60000,
      });

      const pushMessageUpdate = await this.pushMessageRepository.update(
        newPushMessage.id,
        {
          status: 1,
          sendDate: this.formatDate(new Date(), false),
        },
      );

      if (pushMessageUpdate.affected < 1) {
        throw new BadRequestException('Gagal update push message!');
      }

      return 'ok';
    } catch (error) {
      throw new BadRequestException('Terjadi kesalahan: ', error);
    }
  }

  public async getPushMessageErrors() {
    const errors = await this.pushMessageRepository.find({
      where: {
        status: 2, // failed status (sesuai permintaan: gagal = 2)
      },
      order: {
        created_at: 'DESC',
      },
      take: 100, // limit to last 100 errors
    });

    return {
      message: 'Push message errors retrieved successfully',
      data: {
        total: errors.length,
        errors: errors.map((error) => ({
          id: error.id,
          template_name: error.template_name,
          template_namespace: error.template_namespace,
          to: error.to,
          from: error.from,
          winnerId: error.winnerId,
          status: error.status,
          statusText: this.getStatusText(error.status),
          error_message: error.error_message,
          error_code: error.error_code,
          error_details: this.getErrorDetails(
            error.error_message,
            error.error_code,
          ),
          sendDate: error.sendDate,
          created_at: error.created_at,
          updated_at: error.updated_at,
        })),
      },
    };
  }

  public async getAllPushMessages() {
    const messages = await this.pushMessageRepository.find({
      order: {
        created_at: 'DESC',
      },
      take: 100, // limit to last 100 messages
    });

    return {
      message: 'All push messages retrieved successfully',
      data: {
        total: messages.length,
        messages: messages.map((message) => ({
          id: message.id,
          template_name: message.template_name,
          template_namespace: message.template_namespace,
          to: message.to,
          from: message.from,
          winnerId: message.winnerId,
          status: message.status,
          statusText: this.getStatusText(message.status),
          error_message: message.error_message,
          error_code: message.error_code,
          error_details: this.getErrorDetails(
            message.error_message,
            message.error_code,
          ),
          sendDate: message.sendDate,
          created_at: message.created_at,
          updated_at: message.updated_at,
        })),
      },
    };
  }

  public async getPushMessageById(id: string) {
    // Validate ObjectId format (24 character hex string)
    if (
      !id ||
      typeof id !== 'string' ||
      id.length !== 24 ||
      !/^[0-9a-fA-F]+$/.test(id)
    ) {
      throw new BadRequestException('Format ID tidak valid');
    }

    try {
      // Use findById method for MongoDB ObjectId
      const message = await this.pushMessageRepository.findOneById(id);

      if (!message) {
        throw new BadRequestException('Push message tidak ditemukan');
      }

      return {
        message: 'Push message retrieved successfully',
        data: {
          id: message.id,
          template_name: message.template_name,
          template_namespace: message.template_namespace,
          to: message.to,
          from: message.from,
          winnerId: message.winnerId,
          status: message.status,
          statusText: this.getStatusText(message.status),
          error_message: message.error_message,
          error_code: message.error_code,
          error_details: this.getErrorDetails(
            message.error_message,
            message.error_code,
          ),
          sendDate: message.sendDate,
          created_at: message.created_at,
          updated_at: message.updated_at,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        'Gagal mengambil push message: ' + error.message,
      );
    }
  }
}
