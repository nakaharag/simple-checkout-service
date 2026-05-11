import { PricingCalculator, CheckoutCalculation, LineItem } from '../src/checkout/pricing-calculator';

describe('PricingCalculator', () => {
  let calculator: PricingCalculator;

  beforeEach(() => {
    calculator = new PricingCalculator();
  });

  describe('calculate', () => {
    it('should calculate subtotal as sum of line totals', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 1000, quantity: 2 }, // $10 * 2 = $20
        { name: 'Item B', unitPriceCents: 500, quantity: 3 },  // $5 * 3 = $15
      ];

      const result = calculator.calculate(items);

      expect(result.subtotal).toBe(35.0);
    });

    it('should calculate taxes as 13% of subtotal', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 10000, quantity: 1 }, // $100
      ];

      const result = calculator.calculate(items);

      expect(result.taxes).toBe(13.0);
    });

    it('should apply no discount when subtotal is exactly 100', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 10000, quantity: 1 }, // $100
      ];

      const result = calculator.calculate(items);

      expect(result.discount).toBe(0);
    });

    it('should apply no discount when subtotal is less than 100', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 5000, quantity: 1 }, // $50
      ];

      const result = calculator.calculate(items);

      expect(result.discount).toBe(0);
    });

    it('should apply 10% discount when subtotal is greater than 100', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 10100, quantity: 1 }, // $101
      ];

      const result = calculator.calculate(items);

      expect(result.discount).toBe(10.1);
    });

    it('should calculate total as subtotal + taxes - discount', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 20000, quantity: 1 }, // $200
      ];

      const result = calculator.calculate(items);

      // subtotal = 200, taxes = 26, discount = 20, total = 206
      expect(result.subtotal).toBe(200.0);
      expect(result.taxes).toBe(26.0);
      expect(result.discount).toBe(20.0);
      expect(result.total).toBe(206.0);
    });

    it('should return line totals for each item', () => {
      const items: LineItem[] = [
        { name: 'Widget', unitPriceCents: 2500, quantity: 4 }, // $25 * 4 = $100
      ];

      const result = calculator.calculate(items);

      expect(result.lineItems).toHaveLength(1);
      expect(result.lineItems[0]).toEqual({
        name: 'Widget',
        unitPrice: 25.0,
        quantity: 4,
        lineTotal: 100.0,
      });
    });

    it('should handle multiple items correctly', () => {
      const items: LineItem[] = [
        { name: 'A', unitPriceCents: 5000, quantity: 2 },  // $100
        { name: 'B', unitPriceCents: 1500, quantity: 1 },  // $15
      ];

      const result = calculator.calculate(items);

      // subtotal = 115, taxes = 14.95, discount = 11.5, total = 118.45
      expect(result.subtotal).toBe(115.0);
      expect(result.taxes).toBe(14.95);
      expect(result.discount).toBe(11.5);
      expect(result.total).toBe(118.45);
    });

    it('should round to 2 decimal places', () => {
      const items: LineItem[] = [
        { name: 'Item', unitPriceCents: 3333, quantity: 1 }, // $33.33
      ];

      const result = calculator.calculate(items);

      expect(result.subtotal).toBe(33.33);
      expect(result.taxes).toBe(4.33); // 33.33 * 0.13 = 4.3329 → 4.33
    });
  });
});
