import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { ProccesRequestQueryRepository } from "../../infrastructure/query/process-request.query-repository";

export class FindReceiptsListByIdQuery{
    constructor(public userId: any){
    }
}

@QueryHandler(FindReceiptsListByIdQuery)
export class FindReceiptListByIdQueryHandler implements IQueryHandler<FindReceiptsListByIdQuery> {
    constructor(
        private readonly proccesRequestQueryRepository: ProccesRequestQueryRepository
    ){}

    async execute(query: FindReceiptsListByIdQuery) {
        return await this.proccesRequestQueryRepository.findReceiptsListById(query.userId)
    }
}

