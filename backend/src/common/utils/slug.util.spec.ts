import { slugify, uniqueSlug } from './slug.util';

describe('slug.util', () => {
  it('транслитерирует кириллицу', () => {
    expect(slugify('Кожаная сумка')).toBe('kozhanaya-sumka');
    expect(slugify('Рюкзаки и портфели')).toBe('ryukzaki-i-portfeli');
  });

  it('убирает лишние символы и пробелы по краям', () => {
    expect(slugify('  Тест —  товар!! ')).toBe('test-tovar');
  });

  it('добавляет суффикс, если слаг занят', () => {
    const taken = new Set(['sumka', 'sumka-2']);
    expect(uniqueSlug('Сумка', taken)).toBe('sumka-3');
    expect(uniqueSlug('Рюкзак', taken)).toBe('ryukzak');
  });

  it('возвращает fallback для пустой строки', () => {
    expect(slugify('!!!')).toBe('');
    expect(uniqueSlug('!!!', new Set())).toBe('item');
  });
});
