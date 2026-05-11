import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { CheckoutModule } from './checkout/checkout.module';

@Module({
  imports: [AuthModule, CheckoutModule],
})
export class AppModule {}
