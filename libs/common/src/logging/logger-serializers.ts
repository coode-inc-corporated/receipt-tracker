const HTTP_METHODS = new Set([
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
  'TRACE',
  'CONNECT',
]);

// Current public routes. Unknown paths may contain identifiers or credentials.
const SAFE_PATHS = new Set(['/', '/telegram/webhook', '/api', '/api-json']);

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

export function serializeRequestId(
  value: unknown,
): string | number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    return value;
  }

  if (
    typeof value === 'string' &&
    /^(?:req-[a-z0-9]{1,16}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
      value,
    )
  ) {
    return value;
  }

  return undefined;
}

function serializeRequest(value: unknown) {
  const request = asRecord(value);
  const url = request.originalUrl ?? request.url;
  const path = typeof url === 'string' ? url.split(/[?#]/, 1)[0] : undefined;

  return {
    id: serializeRequestId(request.id),
    method:
      typeof request.method === 'string' && HTTP_METHODS.has(request.method)
        ? request.method
        : undefined,
    path: path !== undefined && SAFE_PATHS.has(path) ? path : '[REDACTED]',
  };
}

function serializeResponse(value: unknown) {
  const { statusCode } = asRecord(value);

  return {
    statusCode:
      typeof statusCode === 'number' &&
      Number.isInteger(statusCode) &&
      statusCode >= 100 &&
      statusCode <= 599
        ? statusCode
        : undefined,
  };
}

// Read data properties only. A driver error may have throwing accessors.
export function readErrorCode(value: unknown): unknown {
  try {
    const error = asRecord(value);
    return (
      Object.getOwnPropertyDescriptor(error, 'code')?.value ??
      Object.getOwnPropertyDescriptor(error, 'error_code')?.value
    );
  } catch {
    return undefined;
  }
}

function serializeError(value: unknown) {
  const result: { type: string; message: string; code?: string | number } = {
    type: 'UnknownError',
    message: 'Ошибка выполнения операции',
  };
  try {
    if (value instanceof Error) {
      const name: unknown = Object.getPrototypeOf(value)?.constructor?.name;
      if (
        typeof name === 'string' &&
        /^[A-Za-z][A-Za-z0-9]{0,63}$/.test(name)
      ) {
        result.type = name;
      }
    }
    const code = readErrorCode(value);
    if (
      (typeof code === 'string' &&
        /^(?:E[A-Z0-9_]{2,31}|[0-9A-Z]{5})$/.test(code)) ||
      (typeof code === 'number' &&
        Number.isInteger(code) &&
        code >= 100 &&
        code <= 599)
    ) {
      result.code = code;
    }
  } catch {
    // A revoked proxy can even throw on instanceof.
    return result;
  }
  return result;
}

export const loggerSerializers = {
  req: serializeRequest,
  res: serializeResponse,
  err: serializeError,
  error: serializeError,
  reqId: serializeRequestId,
  requestId: serializeRequestId,
};
