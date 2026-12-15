import { DomainExceptionCode } from './domain-exception-code.enum';

export type ExceptionExtension = {
  key: string;
  message: string;
};

export class DomainException extends Error {
  readonly code: DomainExceptionCode;
  readonly extensions: ExceptionExtension[];

  constructor(errorInfo: {
    code: DomainExceptionCode;
    message: string;
    extensions?: ExceptionExtension[];
  }) {
    super(errorInfo.message);
    this.name = 'DomainException';
    this.code = errorInfo.code;
    this.extensions = errorInfo.extensions ?? [];
  }
}
