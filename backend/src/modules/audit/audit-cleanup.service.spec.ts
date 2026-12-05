/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/unbound-method */
import { CronJob } from 'cron';
import { AuditCleanupService } from './audit-cleanup.service';

// @nestjs/schedule и cron — ESM-пакеты; в jest подменяем их, чтобы не тянуть
// реальные модули в CJS-окружении тестов.
jest.mock('@nestjs/schedule', () => ({
  SchedulerRegistry: class SchedulerRegistry {},
}));
jest.mock('cron', () => ({
  CronJob: { from: jest.fn(() => ({ start: jest.fn() })) },
}));

interface Mocks {
  model: {
    deleteMany: jest.Mock;
    collection: { indexes: jest.Mock; dropIndex: jest.Mock };
  };
  config: { audit: { cleanupEnabled: boolean; cleanupTimezone: string } };
  scheduler: { addCronJob: jest.Mock; deleteCronJob: jest.Mock };
}

function build(): { service: AuditCleanupService } & Mocks {
  const model: Mocks['model'] = {
    deleteMany: jest.fn().mockResolvedValue({ deletedCount: 0 }),
    collection: {
      indexes: jest.fn().mockResolvedValue([]),
      dropIndex: jest.fn().mockResolvedValue(undefined),
    },
  };
  const config: Mocks['config'] = {
    audit: { cleanupEnabled: true, cleanupTimezone: 'Europe/Stockholm' },
  };
  const scheduler: Mocks['scheduler'] = {
    addCronJob: jest.fn(),
    deleteCronJob: jest.fn(),
  };

  const service = new AuditCleanupService(
    model as never,
    config as never,
    scheduler as never,
  );
  return { service, model, config, scheduler };
}

describe('AuditCleanupService', () => {
  beforeEach(() => {
    (CronJob.from as jest.Mock).mockClear();
  });

  it('удаляет записи с истёкшим сроком хранения', async () => {
    const { service, model } = build();
    model.deleteMany.mockResolvedValue({ deletedCount: 3 });

    const deleted = await service.cleanup();

    expect(deleted).toBe(3);
    expect(model.deleteMany).toHaveBeenCalledWith({
      expiresAt: { $lte: expect.any(Date) },
    });
  });

  it('удаляет старый TTL-индекс и планирует ежедневную очистку', async () => {
    const { service, model, scheduler } = build();
    model.collection.indexes.mockResolvedValue([
      { name: '_id_' },
      { name: 'expiresAt_1', expireAfterSeconds: 0 },
      { name: 'audit_expires_at' },
    ]);

    await service.onApplicationBootstrap();

    expect(model.collection.dropIndex).toHaveBeenCalledWith('expiresAt_1');
    expect(CronJob.from).toHaveBeenCalledWith(
      expect.objectContaining({
        cronTime: '0 0 * * *',
        timeZone: 'Europe/Stockholm',
      }),
    );
    expect(scheduler.addCronJob).toHaveBeenCalledWith(
      'audit-cleanup',
      expect.anything(),
    );
    const createdJob = (CronJob.from as jest.Mock).mock.results[0].value;
    expect(createdJob.start).toHaveBeenCalled();
  });

  it('не планирует очистку, если она выключена в конфиге', async () => {
    const { service, config, scheduler } = build();
    config.audit.cleanupEnabled = false;

    await service.onApplicationBootstrap();

    expect(scheduler.addCronJob).not.toHaveBeenCalled();
  });
});
