import { Logger } from '@nestjs/common';
import { readErrorCode } from '@app/common';
import { AbstractLogger, type LogLevel, type LogMessage } from 'typeorm';

export class TypeOrmLogger extends AbstractLogger {
  private readonly logger = new Logger(TypeOrmLogger.name);

  protected writeLog(
    level: LogLevel,
    message: LogMessage | string | number | (LogMessage | string | number)[],
  ): void {
    const messages = Array.isArray(message) ? message : [message];
    const entry = messages[0];

    if (typeof entry !== 'object' || entry === null) {
      this.logger.log({ event: `database.${level}` }, 'Событие TypeORM');
      return;
    }

    switch (entry.type) {
      case 'query':
        this.logger.debug(
          { event: 'database.query', query: entry.message },
          'SQL-запрос TypeORM',
        );
        break;
      case 'query-error': {
        const errorEntry = messages[1];
        const error =
          typeof errorEntry === 'object' && errorEntry !== null
            ? errorEntry.message
            : undefined;

        this.logger.error(
          { event: 'database.query.error', sqlState: this.getSqlState(error) },
          'Ошибка SQL-запроса TypeORM',
        );
        break;
      }
      case 'query-slow': {
        const durationMs: unknown = entry.additionalInfo?.time;
        this.logger.log(
          {
            event: 'database.query.slow',
            durationMs: typeof durationMs === 'number' ? durationMs : undefined,
          },
          'Медленный SQL-запрос TypeORM',
        );
        break;
      }
      default:
        this.logger.log(
          { event: `database.${entry.type ?? level}` },
          'Событие TypeORM',
        );
    }
  }

  private getSqlState(error: unknown): string | undefined {
    const code = readErrorCode(error);
    return typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)
      ? code
      : undefined;
  }
}
