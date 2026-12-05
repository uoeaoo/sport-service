import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller';
import { CustomersController } from './customers.controller';
import { UsersService } from './users.service';
import { AdminSeedService } from './admin-seed.service';
import { User, UserSchema } from './schemas/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [UsersController, CustomersController],
  providers: [UsersService, AdminSeedService],
  exports: [UsersService, MongooseModule],
})
export class UsersModule {}
