import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';

export interface CompanyLookupResult {
  found: boolean;
  source: 'dadata' | 'manual';
  requiresManual: boolean;
  inn: string;
  companyName?: string;
  kpp?: string;
  ogrn?: string;
  legalAddress?: string;
  message?: string;
}

function validInn(inn: string): boolean {
  if (!/^\d{10}$|^\d{12}$/.test(inn)) return false;
  const digits = inn.split('').map(Number);
  const check = (weights: number[], index: number): boolean => {
    const sum = weights.reduce((acc, weight, i) => acc + weight * digits[i], 0);
    return (sum % 11) % 10 === digits[index];
  };
  if (inn.length === 10) {
    return check([2, 4, 10, 3, 5, 9, 4, 6, 8], 9);
  }
  return (
    check([7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 10) &&
    check([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 11)
  );
}

@Injectable()
export class CheckoutService {
  constructor(private readonly config: AppConfigService) {}

  async lookupCompany(rawInn: string): Promise<CompanyLookupResult> {
    const inn = rawInn.replace(/\D/g, '');
    if (!validInn(inn)) {
      throw new BadRequestException('ИНН не прошёл проверку контрольной суммы');
    }

    const token = process.env.DADATA_API_KEY?.trim();
    if (!token) {
      return {
        found: false,
        source: 'manual',
        requiresManual: true,
        inn,
        message:
          'Сервис проверки компаний не подключён. Проверьте название и реквизиты вручную.',
      };
    }

    let response: Response;
    try {
      response = await fetch(
        'https://suggestions.dadata.ru/suggestions/api/4_1/rs/findById/party',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json',
            authorization: `Token ${token}`,
          },
          body: JSON.stringify({ query: inn, count: 1 }),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Сервис проверки компаний временно недоступен',
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Сервис проверки компаний временно недоступен',
      );
    }

    const payload = (await response.json()) as {
      suggestions?: Array<{
        value?: string;
        data?: {
          name?: { short_with_opf?: string; full_with_opf?: string };
          inn?: string;
          kpp?: string;
          ogrn?: string;
          address?: { value?: string };
        };
      }>;
    };
    const item = payload.suggestions?.[0];
    if (!item) {
      return {
        found: false,
        source: 'dadata',
        requiresManual: true,
        inn,
        message: 'Компания с таким ИНН не найдена. Проверьте данные вручную.',
      };
    }

    return {
      found: true,
      source: 'dadata',
      requiresManual: false,
      inn,
      companyName:
        item.data?.name?.short_with_opf ??
        item.data?.name?.full_with_opf ??
        item.value ??
        '',
      kpp: item.data?.kpp ?? '',
      ogrn: item.data?.ogrn ?? '',
      legalAddress: item.data?.address?.value ?? '',
    };
  }
}
