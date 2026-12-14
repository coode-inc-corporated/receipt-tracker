import { DomainException, DomainExceptionCode } from '@app/common';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

export function validationSetup(app: NestFastifyApplication): void {
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => {
        const extensions = issues.map((issue) => ({
          key:
            issue.path
              ?.map((segment) =>
                String(typeof segment === 'object' ? segment.key : segment),
              )
              .join('.') || '$',
          message: issue.message,
        }));

        return new DomainException({
          code: DomainExceptionCode.ValidationError,
          message: 'Validation failed',
          extensions,
        });
      },
    }),
  );
}
