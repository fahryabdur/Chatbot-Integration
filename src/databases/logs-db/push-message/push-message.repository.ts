import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PushMessage } from './push-message.entity';

@Injectable()
export class PushMessageRepository extends Repository<PushMessage> {
  constructor(private dataSource: DataSource) {
    super(PushMessage, dataSource.createEntityManager());
  }
}
