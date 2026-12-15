import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CoreConfig } from './config/core.config';
import { AllHttpExceptionsFilter } from './exceptions/filters/all-http-exceptions.filter';
import { DomainHttpExceptionsFilter } from './exceptions/filters/domain-http-exceptions.filter';

@Module({
  providers: [
    CoreConfig,
    // Nest проверяет фильтры в обратном порядке, поэтому общий регистрируем первым.
    {
      provide: APP_FILTER,
      useClass: AllHttpExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: DomainHttpExceptionsFilter,
    },
  ],
  exports: [CoreConfig],
})
export class CoreModule {}
