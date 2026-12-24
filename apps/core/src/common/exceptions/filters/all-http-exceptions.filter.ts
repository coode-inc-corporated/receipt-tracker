import { DomainExceptionCode } from '@app/common';
import {
  type ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import type { FastifyAdapter } from '@nestjs/platform-fastify';
import { CoreConfig } from '../../config/core.config';
import type { ErrorResponseBody } from '../types/error-response-body.type';

@Catch()
export class AllHttpExceptionsFilter extends BaseExceptionFilter<unknown> {
  private readonly logger = new Logger(AllHttpExceptionsFilter.name);

  constructor(
    protected override readonly httpAdapterHost: HttpAdapterHost<FastifyAdapter>,
    private readonly coreConfig: CoreConfig,
  ) {
    super();
  }

  override catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const { status, message } = this.getErrorInfo(exception);
    const isServerError = status >= HttpStatus.INTERNAL_SERVER_ERROR;
    const isProduction = this.coreConfig.env === 'production';

    if (isServerError) {
      this.logger.error(
        { err: exception, statusCode: status },
        'Ошибка обработки HTTP-запроса',
      );
    }

    const responseBody: ErrorResponseBody = {
      timestamp: new Date().toISOString(),
      path: isProduction
        ? null
        : httpAdapter.getRequestUrl(ctx.getRequest()).split('?')[0],
      message:
        isProduction && isServerError ? 'Internal server error' : message,
      code: isServerError
        ? DomainExceptionCode.InternalServerError
        : DomainExceptionCode.HttpError,
      extensions: [],
    };

    void httpAdapter.reply(ctx.getResponse(), responseBody, status);
  }

  private getErrorInfo(exception: unknown): {
    status: number;
    message: string;
  } {
    if (exception instanceof HttpException) {
      return { status: exception.getStatus(), message: exception.message };
    }

    if (this.isHttpError(exception)) {
      return {
        status: exception.statusCode,
        message: this.getHttpErrorMessage(exception),
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message:
        exception instanceof Error
          ? exception.message
          : 'Unknown exception occurred',
    };
  }
}
