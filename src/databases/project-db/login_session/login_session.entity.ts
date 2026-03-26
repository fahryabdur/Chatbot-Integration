import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { Media } from '../media/media.entity';
import { UserMobile } from '../user_mobile/user_mobile.entity';

@Entity()
export class LoginSession {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @ManyToOne(() => UserMobile, (users) => users.id)
  user: UserMobile;
  @Index()
  @Column({ default: null, nullable: true })
  userId: number;

  @ManyToOne(() => Media, (media) => media.id)
  media: Media;
  @Column({ default: null, nullable: true })
  mediaId: number;

  @Index()
  @Column({ type: 'int', default: 1, comment: '0->in active,1-> active' })
  status: number;

  @Column({ generated: 'uuid', generatedType: 'STORED' })
  sessionId: string;

  @Index()
  @Column({ type: 'varchar', length: 100 })
  expired: string;

  @Column({ type: 'smallint', default: 0 })
  is_deleted: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'NULL',
    nullable: true,
  })
  deleted_at: string;

  @ManyToOne(() => UserMobile, (user) => user.id)
  createdBy: UserMobile;
  @Column({ default: null, nullable: true })
  createdById: number;

  @ManyToOne(() => UserMobile, (user) => user.id)
  updatedBy: UserMobile;
  @Column({ default: null, nullable: true })
  updatedById: number;

  @ManyToOne(() => UserMobile, (user) => user.id)
  deletedBy: UserMobile;
  @Column({ default: null, nullable: true })
  deletedById: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  created_at: string;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updated_at: string;
}
