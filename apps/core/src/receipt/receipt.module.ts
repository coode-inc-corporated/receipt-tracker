import { Module } from '@nestjs/common';
import { ReceiptController } from './api/receipt.controller';
import { AiModule } from '../ai/ai.module';
import { FileModule } from '../file/file.module';
import { OpenFoodFactsModule } from '../open-food-facts/open-food-facts.module';
import { ReceiptRepository } from './infrastructure/receipt.repository';
import { ReceiptQueryRepository } from './infrastructure/query/receipt.query-repository';
import { AddReceiptUseCase } from './application/use-cases/add-receipt.use-case';
import { FindReceiptByIdQueryHandler } from './application/queries/find-receipt-by-id.query-handler';
import { FindReceiptsListByIdQueryHandler } from './application/queries/find-receipts-list-by-id.query-handler';

const useCases = [AddReceiptUseCase];

const queries = [FindReceiptByIdQueryHandler, FindReceiptsListByIdQueryHandler];

@Module({
  imports: [AiModule, FileModule, OpenFoodFactsModule],
  controllers: [ReceiptController],
  providers: [
    ReceiptRepository,
    ReceiptQueryRepository,
    ...useCases,
    ...queries,
  ],
})
export class ReceiptModule {}
