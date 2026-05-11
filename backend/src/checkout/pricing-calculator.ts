export interface LineItem {
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface CalculatedLineItem {
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface CheckoutCalculation {
  subtotal: number;
  taxes: number;
  discount: number;
  total: number;
  lineItems: CalculatedLineItem[];
}

const TAX_RATE = 0.13;
const DISCOUNT_RATE = 0.10;
const DISCOUNT_THRESHOLD_CENTS = 10000; // $100

export class PricingCalculator {
  calculate(items: LineItem[]): CheckoutCalculation {
    const lineItems = items.map((item) => this.calculateLineItem(item));
    const subtotalCents = lineItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

    const taxesCents = Math.round(subtotalCents * TAX_RATE);
    const discountCents = subtotalCents > DISCOUNT_THRESHOLD_CENTS
      ? Math.round(subtotalCents * DISCOUNT_RATE)
      : 0;
    const totalCents = subtotalCents + taxesCents - discountCents;

    return {
      subtotal: this.centsToDollars(subtotalCents),
      taxes: this.centsToDollars(taxesCents),
      discount: this.centsToDollars(discountCents),
      total: this.centsToDollars(totalCents),
      lineItems: lineItems.map(({ name, unitPrice, quantity, lineTotalCents }) => ({
        name,
        unitPrice,
        quantity,
        lineTotal: this.centsToDollars(lineTotalCents),
      })),
    };
  }

  private calculateLineItem(item: LineItem): {
    name: string;
    unitPrice: number;
    quantity: number;
    lineTotalCents: number;
  } {
    const lineTotalCents = item.unitPriceCents * item.quantity;
    return {
      name: item.name,
      unitPrice: this.centsToDollars(item.unitPriceCents),
      quantity: item.quantity,
      lineTotalCents,
    };
  }

  private centsToDollars(cents: number): number {
    return Math.round(cents) / 100;
  }
}
