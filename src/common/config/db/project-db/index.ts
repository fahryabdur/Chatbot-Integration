import { registerAs } from '@nestjs/config';

export default registerAs('project-db', () => ({
  HOST: process.env.DB_PROJECT_HOST,
  USER: process.env.DB_PROJECT_USER,
  PASS: process.env.DB_PROJECT_PASS,
  NAME: process.env.DB_PROJECT_NAME,
  PORT: process.env.DB_PROJECT_PORT,
}));
