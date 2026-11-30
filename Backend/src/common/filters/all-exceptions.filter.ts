import { randomUUID } from 'node:crypto';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { resolveHttpErrorCode } from '../constants/api.constants.js';
import type {
  ApiErrorDetail,
  ApiErrorResponse,
} from '../interfaces/api-response.interface.js';
import { redactSensitiveFields } from '../utils/sanitize.util.js';

interface ExceptionResponseObject {
  code?: unknown;
  message?: unknown;
  errors?: unknown;
}

function isValidErrorDetail(item: unknown): item is ApiErrorDetail {
  if (!item || typeof item !== 'object') {
    return false;
  }
  const record = item as Record<string, unknown>;
  if (typeof record.message !== 'string') {
    return false;
  }
  if (record.field !== undefined && typeof record.field !== 'string') {
    return false;
  }
  return true;
}

function resolveCorrelationId(request: Request): string {
  const headerVal = request.headers?.['x-request-id'];
  if (
    typeof headerVal === 'string' &&
    /^[a-zA-Z0-9_-]{1,64}$/.test(headerVal)
  ) {
    return headerVal;
  }
  return randomUUID();
}

function stripQueryParams(url: string): string {
  const index = url.indexOf('?');
  return index === -1 ? url : url.slice(0, index) || '/';
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly isProduction: boolean) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (response.headersSent) {
      return;
    }

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawPath = request.originalUrl || request.url || '/';
    const cleanPath = stripQueryParams(rawPath);
    const correlationId = resolveCorrelationId(request);

    const { code, message, errors } = this.extractErrorDetails(
      exception,
      statusCode,
    );

    if (statusCode >= 500) {
      const logMetadata = redactSensitiveFields({
        correlationId,
        method: request.method,
        path: cleanPath,
        statusCode,
        code,
      });
      this.logger.error(
        `[${correlationId}] ${request.method} ${cleanPath} -> ${statusCode} (${code}): ${JSON.stringify(logMetadata)}`,
        this.isProduction
          ? undefined
          : exception instanceof Error
            ? exception.stack
            : undefined,
      );
    }

    const body: ApiErrorResponse = {
      success: false,
      statusCode,
      code,
      message,
      errors,
      timestamp: new Date().toISOString(),
      path: cleanPath,
    };

    response.status(statusCode).json(body);
  }

  private extractErrorDetails(
    exception: unknown,
    statusCode: number,
  ): { code: string; message: string; errors: ApiErrorDetail[] } {
    const fallbackCode = resolveHttpErrorCode(statusCode);

    if (this.isProduction && statusCode >= 500) {
      return {
        code: fallbackCode,
        message: 'Internal server error',
        errors: [],
      };
    }

    if (!(exception instanceof HttpException)) {
      return {
        code: fallbackCode,
        message:
          exception instanceof Error
            ? exception.message
            : 'Internal server error',
        errors: [],
      };
    }

    const exceptionResponse = exception.getResponse();

    if (typeof exceptionResponse === 'string') {
      return {
        code: fallbackCode,
        message: exceptionResponse,
        errors: [],
      };
    }

    if (exceptionResponse && typeof exceptionResponse === 'object') {
      const obj = exceptionResponse as ExceptionResponseObject;
      const code =
        typeof obj.code === 'string' && obj.code.length > 0
          ? obj.code
          : fallbackCode;

      if (Array.isArray(obj.errors)) {
        const validErrors = obj.errors.filter(isValidErrorDetail);
        return {
          code,
          message:
            typeof obj.message === 'string'
              ? obj.message
              : 'Validation failed',
          errors: validErrors,
        };
      }

      if (Array.isArray(obj.message)) {
        const stringMessages = obj.message.filter(
          (msg): msg is string => typeof msg === 'string',
        );
        return {
          code,
          message: 'Validation failed',
          errors: stringMessages.map((msg) => ({ message: msg })),
        };
      }

      return {
        code,
        message:
          typeof obj.message === 'string' ? obj.message : exception.message,
        errors: [],
      };
    }

    return {
      code: fallbackCode,
      message: exception.message,
      errors: [],
    };
  }
}
