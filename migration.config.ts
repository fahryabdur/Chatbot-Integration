import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { join } from 'path';

config();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_PROJECT_HOST,
  port: parseInt(process.env.DB_PROJECT_PORT || '5432'),
  username: process.env.DB_PROJECT_USER,
  password: process.env.DB_PROJECT_PASS,
  database: process.env.DB_PROJECT_NAME,
  logging: false,
  synchronize: false,
  entities: [join(__dirname, 'src/databases/project-db/**/*.entity{.ts,.js}')],
  migrations: [join(__dirname, 'src/databases/migrations/**/*{.ts,.js}')],
});

export default AppDataSource;
