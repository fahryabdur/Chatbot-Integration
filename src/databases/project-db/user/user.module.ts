import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Users } from './user.entity';
import { UsersRepository } from './user.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Users])],
  providers: [UsersRepository],
  exports: [TypeOrmModule, UsersRepository],
})
export class UsersModule {}
