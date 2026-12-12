import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppThrottlerGuard } from './common/guards/throttler.guard';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { AppConfigModule } from './config/app-config.module';
import { MailModule } from './infra/mail/mail.module';
import { AuditModule } from './modules/audit/audit.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ContentModule } from './modules/content/content.module';
import { LegalModule } from './modules/legal/legal.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { SiteModule } from './modules/site/site.module';
import { DeliveryModule } from './modules/delivery/delivery.module';
import { AccountModule } from './modules/account/account.module';
import { RequestsModule } from './modules/requests/requests.module';
import { HealthModule } from './modules/health/health.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [configuration],
      validate: validateEnv,
      envFilePath: ['.env.local', '.env'],
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('mongoUri'),
        serverSelectionTimeoutMS: 15_000,
      }),
    }),
    ScheduleModule.forRoot(),
    // Глобальный лимит: 120 запросов в минуту с одного IP; у /auth/* лимиты строже.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    AppConfigModule,
    MailModule,
    AuditModule,
    UsersModule,
    AuthModule,
    CatalogModule,
    OrdersModule,
    ContentModule,
    LegalModule,
    LoyaltyModule,
    SiteModule,
    DeliveryModule,
    AccountModule,
    RequestsModule,
    HealthModule,
  ],
  providers: [
    // Порядок важен: сначала лимит запросов, затем аутентификация, роли и права.
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
