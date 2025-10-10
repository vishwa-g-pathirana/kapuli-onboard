import { DocumentBuilder } from '@nestjs/swagger';

export const swaggerConfig = new DocumentBuilder()
  .setTitle('Kapuli Backend API')
  .setDescription('Comprehensive API documentation for the Kapuli project.')
  .setVersion('1.0')
  .addBearerAuth(
    { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    'Authorization', // optional custom name
  )
  .build();
