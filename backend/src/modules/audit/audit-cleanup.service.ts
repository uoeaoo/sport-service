import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { Model } from 'mongoose';
import { AppConfigService } from '../../config/app-config.service';
import { AuditLog, type AuditLogDocument } from './schemas/audit-log.schema';

const JOB_NAME = 'audit-cleanup';
/** Каждый день в 00:00 по часовому поясу из AUDIT_CLEANUP_TIMEZONE. */
const CRON_DAILY_AT_MIDNIGHT = '0 0 * * *';

/**
 * Удаление просроченных журналов по расписанию.
 *
 * Раньше срок хранения обеспечивал TTL-индекс MongoDB, но он проверяет записи
 * каждые ~60 секунд и не даёт управлять временем запуска. Теперь очистка идёт
 * раз в сутки в полночь, а старый TTL-индекс удаляется при старте приложения.
 */
@Injectable()
export class AuditCleanupService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(AuditCleanupService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
    private readonly config: AppConfigService,
    private readonly scheduler: SchedulerRegistry,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.dropLegacyTtlIndex();
    if (!this.config.audit.cleanupEnabled) {
      this.logger.warn(
        'Ежедневная очистка журналов отключена (AUDIT_CLEANUP_ENABLED=false)',
      );
      return;
    }
    this.scheduleDailyCleanup();
  }

  onModuleDestroy(): void {
    try {
      this.scheduler.deleteCronJob(JOB_NAME);
    } catch {
      // задачи не было — ничего страшного
    }
  }

  /** Удаляет записи, у которых истёк срок хранения. */
  async cleanup(): Promise<number> {
    const result = await this.auditModel.deleteMany({
      expiresAt: { $lte: new Date() },
    });
    const deleted = result.deletedCount ?? 0;
    if (deleted > 0) {
      this.logger.log(`Удалено просроченных записей журнала: ${deleted}`);
    }
    return deleted;
  }

  private scheduleDailyCleanup(): void {
    const timeZone = this.config.audit.cleanupTimezone;
    const job = CronJob.from({
      cronTime: CRON_DAILY_AT_MIDNIGHT,
      timeZone,
      start: false,
      onTick: () => {
        void this.cleanup().catch((error: unknown) => {
          this.logger.error(
            `Ошибка очистки журналов: ${error instanceof Error ? error.message : String(error)}`,
          );
        });
      },
    });

    this.scheduler.addCronJob(JOB_NAME, job);
    job.start();
    this.logger.log(`Очистка журналов: ежедневно в 00:00 (${timeZone})`);
  }

  /**
   * Миграция: убираем TTL-индекс, оставшийся с предыдущей версии схемы.
   * Сами записи не трогаем — их удалит ближайшая плановая очистка.
   */
  private async dropLegacyTtlIndex(): Promise<void> {
    try {
      const indexes = await this.auditModel.collection.indexes();
      const ttlIndexes = indexes.filter(
        (index) => index.expireAfterSeconds !== undefined,
      );
      for (const index of ttlIndexes) {
        if (!index.name) continue;
        await this.auditModel.collection.dropIndex(index.name);
        this.logger.log(
          `Удалён TTL-индекс «${index.name}»: очистка теперь по расписанию`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Не удалось проверить TTL-индекс audit_logs: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
