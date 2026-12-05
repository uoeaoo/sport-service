import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Error as MongooseError } from 'mongoose';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
  details?: unknown;
}

/**
 * Единый формат ошибок для обоих фронтендов.
 * Дополнительно переводит типовые ошибки Mongo/Mongoose в 4xx.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message, error, details } = this.describe(exception);

    const body: ErrorBody = {
      statusCode: status,
      message,
      error,
      path: request.url,
      timestamp: new Date().toISOString(),
      ...(details !== undefined ? { details } : {}),
    };

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json(body);
  }

  private describe(exception: unknown): {
    status: number;
    message: string | string[];
    error: string;
    details?: unknown;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      if (typeof payload === 'string') {
        return { status, message: payload, error: exception.name };
      }
      const record = payload as {
        message?: string | string[];
        error?: string;
        details?: unknown;
      };
      return {
        status,
        message: record.message ?? exception.message,
        error: record.error ?? exception.name,
        details: record.details,
      };
    }

    if (this.isDuplicateKeyError(exception)) {
      const fields = Object.keys(exception.keyValue ?? {});
      return {
        status: HttpStatus.CONFLICT,
        message: fields.length
          ? `Значение уже занято: ${fields.join(', ')}`
          : 'Запись с такими данными уже существует',
        error: 'Conflict',
        details: exception.keyValue,
      };
    }

    if (exception instanceof MongooseError.ValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: Object.values(exception.errors).map((item) => item.message),
        error: 'Validation Error',
      };
    }

    if (exception instanceof MongooseError.CastError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: `Некорректное значение поля «${exception.path}»`,
        error: 'Bad Request',
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Внутренняя ошибка сервера',
      error: 'Internal Server Error',
    };
  }

  private isDuplicateKeyError(
    exception: unknown,
  ): exception is { code: number; keyValue?: Record<string, unknown> } {
    return (
      typeof exception === 'object' &&
      exception !== null &&
      (exception as { code?: unknown }).code === 11000
    );
  }
}
