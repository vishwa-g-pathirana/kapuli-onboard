import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from './user/user.module';
import { DataSource } from 'typeorm';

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

        // Create a temporary DataSource just to test connection
        const dataSource = new DataSource(options);
        try {
          await dataSource.initialize();
          console.log('✅ Connected to DB:', {
            host: options.host,
            port: options.port,
            database: options.database,
            user: options.username,
          });

          const res = await dataSource.query('SELECT current_database() as db, current_schema() as schema;');
          console.log('📌 Verified:', res[0]);

          await dataSource.destroy(); // close test connection
        } catch (err) {
          console.error('❌ Database connection failed:', err.message);
          throw err; // fail fast
        }

        return options;
      },
    }),
    UserModule,
  ],
})
export class AppModule {}
