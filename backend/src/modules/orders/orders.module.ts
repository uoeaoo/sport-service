import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module';
import { LegalModule } from '../legal/legal.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { OrdersController } from './orders.controller';
import {
  DeliveryMethodsController,
  PaymentMethodsController,
} from './methods.controller';
import { OrdersService } from './orders.service';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { MethodsService } from './methods.service';
import { Order, OrderSchema } from './schemas/order.schema';
import {
  DeliveryMethod,
  DeliveryMethodSchema,
} from './schemas/delivery-method.schema';
import {
  PaymentMethod,
  PaymentMethodSchema,
} from './schemas/payment-method.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: DeliveryMethod.name, schema: DeliveryMethodSchema },
      { name: PaymentMethod.name, schema: PaymentMethodSchema },
    ]),
    UsersModule,
    AuthModule,
    CatalogModule,
    LegalModule,
    LoyaltyModule,
  ],
  controllers: [
    CheckoutController,
    OrdersController,
    DeliveryMethodsController,
    PaymentMethodsController,
  ],
  providers: [OrdersService, CheckoutService, MethodsService],
  exports: [OrdersService, MethodsService],
})
export class OrdersModule {}
