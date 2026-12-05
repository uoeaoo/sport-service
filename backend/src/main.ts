import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { mkdirSync } from 'fs';
import { join } from 'path';
import type { ServerResponse } from 'http';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';

/** Лимит тела запроса: юридические документы бывают больше 100 КБ. */
const BODY_LIMIT = '1mb';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: false,
    // Отключаем парсер по умолчанию (100 КБ) и ставим свой лимит ниже.
    bodyParser: false,
  });
  const config = app.get(AppConfigService);

  app.setGlobalPrefix(config.apiPrefix);

  // За прокси берём реальный IP клиента из X-Forwarded-For (журналы, rate limit).
  if (config.trustProxy !== false) {
    app.set('trust proxy', config.trustProxy);
  }

  app.useBodyParser('json', { limit: BODY_LIMIT });
  app.useBodyParser('urlencoded', { limit: BODY_LIMIT, extended: true });

  // Пустой список origin = «никому нельзя» (fail-closed), а не «всем можно».
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  app.use(
    helmet({
      // Swagger UI использует inline-скрипты; CSP для витрины настроим отдельно.
      contentSecurityPolicy: false,
      // Картинки из /uploads отдаются на другой origin (витрина).
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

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
  app.useStaticAssets(uploadsDir, {
    prefix: config.uploadsPublicPrefix,
    setHeaders: (res: ServerResponse) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  });

  if (config.swaggerEnabled) {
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
    logger.log(`Swagger:  http://localhost:${config.port}/docs`);
  }

  app.enableShutdownHooks();
  await app.listen(config.port);

  logger.log(`API:      http://localhost:${config.port}/${config.apiPrefix}`);
  logger.log(`MongoDB:  ${config.mongoUri.replace(/\/\/[^@]+@/, '//***@')}`);
  if (!config.mail.host) {
    logger.warn(
      'SMTP не настроен — письма печатаются в лог (см. backend/.env.example)',
    );
  }
}

void bootstrap();
