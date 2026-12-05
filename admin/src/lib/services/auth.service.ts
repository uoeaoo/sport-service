import { api } from '../api/client';
import type { AuthResponse, AuthUser } from '../api/types';

export const authService = {
  login: (login: string, password: string): Promise<AuthResponse> =>
    api.post<AuthResponse>('/auth/staff/login', { login, password }, { auth: false }),

  me: (): Promise<AuthUser> => api.get<AuthUser>('/auth/me'),

  refresh: (refreshToken: string): Promise<AuthResponse> =>
    api.post<AuthResponse>('/auth/refresh', { refreshToken }, { auth: false }),

  logout: (refreshToken: string): Promise<{ message: string }> =>
    api.post<{ message: string }>('/auth/logout', { refreshToken }, { auth: false }),
};
