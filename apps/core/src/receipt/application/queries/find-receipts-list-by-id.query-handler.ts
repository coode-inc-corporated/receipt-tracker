import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { ReceiptQueryRepository } from "../../infrastructure/query/receipt.query-repository";

export class FindReceiptsListByIdQuery{
    constructor(public userId: any){
    }
}

@QueryHandler(FindReceiptsListByIdQuery)
export class FindReceiptsListByIdQueryHandler implements IQueryHandler<FindReceiptsListByIdQuery> {
    constructor(
        private readonly receiptQueryRepository: ReceiptQueryRepository
    ){}

    async execute(query: FindReceiptsListByIdQuery) {
        return await this.receiptQueryRepository.findReceiptsListById(query.userId)
    }
}

