import {
  Entity,
  ObjectId,
  ObjectIdColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Session {
  @ObjectIdColumn()
  id: ObjectId;

  @Column({ default: '0' })
  last_journey: string;

  @Column({ default: '' })
  wa_name: string;

  @Column({ default: '' })
  sender: string;

  @Column({ default: null })
  entries_id: number;

  @Column({ default: 1 })
  status: number;

  @Column({ default: 0 })
  expired: number;

  @Column({ default: 0 })
  push_count: number;

  @Column({ default: 0 })
  is_delete: number;

  @Column({ type: 'timestamp', default: null })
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
