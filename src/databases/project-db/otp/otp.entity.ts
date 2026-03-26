import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';
import { UserMobile } from '../user_mobile/user_mobile.entity';

@Entity()
export class Otp {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @ManyToOne(() => UserMobile, (user) => user.id)
  user: UserMobile;
  @Index()
  @Column({ default: null, nullable: true })
  userId: number;

  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  otpCode: string;

  @Index()
  @Column({ type: 'varchar', length: 20, nullable: true, default: '' })
  hp: string;

  @Index()
  @Column({ type: 'int', default: 0 })
  expired: number;

  @Column({
    type: 'smallint',
    width: 3,
    default: 0,
    comment: '0:unused,1:used',
    nullable: true,
  })
  status: number;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'NULL',
    nullable: true,
  })
  read_at: string;

  @Column({
    type: 'smallint',
    width: 2,
    default: 0,
    comment: '0->inactive, 1->active',
    nullable: true,
  })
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
