import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { Observable, map } from 'rxjs';
import {
  DEFAULT_SUCCESS_MESSAGE,
  SKIP_RESPONSE_WRAP_KEY,
} from '../constants/api.constants.js';
import type {
  ApiSuccessResponse,
  PaginatedApiResponse,
  PaginatedPayload,
  PaginationMeta,
} from '../interfaces/api-response.interface.js';

const WRAPPED_KEYS = new Set([
  'success',
  'statusCode',
  'message',
  'data',
  'timestamp',
  'meta',
]);

const PAGINATED_PAYLOAD_KEYS = new Set(['data', 'meta', 'message']);

function isValidPaginationMeta(meta: unknown): meta is PaginationMeta {
  if (!meta || typeof meta !== 'object') {
    return false;
  }
  const m = meta as Record<string, unknown>;
  return (
    typeof m.page === 'number' &&
    typeof m.limit === 'number' &&
    typeof m.total === 'number' &&
    typeof m.totalPages === 'number' &&
    typeof m.hasNextPage === 'boolean' &&
    typeof m.hasPreviousPage === 'boolean'
  );
}

function isAlreadyWrapped(
  value: unknown,
): value is ApiSuccessResponse<unknown> | PaginatedApiResponse<unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (!keys.every((key) => WRAPPED_KEYS.has(key))) {
    return false;
  }

  const hasValidCore =
    record.success === true &&
    typeof record.statusCode === 'number' &&
    typeof record.message === 'string' &&
    'data' in record &&
    typeof record.timestamp === 'string';

  if (!hasValidCore) {
    return false;
  }

  if ('meta' in record && !isValidPaginationMeta(record.meta)) {
    return false;
  }

  return true;
}

function isPaginatedPayload(value: unknown): value is PaginatedPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (!keys.every((key) => PAGINATED_PAYLOAD_KEYS.has(key))) {
    return false;
  }
  if (
    record.message !== undefined &&
    typeof record.message !== 'string'
  ) {
    return false;
  }
  return Array.isArray(record.data) && isValidPaginationMeta(record.meta);
}

function isRedirectStatus(statusCode: number): boolean {
  return statusCode >= 300 && statusCode < 400;
}

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<
    T,
    T | ApiSuccessResponse<T | null> | PaginatedApiResponse<unknown>
  >
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<
    T | ApiSuccessResponse<T | null> | PaginatedApiResponse<unknown>
  > {
    const skipWrap = this.reflector.getAllAndOverride<boolean>(
      SKIP_RESPONSE_WRAP_KEY,
      [context.getHandler(), context.getClass()],
    );

    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        if (
          skipWrap ||
          response.headersSent ||
          response.statusCode === HttpStatus.NO_CONTENT ||
          isRedirectStatus(response.statusCode) ||
          data instanceof StreamableFile ||
          Buffer.isBuffer(data)
        ) {
          return data;
        }

        if (isAlreadyWrapped(data)) {
          return data;
        }

        const statusCode = response.statusCode || HttpStatus.OK;

        if (isPaginatedPayload(data)) {
          return {
            success: true,
            statusCode,
            message: data.message ?? DEFAULT_SUCCESS_MESSAGE,
            data: data.data,
            meta: data.meta,
            timestamp: new Date().toISOString(),
          };
        }

        return {
          success: true,
          statusCode,
          message: DEFAULT_SUCCESS_MESSAGE,
          data: data ?? null,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
