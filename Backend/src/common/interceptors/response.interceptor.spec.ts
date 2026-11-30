import {
  ExecutionContext,
  HttpStatus,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, of } from 'rxjs';
import { SKIP_RESPONSE_WRAP_KEY } from '../constants/api.constants.js';
import { SkipResponseWrap } from '../decorators/skip-response-wrap.decorator.js';
import { ResponseInterceptor } from './response.interceptor.js';

function createMockContext(
  statusCode = 200,
  headersSent = false,
  handler: (...args: unknown[]) => unknown = () => undefined,
  controllerClass: new (...args: unknown[]) => unknown = class Dummy {},
) {
  return {
    getHandler: () => handler,
    getClass: () => controllerClass,
    switchToHttp: () => ({
      getResponse: () => ({ statusCode, headersSent }),
    }),
  } as unknown as ExecutionContext;
}

describe('ResponseInterceptor', () => {
  it('wraps normal 200 and 201 responses with valid ISO timestamps', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());

    const res200 = (await firstValueFrom(
      interceptor.intercept(createMockContext(HttpStatus.OK), {
        handle: () => of({ ok: true }),
      }),
    )) as Record<string, unknown>;

    expect(res200).toMatchObject({
      success: true,
      statusCode: 200,
      message: 'Request successful',
      data: { ok: true },
    });
    expect(Number.isNaN(Date.parse(String(res200.timestamp)))).toBe(false);

    const res201 = (await firstValueFrom(
      interceptor.intercept(createMockContext(HttpStatus.CREATED), {
        handle: () => of({ id: 'v1' }),
      }),
    )) as Record<string, unknown>;

    expect(res201).toMatchObject({
      success: true,
      statusCode: 201,
      message: 'Request successful',
      data: { id: 'v1' },
    });
  });

  it('wraps paginated payloads and preserves custom pagination messages', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());
    const meta = {
      page: 1,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: false,
    };

    const res = (await firstValueFrom(
      interceptor.intercept(createMockContext(HttpStatus.OK), {
        handle: () =>
          of({
            data: [{ id: 1 }],
            meta,
            message: 'Vehicles fetched',
          }),
      }),
    )) as Record<string, unknown>;

    expect(res).toMatchObject({
      success: true,
      statusCode: 200,
      message: 'Vehicles fetched',
      data: [{ id: 1 }],
      meta,
    });
    expect(Number.isNaN(Date.parse(String(res.timestamp)))).toBe(false);
  });

  it('does not double-wrap already wrapped responses', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());
    const wrapped = {
      success: true,
      statusCode: 200,
      message: 'Already wrapped',
      data: { id: 1 },
      timestamp: '2026-11-29T00:00:00.000Z',
    };

    const res = await firstValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(wrapped),
      }),
    );

    expect(res).toBe(wrapped);
  });

  it('wraps ordinary business objects that happen to share partial envelope keys', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());
    const businessObject = {
      success: true,
      statusCode: 200,
      vehicleId: 'car-1',
    };

    const res = await firstValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(businessObject),
      }),
    );

    expect(res).toMatchObject({
      success: true,
      statusCode: 200,
      data: businessObject,
    });
  });

  it('respects @SkipResponseWrap() at method-level and controller-level', async () => {
    const reflector = new Reflector();
    const interceptor = new ResponseInterceptor(reflector);

    class TestController {
      @SkipResponseWrap()
      rawMethod(this: void) {
        return 'raw';
      }
    }

    @SkipResponseWrap()
    class RawController {
      method(this: void) {
        return 'raw-class';
      }
    }

    const methodCtx = createMockContext(
      200,
      false,
      TestController.prototype.rawMethod,
      TestController,
    );
    const classCtx = createMockContext(
      200,
      false,
      RawController.prototype.method,
      RawController,
    );

    expect(
      reflector.getAllAndOverride<boolean>(SKIP_RESPONSE_WRAP_KEY, [
        TestController.prototype.rawMethod,
        TestController,
      ]),
    ).toBe(true);

    const r1 = await firstValueFrom(
      interceptor.intercept(methodCtx, { handle: () => of({ raw: 1 }) }),
    );
    const r2 = await firstValueFrom(
      interceptor.intercept(classCtx, { handle: () => of({ raw: 2 }) }),
    );

    expect(r1).toEqual({ raw: 1 });
    expect(r2).toEqual({ raw: 2 });
  });

  it('skips wrapping for 204, redirects, StreamableFile, Buffer, and headersSent', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());
    const file = new StreamableFile(Buffer.from('hello'));
    const buf = Buffer.from('binary');

    expect(
      await firstValueFrom(
        interceptor.intercept(createMockContext(HttpStatus.NO_CONTENT), {
          handle: () => of(undefined),
        }),
      ),
    ).toBeUndefined();

    expect(
      await firstValueFrom(
        interceptor.intercept(createMockContext(HttpStatus.FOUND), {
          handle: () => of(null),
        }),
      ),
    ).toBeNull();

    expect(
      await firstValueFrom(
        interceptor.intercept(createMockContext(200), {
          handle: () => of(file),
        }),
      ),
    ).toBe(file);

    expect(
      await firstValueFrom(
        interceptor.intercept(createMockContext(200), {
          handle: () => of(buf),
        }),
      ),
    ).toBe(buf);

    expect(
      await firstValueFrom(
        interceptor.intercept(createMockContext(200, true), {
          handle: () => of({ sent: true }),
        }),
      ),
    ).toEqual({ sent: true });
  });

  it('normalizes null and undefined responses to data: null', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());

    const resNull = await firstValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(null),
      }),
    );
    const resUndefined = await firstValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(undefined),
      }),
    );

    expect(resNull).toMatchObject({ success: true, data: null });
    expect(resUndefined).toMatchObject({ success: true, data: null });
  });
});
