import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Http2ServerRequest } from 'node:http2';

// Fastify and pino-http receive the same raw request.
const requestIds = new WeakMap<IncomingMessage | Http2ServerRequest, string>();

export function getOrCreateRequestId(
  request: IncomingMessage | Http2ServerRequest,
): string {
  let requestId = requestIds.get(request);

  if (requestId === undefined) {
    requestId = randomUUID();
    requestIds.set(request, requestId);
  }

  return requestId;
}
