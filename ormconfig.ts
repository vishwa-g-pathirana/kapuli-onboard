import * as dotenv from 'dotenv';
dotenv.config(); // Loads .env into process.env

import { DataSource } from 'typeorm';

export default new DataSource({
  type: 'postgres', // Match your DB type
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432', 10), // Add fallback if needed
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  entities: [__dirname + '/src/**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/src/migrations/*{.ts,.js}'],
});