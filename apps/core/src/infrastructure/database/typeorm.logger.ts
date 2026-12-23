import { Logger } from '@nestjs/common';
import { readErrorCode } from '@app/common';
import type { Logger as OrmLogger, LoggerOptions, LogLevel } from 'typeorm';

export class TypeOrmLogger implements OrmLogger {
  private readonly logger = new Logger(TypeOrmLogger.name);

  constructor(private readonly options: LoggerOptions = false) {}

  logQuery(query: string): void {
    if (!this.isEnabled('query')) return;
    this.logger.debug({ event: 'database.query', query }, 'SQL-запрос TypeORM');
  }

  logQueryError(error: string | Error): void {
    if (!this.isEnabled('error')) return;
    this.logger.error(
      { event: 'database.query.error', sqlState: this.getSqlState(error) },
      'Ошибка SQL-запроса TypeORM',
    );
  }

  // TypeORM always reports slow queries and migrations, regardless of options.
  logQuerySlow(durationMs: number): void {
    this.logger.log(
      { event: 'database.query.slow', durationMs },
      'Медленный SQL-запрос TypeORM',
    );
  }

  logMigration(): void {
    this.logger.log({ event: 'database.migration' }, 'Событие TypeORM');
  }

  logSchemaBuild(): void {
    if (!this.isEnabled('schema')) return;
    this.logger.log({ event: 'database.schema-build' }, 'Событие TypeORM');
  }

  log(level: 'log' | 'info' | 'warn'): void {
    if (!this.isEnabled(level)) return;
    this.logger.log({ event: `database.${level}` }, 'Событие TypeORM');
  }

  private isEnabled(level: LogLevel): boolean {
    if (this.options === 'all') return true;
    if (Array.isArray(this.options)) return this.options.includes(level);
    return this.options && (level === 'query' || level === 'error');
  }

  private getSqlState(error: unknown): string | undefined {
    const code = readErrorCode(error);
    return typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)
      ? code
      : undefined;
  }
}
