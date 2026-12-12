import { api } from '../api/client';

export interface ContactRequestPayload {
  name: string;
  phone: string;
  email?: string;
  message?: string;
  sourcePage?: string;
  source: 'CALLBACK' | 'PRICE_MATCH' | 'DELIVERY_CONSULT' | 'CONTACT';
  personalDataConsent: true;
}

export const requestsService = {
  create: (payload: ContactRequestPayload): Promise<{ id: string; message: string }> =>
    api.post('/requests', payload),
};
