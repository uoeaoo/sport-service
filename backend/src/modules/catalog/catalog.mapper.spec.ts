import { finalPriceMinor, toProductResponse } from './catalog.mapper';
import type { ProductDocument } from './schemas/product.schema';

describe('catalog.mapper', () => {
  describe('finalPriceMinor', () => {
    it('возвращает цену без скидок', () => {
      expect(finalPriceMinor({ priceMinor: 499000 })).toBe(499000);
    });

    it('применяет обычную скидку', () => {
      expect(finalPriceMinor({ priceMinor: 499000, discountPercent: 10 })).toBe(
        449100,
      );
    });

    it('применяет скидку по карте лояльности', () => {
      expect(
        finalPriceMinor(
          {
            priceMinor: 499000,
            discountPercent: 10,
            loyaltyDiscountPercent: 5,
          },
          true,
        ),
      ).toBe(424150);
    });

    it('не учитывает скидку лояльности без флага', () => {
      expect(
        finalPriceMinor(
          {
            priceMinor: 499000,
            discountPercent: 10,
            loyaltyDiscountPercent: 5,
          },
          false,
        ),
      ).toBe(449100);
    });

    it('не уходит в минус при скидке 100%', () => {
      expect(
        finalPriceMinor({ priceMinor: 499000, discountPercent: 100 }),
      ).toBe(0);
    });
  });

  describe('toProductResponse', () => {
    it('переводит копейки в рубли и считает итоговую цену', () => {
      const doc = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Рюкзак',
        slug: 'riukzak',
        priceMinor: 499000,
        discountPercent: 10,
        stock: 3,
        status: 'ACTIVE',
        images: [],
        category: {
          _id: '507f1f77bcf86cd799439012',
          name: 'Сумки',
          slug: 'sumki',
        },
        subcategory: {
          _id: '507f1f77bcf86cd799439013',
          name: 'Рюкзаки',
          slug: 'riukzaki',
        },
      } as unknown as ProductDocument;

      const response = toProductResponse(doc);
      expect(response.price).toBe(4990);
      expect(response.finalPrice).toBe(4491);
      expect(response.category?.name).toBe('Сумки');
      expect(response.subcategory?.name).toBe('Рюкзаки');
    });
  });
});
