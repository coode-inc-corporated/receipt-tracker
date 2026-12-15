import type { DomainExceptionCode, ExceptionExtension } from '@app/common';

export type ErrorResponseBody = {
  timestamp: string;
  path: string | null;
  message: string;
  code: DomainExceptionCode;
  extensions: ExceptionExtension[];
};
