import { Module, Logger } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from './user/user.module';
import { DataSource } from 'typeorm';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // makes ConfigService available everywhere
    }),
    TypeOrmModule.forRootAsync({
      useFactory: async () => {
        const options = {
          type: 'postgres' as const,
          host: process.env.DB_HOST,
          port: parseInt(process.env.DB_PORT || '5432', 10),
          username: process.env.DB_USER,
          password: process.env.DB_PASS,
          database: process.env.DB_NAME,
          autoLoadEntities: true,
          synchronize: false, // ✅ never auto-create tables
        };

        const logger = new Logger('Database');
        const dataSource = new DataSource(options);

        try {
          await dataSource.initialize();
          logger.log(`✅ Connected to DB: ${options.host}:${options.port}/${options.database}`);

          // Type-safe query result
          const res: Array<{ db: string; schema: string }> = await dataSource.query(
            'SELECT current_database() as db, current_schema() as schema;',
          );

          if (res.length > 0) {
            logger.log(`📌 Verified DB: ${res[0].db}, Schema: ${res[0].schema}`);
          }

          await dataSource.destroy(); // close test connection
        } catch (err: unknown) {
          if (err instanceof Error) {
            logger.error(`❌ Database connection failed: ${err.message}`);
          } else {
            logger.error('❌ Database connection failed: Unknown error');
          }
          throw err;
        }

        return options;
      },
    }),
    UserModule,
    AuthModule,
  ],
})
export class AppModule {}
