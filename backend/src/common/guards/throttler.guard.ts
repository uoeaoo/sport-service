import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Глобальный лимитер запросов.
 * В e2e-прогоне (THROTTLE_DISABLED=true) лимиты отключаются, чтобы тесты
 * не упирались в 10 входов в минуту. В обычной работе всегда включены.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (process.env.THROTTLE_DISABLED === 'true') return true;
    return super.canActivate(context);
  }
}
