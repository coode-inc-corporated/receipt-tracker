import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { AddReceiptCommand } from '../application/use-cases/add-receipt.use-case';
import { FindReceiptByIdQuery } from '../application/queries/find-receipt-by-id.query-handler';
import { FindReceiptsListByIdQuery } from '../application/queries/find-receipts-list-by-id.query-handler';

@Controller('process-request')
export class ProcessRequestController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async addReceipt() {
    const productId = await this.commandBus.execute<AddReceiptCommand>(
      new AddReceiptCommand(),
    );

    return await this.queryBus.execute<FindReceiptByIdQuery>(
      new FindReceiptByIdQuery('userId', 'receiptId'),
    );
  }

  @Get(':id/receiptId')
  @HttpCode(HttpStatus.OK)
  async findReceiptById(
    // @Param('id') id: any,
    // @Param('receiptId') receiptId: any,
  ) {
    return await this.queryBus.execute<FindReceiptByIdQuery>(
      new FindReceiptByIdQuery('userId', 'receiptId'),
    );
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findReceiptsListById(
  //  @Param('id') userId: any
  ) {
    return await this.queryBus.execute<FindReceiptsListByIdQuery>(
      new FindReceiptsListByIdQuery('id'),
    );
  }
}
