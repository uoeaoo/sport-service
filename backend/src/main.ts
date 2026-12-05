import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { mkdirSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: false,
  });
  const config = app.get(AppConfigService);

  app.setGlobalPrefix(config.apiPrefix);

  // За прокси берём реальный IP клиента из X-Forwarded-For (для журналов и лимитов).
  if (config.trustProxy !== false) {
    app.set('trust proxy', config.trustProxy);
  }

  app.enableCors({
    origin: config.corsOrigins.length > 0 ? config.corsOrigins : true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  const uploadsDir = join(process.cwd(), config.uploadsDir);
  mkdirSync(uploadsDir, { recursive: true });
  app.useStaticAssets(uploadsDir, { prefix: config.uploadsPublicPrefix });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Shop API')
    .setDescription(
      'API магазина: авторизация персонала и клиентов, каталог, заказы, контент, журнал действий.',
    )
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  app.enableShutdownHooks();
  await app.listen(config.port);

  logger.log(`API:      http://localhost:${config.port}/${config.apiPrefix}`);
  logger.log(`Swagger:  http://localhost:${config.port}/docs`);
  logger.log(`MongoDB:  ${config.mongoUri.replace(/\/\/[^@]+@/, '//***@')}`);
  if (!config.mail.host) {
    logger.warn('SMTP не настроен — письма печатаются в лог (см. backend/.env.example)');
  }
}

void bootstrap();
