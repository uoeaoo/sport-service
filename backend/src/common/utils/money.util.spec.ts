import { formatMinor, fromMinor, toMinor } from './money.util';

describe('money.util', () => {
  it('переводит рубли в копейки без потери точности', () => {
    expect(toMinor(49.99)).toBe(4999);
    expect(toMinor(0)).toBe(0);
    expect(toMinor(1000)).toBe(100000);
  });

  it('переводит копейки обратно в рубли', () => {
    expect(fromMinor(4999)).toBe(49.99);
    expect(fromMinor(0)).toBe(0);
  });

  it('округляет дробные копейки', () => {
    expect(toMinor(1.005)).toBe(101);
    expect(toMinor(1.004)).toBe(100);
  });

  it('форматирует сумму в рублях', () => {
    expect(formatMinor(499900)).toContain('4');
  });
});
