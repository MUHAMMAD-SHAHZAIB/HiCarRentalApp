import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function createMockHost(
  url = '/api/v1/test',
  headersSent = false,
  headers: Record<string, string> = {},
) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const getResponse = () => ({ status, headersSent });
  const getRequest = () => ({
    method: 'GET',
    originalUrl: url,
    url,
    headers,
  });

  const host = {
    switchToHttp: () => ({ getResponse, getRequest }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  it('handles 400, 401, 403, 404, 409, and 429 HTTP exceptions accurately', () => {
    const filter = new AllExceptionsFilter(false);
    const cases: Array<[HttpException, number, string]> = [
      [new BadRequestException('Bad input'), 400, 'BAD_REQUEST'],
      [new UnauthorizedException('Auth required'), 401, 'UNAUTHORIZED'],
      [new ForbiddenException('Access denied'), 403, 'FORBIDDEN'],
      [new NotFoundException('Not found'), 404, 'NOT_FOUND'],
      [new ConflictException('Already exists'), 409, 'CONFLICT'],
      [new ThrottlerException(), 429, 'TOO_MANY_REQUESTS'],
    ];

    for (const [exc, expectedStatus, expectedCode] of cases) {
      const { host, status, json } = createMockHost('/api/v1/resource');
      filter.catch(exc, host);

      expect(status).toHaveBeenCalledWith(expectedStatus);
      const payload = json.mock.calls[0]?.[0] as Record<string, unknown>;
      expect(payload).toMatchObject({
        success: false,
        statusCode: expectedStatus,
        code: expectedCode,
        path: '/api/v1/resource',
      });
      expect(Number.isNaN(Date.parse(String(payload.timestamp)))).toBe(false);
    }
  });

  it('maps unmapped HTTP status codes to HTTP_<status> instead of INTERNAL_SERVER_ERROR', () => {
    const filter = new AllExceptionsFilter(false);
    const { host, status, json } = createMockHost('/api/v1/teapot');

    filter.catch(new HttpException('Teapot', HttpStatus.I_AM_A_TEAPOT), host);

    expect(status).toHaveBeenCalledWith(418);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 418,
        code: 'HTTP_418',
        message: 'Teapot',
      }),
    );
  });

  it('normalizes array-based and structured validation errors, ignoring malformed error entries', () => {
    const filter = new AllExceptionsFilter(false);

    const arrayHost = createMockHost('/api/v1/items');
    filter.catch(new BadRequestException(['a is required', 'b is invalid']), arrayHost.host);
    expect(arrayHost.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        message: 'Validation failed',
        errors: [{ message: 'a is required' }, { message: 'b is invalid' }],
      }),
    );

    const structuredHost = createMockHost('/api/v1/items');
    filter.catch(
      new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: [
          { field: 'name', message: 'Name is required' },
          { invalidShape: true },
        ],
      }),
      structuredHost.host,
    );
    expect(structuredHost.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'VALIDATION_ERROR',
        errors: [{ field: 'name', message: 'Name is required' }],
      }),
    );
  });

  it('hides unexpected errors and sensitive 5xx HttpExceptions in production, while showing dev error messages in development', () => {
    const devFilter = new AllExceptionsFilter(false);
    const devHost = createMockHost('/api/v1/dev-err');
    devFilter.catch(new Error('Detailed dev failure'), devHost.host);
    expect(devHost.status).toHaveBeenCalledWith(500);
    expect(devHost.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Detailed dev failure',
      }),
    );

    const prodFilter = new AllExceptionsFilter(true);
    const prodUnexpected = createMockHost('/api/v1/prod-err');
    prodFilter.catch(new Error('postgres://user:secret@db/app'), prodUnexpected.host);
    expect(prodUnexpected.status).toHaveBeenCalledWith(500);
    expect(prodUnexpected.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
        errors: [],
      }),
    );

    const prod5xx = createMockHost('/api/v1/prod-5xx');
    prodFilter.catch(
      new InternalServerErrorException('Secret filesystem path C:/secrets'),
      prod5xx.host,
    );
    expect(prod5xx.status).toHaveBeenCalledWith(500);
    expect(prod5xx.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
        errors: [],
      }),
    );
  });

  it('safely handles unknown thrown values, strips sensitive query params, and skips if headersSent', () => {
    const filter = new AllExceptionsFilter(true);

    const unknownHost = createMockHost('/api/v1/login?token=secret-jwt&foo=bar');
    filter.catch('unexpected-string-throw', unknownHost.host);
    expect(unknownHost.status).toHaveBeenCalledWith(500);
    expect(unknownHost.json).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/v1/login',
        message: 'Internal server error',
      }),
    );

    const sentHost = createMockHost('/api/v1/already-sent', true);
    filter.catch(new NotFoundException('Too late'), sentHost.host);
    expect(sentHost.status).not.toHaveBeenCalled();
    expect(sentHost.json).not.toHaveBeenCalled();
  });
});
