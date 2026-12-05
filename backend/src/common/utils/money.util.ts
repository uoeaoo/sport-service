/**
 * Деньги храним в минорных единицах (копейках), чтобы не ловить
 * ошибки округления float. Наружу отдаём рубли числом.
 */
export const toMinor = (rubles: number): number => {
  // 1.005 * 100 === 100.49999999999999, поэтому гасим ошибку float
  // двойным округлением до микро-копеек.
  const scaled = rubles * 100;
  return Math.round(Math.round(scaled * 1_000_000) / 1_000_000);
};

export const fromMinor = (minor: number): number => Math.round(minor) / 100;

export const formatMinor = (minor: number): string =>
  new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(
    fromMinor(minor),
  );
