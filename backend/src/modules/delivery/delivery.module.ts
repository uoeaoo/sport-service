import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DeliveryAdminController,
  DeliveryPublicController,
} from './delivery.controller';
import { DeliveryService } from './delivery.service';
import {
  DeliveryRegion,
  DeliveryRegionSchema,
} from './schemas/delivery-region.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DeliveryRegion.name, schema: DeliveryRegionSchema },
    ]),
  ],
  controllers: [DeliveryAdminController, DeliveryPublicController],
  providers: [DeliveryService],
  exports: [DeliveryService],
})
export class DeliveryModule {}
