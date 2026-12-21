import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ReceiptQueryRepository } from '../../infrastructure/query/receipt.query-repository';
import { DomainException, DomainExceptionCode } from '@app/common';

export class FindReceiptByIdQuery {
  constructor(
    public userId: any,
    public receiptId: any,
  ) {}
}

@QueryHandler(FindReceiptByIdQuery)
export class FindReceiptByIdQueryHandler implements IQueryHandler<FindReceiptByIdQuery> {
  constructor(
    private readonly receiptQueryRepository: ReceiptQueryRepository,
  ) {}

  async execute(query: FindReceiptByIdQuery) {
    const receipt = await this.receiptQueryRepository.findReceiptById(
      query.userId,
      query.receiptId,
    );

    if (!receipt) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Чек не найден',
      });
    }

    return receipt;
  }
}
