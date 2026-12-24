import { Logger } from '@nestjs/common';
import type { Logger as OrmLogger, LoggerOptions } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { TypeOrmLogger } from './typeorm.logger';

describe('TypeOrmLogger', () => {
  const query = 'SELECT * FROM users WHERE telegram_id = $1';
  const parameters = ['private-test-value'];

  it('logs the SQL at debug level without parameters', () => {
    const debug = vi
      .spyOn(Logger.prototype, 'debug')
      .mockImplementation(() => {});
    const logger: OrmLogger = new TypeOrmLogger(['query', 'error', 'warn']);

    logger.logQuery(query, parameters);

    expect(debug).toHaveBeenCalledExactlyOnceWith(
      { event: 'database.query', query },
      'SQL-запрос TypeORM',
    );
  });

  it('logs a failed query once with only its SQLSTATE code', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const logger: OrmLogger = new TypeOrmLogger(['query', 'error', 'warn']);
    const driverError = Object.assign(new Error('private-test-value'), {
      code: '23505',
    });

    logger.logQueryError(driverError, query, parameters);

    expect(error).toHaveBeenCalledExactlyOnceWith(
      { event: 'database.query.error', sqlState: '23505' },
      'Ошибка SQL-запроса TypeORM',
    );
  });

  it('does not forward arbitrary error text as a SQLSTATE code', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const logger: OrmLogger = new TypeOrmLogger(['error']);

    logger.logQueryError('private-test-value', query, parameters);

    expect(error).toHaveBeenCalledExactlyOnceWith(
      { event: 'database.query.error', sqlState: undefined },
      'Ошибка SQL-запроса TypeORM',
    );
  });

  it('handles an unreadable driver code', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const logger: OrmLogger = new TypeOrmLogger(['error']);
    const driverError = Object.defineProperty(
      new Error('private-test-value'),
      'code',
      {
        get() {
          throw new Error('unreadable');
        },
      },
    );

    logger.logQueryError(driverError, query, parameters);
    expect(error).toHaveBeenCalledExactlyOnceWith(
      { event: 'database.query.error', sqlState: undefined },
      'Ошибка SQL-запроса TypeORM',
    );
  });

  it('logs slow query duration and warnings at log level', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const logger: OrmLogger = new TypeOrmLogger(['query', 'error', 'warn']);

    logger.logQuerySlow(1250, query, parameters);
    logger.log('warn', 'private-test-value');
    logger.logMigration('private-test-value');

    expect(log.mock.calls).toEqual([
      [
        { event: 'database.query.slow', durationMs: 1250 },
        'Медленный SQL-запрос TypeORM',
      ],
      [{ event: 'database.warn' }, 'Событие TypeORM'],
      [{ event: 'database.migration' }, 'Событие TypeORM'],
    ]);
  });

  it.each<[LoggerOptions, string[]]>([
    [false, []],
    [true, ['query', 'query.error']],
    ['all', ['query', 'query.error', 'schema-build', 'log', 'info', 'warn']],
    [['error'], ['query.error']],
    [
      ['query', 'warn'],
      ['query', 'warn'],
    ],
    [
      ['schema', 'info', 'log'],
      ['schema-build', 'log', 'info'],
    ],
  ])('preserves TypeORM filtering for %j', (options, expected) => {
    const record = vi.fn();
    vi.spyOn(Logger.prototype, 'debug').mockImplementation(record);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(record);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(record);
    const logger: OrmLogger = new TypeOrmLogger(options);

    logger.logQuery(query, parameters);
    logger.logQueryError('private-test-value', query, parameters);
    logger.logSchemaBuild('private-test-value');
    logger.log('log', 'private-test-value');
    logger.log('info', 'private-test-value');
    logger.log('warn', 'private-test-value');
    logger.logQuerySlow(1250, query, parameters);
    logger.logMigration('private-test-value');

    expect(record.mock.calls.map(([entry]) => entry.event)).toEqual(
      [...expected, 'query.slow', 'migration'].map(
        (event) => `database.${event}`,
      ),
    );
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      'private-test-value',
    );
  });

  it('respects TypeORM logging options', () => {
    const debug = vi
      .spyOn(Logger.prototype, 'debug')
      .mockImplementation(() => {});
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const logger: OrmLogger = new TypeOrmLogger(['error']);

    logger.logQuery(query, parameters);
    logger.log('warn', 'private-test-value');

    expect(debug).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});
