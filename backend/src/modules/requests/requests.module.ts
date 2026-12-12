import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ContactRequest,
  ContactRequestSchema,
} from './schemas/contact-request.schema';
import {
  AdminRequestsController,
  PublicRequestsController,
} from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ContactRequest.name, schema: ContactRequestSchema },
    ]),
  ],
  controllers: [PublicRequestsController, AdminRequestsController],
  providers: [RequestsService],
})
export class RequestsModule {}
