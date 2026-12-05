import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyService } from './loyalty.service';
import { LoyaltyCard, LoyaltyCardSchema } from './schemas/loyalty-card.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LoyaltyCard.name, schema: LoyaltyCardSchema },
    ]),
  ],
  controllers: [LoyaltyController],
  providers: [LoyaltyService],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
