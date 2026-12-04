import type { Request } from 'express';

export interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

/** IP и User-Agent для журнала действий. */
export function requestMeta(request: Request): RequestMeta {
  return {
    ip: request.ip,
    userAgent: request.headers['user-agent'],
  };
}
