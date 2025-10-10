import { Module, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from './user/user.module';
import { DataSource } from 'typeorm';
import { AuthModule } from './auth/auth.module';
import { seconds, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppService } from './app.service';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import Redis from 'ioredis';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // makes ConfigService available everywhere
    }),

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const throttlers = [
          {
            name: 'short',
            ttl: seconds(config.get<number>('THROTTLE_SHORT_TTL', 1)),
            limit: config.get<number>('THROTTLE_SHORT_LIMIT', 3),
          },
          {
            name: 'medium',
            ttl: seconds(config.get<number>('THROTTLE_MEDIUM_TTL', 10)),
            limit: config.get<number>('THROTTLE_MEDIUM_LIMIT', 20),
          },
          {
            name: 'long',
            ttl: seconds(config.get<number>('THROTTLE_LONG_TTL', 60)),
            limit: config.get<number>('THROTTLE_LONG_LIMIT', 100),
          },
        ];

        let storage: ThrottlerStorageRedisService | undefined;
        if (config.get<string>('NODE_ENV') === 'production') {
          const redisClient = new Redis({
            host: config.get<string>('REDIS_HOST', 'localhost'),
            port: config.get<number>('REDIS_PORT', 6379),
            password: config.get<string>('REDIS_PASSWORD'),
          });
          storage = new ThrottlerStorageRedisService(redisClient);
        } // in-memo for dev

        return {
          throttlers,
          storage,
          ignoreUserAgents: [/googlebot/i, /bingbot/i], // Skip bot
          errorMessage: 'Rate limit exceeded. Please try again later.',
        };
      },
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
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
