import { DomainException, DomainExceptionCode } from '@app/common';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { FastifyAdapter } from '@nestjs/platform-fastify';
import type { ErrorResponseBody } from '../types/error-response-body.type';

@Catch(DomainException)
export class DomainHttpExceptionsFilter implements ExceptionFilter<DomainException> {
  constructor(private readonly adapterHost: HttpAdapterHost<FastifyAdapter>) {}

  catch(exception: DomainException, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const ctx = host.switchToHttp();
    const requestUrl = httpAdapter.getRequestUrl(ctx.getRequest());
    const status = this.mapToHttpStatus(exception.code);
    const responseBody = this.buildResponseBody(exception, requestUrl);

    void httpAdapter.reply(ctx.getResponse(), responseBody, status);
  }

  private mapToHttpStatus(code: DomainExceptionCode): HttpStatus {
    switch (code) {
      case DomainExceptionCode.BadRequest:
      case DomainExceptionCode.ValidationError:
        return HttpStatus.BAD_REQUEST;
      case DomainExceptionCode.Forbidden:
        return HttpStatus.FORBIDDEN;
      case DomainExceptionCode.NotFound:
        return HttpStatus.NOT_FOUND;
      case DomainExceptionCode.Unauthorized:
        return HttpStatus.UNAUTHORIZED;
      case DomainExceptionCode.InternalServerError:
      default:
        return HttpStatus.INTERNAL_SERVER_ERROR;
    }
  }

  private buildResponseBody(
    exception: DomainException,
    requestUrl: string,
  ): ErrorResponseBody {
    return {
      timestamp: new Date().toISOString(),
      path: requestUrl.split('?')[0],
      message: exception.message,
      code: exception.code,
      extensions: exception.extensions,
    };
  }
}
