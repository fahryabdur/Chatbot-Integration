import {
  Column,
  CreateDateColumn,
  Entity,
  ObjectId,
  ObjectIdColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class PushMessage {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  template_name: string;

  @Column()
  template_namespace: string;

  @Column()
  from: number;

  @Column()
  to: number;

  @Column({ default: null, nullable: true })
  winnerId: number;

  @Column({ comment: '0->created, 1->success, 2->failed' })
  status: number;

  @Column()
  sendDate: string;

  @Column({ default: '' })
  error_message: string;

  @Column({ default: '' })
  error_code: string;

  @Column()
  is_delete: number;

  @Column({ type: 'timestamp' })
  deleted_at: Date;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  created_at: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updated_at: Date;
}
