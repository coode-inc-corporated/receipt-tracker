import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ReceiptRepository } from '../../infrastructure/receipt.repository';
import { FileService } from '../../../file/application/file.service';
import { AiService } from '../../../ai/application/ai.service';
import { DomainException, DomainExceptionCode } from '@app/common';
import { Receipt } from '../../infrastructure/domain/receipt.entity';

export class AddReceiptCommand {
  constructor() {}
}

@CommandHandler(AddReceiptCommand)
export class AddReceiptUseCase implements ICommandHandler<AddReceiptCommand> {
  constructor(
    private readonly proccesPequestRepository: ReceiptRepository,
    private readonly fileService: FileService,
    private readonly aiService: AiService,
  ) {}

  async execute(command: AddReceiptCommand) {
    const receiptInfo = await this.aiService.uploadFile('какой-то чек');

    if (!receiptInfo) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Некорректный файл',
      });
    }
    // позже оберну в Promise.all
    const uploadFile = await this.fileService.uploadFile(
      'успешно обработанный чек',
    );

    // if('receiptInfo.products'){
    //     const productDetails = await this.openFoodFactsService.uploadInfo('receiptInfo.перечень продуктов')
    // }

    const receipt = Receipt.create('uploadFile, receiptInfo');

    return this.proccesPequestRepository.saveReceipt(receipt);
  }
}
