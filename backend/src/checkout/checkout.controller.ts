import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CheckoutRequestDto } from './dto/checkout-request.dto';
import { CheckoutResponse } from './dto/checkout-response.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller()
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('checkout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async checkout(@Body() dto: CheckoutRequestDto): Promise<CheckoutResponse> {
    return this.checkoutService.processCheckout(dto);
  }

  @Get('checkout')
  @UseGuards(AuthGuard)
  async listCheckouts(
    @Query('limit') limit?: string,
  ): Promise<CheckoutResponse[]> {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    return this.checkoutService.findAll(parsedLimit);
  }
}
