import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { UsersService } from './users.service';

/** Создаёт главного администратора при первом запуске проекта. */
@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(private readonly usersService: UsersService) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const { created } = await this.usersService.ensureAdminSeed();
      if (created) {
        this.logger.log(
          'Главный администратор создан из ADMIN_LOGIN/ADMIN_PASSWORD',
        );
      }
    } catch (error) {
      this.logger.error(
        `Не удалось создать главного администратора: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }
}
