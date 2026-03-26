import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';
config();

@Injectable()
export class ProjectDbService {
  constructor(private configService: ConfigService) {}

  get HOST(): string {
    return (
      this.configService.get<string>('project-db.HOST') ||
      process.env.DB_PROJECT_HOST
    );
  }

  get PORT(): string {
    return (
      this.configService.get<string>('project-db.PORT') ||
      process.env.DB_PROJECT_PORT
    );
  }

  get USER(): string {
    return (
      this.configService.get<string>('project-db.USER') ||
      process.env.DB_PROJECT_USER
    );
  }

  get PASS(): string {
    return (
      this.configService.get<string>('project-db.PASS') ||
      process.env.DB_PROJECT_PASS
    );
  }

  get NAME(): string {
    return (
      this.configService.get<string>('project-db.NAME') ||
      process.env.DB_PROJECT_NAME
    );
  }

  typeORMConfig(): DataSourceOptions {
    return {
      name: 'project_connection',
      type: 'postgres',
      host: this.HOST,
      port: parseInt(this.PORT),
      username: this.USER,
      password: this.PASS,
      database: this.NAME,
      logging: false,
      synchronize: false, // dont change to true, use migration in server to update database
      entities: [
        join(
          __dirname,
          '/../../../../databases/project-db/**/*.entity{.ts,.js}',
        ),
      ],
      migrations: [
        __dirname + '/../../../../databases/migrations/**/*{.ts,.js}',
      ],
      // ssl: true,
    };
  }

  async dbConnection() {
    const appDataSource = new DataSource(this.typeORMConfig());
    await appDataSource.initialize();
    return appDataSource;
  }
}
