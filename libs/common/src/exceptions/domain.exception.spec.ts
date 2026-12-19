import { describe, expect, it } from 'vitest';
import { DomainExceptionCode } from './domain-exception-code.enum';
import { DomainException } from './domain.exception';

describe('DomainException', () => {
  it('keeps the error code and message and defaults to empty extensions', () => {
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Receipt not found',
    });

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe(DomainExceptionCode.NotFound);
    expect(error.message).toBe('Receipt not found');
    expect(error.extensions).toEqual([]);
  });

  it('preserves validation details for individual fields', () => {
    const extensions = [{ key: 'total', message: 'Total must be positive' }];
    const error = new DomainException({
      code: DomainExceptionCode.ValidationError,
      message: 'Validation failed',
      extensions,
    });

    expect(error.extensions).toEqual(extensions);
  });
});
