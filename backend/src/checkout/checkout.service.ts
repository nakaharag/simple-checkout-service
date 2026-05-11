import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PricingCalculator, LineItem } from './pricing-calculator';
import { CheckoutRequestDto } from './dto/checkout-request.dto';
import { CheckoutResponse } from './dto/checkout-response.dto';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class CheckoutService {
  private readonly pricingCalculator = new PricingCalculator();

  constructor(private readonly prisma: PrismaService) {}

  async processCheckout(dto: CheckoutRequestDto): Promise<CheckoutResponse> {
    const lineItems: LineItem[] = dto.items.map((item) => ({
      name: item.name,
      unitPriceCents: Math.round(item.unit_price * 100),
      quantity: item.quantity,
    }));

    const calculation = this.pricingCalculator.calculate(lineItems);

    const checkout = await this.prisma.checkout.create({
      data: {
        subtotal: new Decimal(calculation.subtotal),
        taxes: new Decimal(calculation.taxes),
        discount: new Decimal(calculation.discount),
        total: new Decimal(calculation.total),
        items: {
          create: calculation.lineItems.map((item) => ({
            name: item.name,
            unitPrice: new Decimal(item.unitPrice),
            quantity: item.quantity,
            lineTotal: new Decimal(item.lineTotal),
          })),
        },
      },
      include: {
        items: true,
      },
    });

    return this.toResponse(checkout);
  }

  async findAll(limit: number = 20): Promise<CheckoutResponse[]> {
    const checkouts = await this.prisma.checkout.findMany({
      take: Math.min(limit, 100),
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });

    return checkouts.map((checkout) => this.toResponse(checkout));
  }

  private toResponse(checkout: {
    id: string;
    subtotal: Decimal;
    taxes: Decimal;
    discount: Decimal;
    total: Decimal;
    createdAt: Date;
    items: Array<{
      name: string;
      unitPrice: Decimal;
      quantity: number;
      lineTotal: Decimal;
    }>;
  }): CheckoutResponse {
    return {
      id: checkout.id,
      subtotal: checkout.subtotal.toNumber(),
      taxes: checkout.taxes.toNumber(),
      discount: checkout.discount.toNumber(),
      total: checkout.total.toNumber(),
      items: checkout.items.map((item) => ({
        name: item.name,
        unit_price: item.unitPrice.toNumber(),
        quantity: item.quantity,
        line_total: item.lineTotal.toNumber(),
      })),
      created_at: checkout.createdAt.toISOString(),
    };
  }
}
