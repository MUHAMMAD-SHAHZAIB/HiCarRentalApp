import { SetMetadata } from '@nestjs/common';
import { SKIP_RESPONSE_WRAP_KEY } from '../constants/api.constants.js';

/**
 * Marks a controller or route handler to bypass the global ResponseInterceptor.
 * Use for file downloads, streams, redirects, or raw responses.
 */
export const SkipResponseWrap = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_RESPONSE_WRAP_KEY, true);
