import { configModule } from './config-dynamic-module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { CoreModule } from './common/core.module';
import { ReceiptModule } from './receipt/receipt.module';
import { CqrsModule } from '@nestjs/cqrs';
import { FileModule } from './file/file.module';
import { AiModule } from './ai/ai.module';
import { loggerModule } from './logger-dynamic-module';

@Module({
  imports: [
    configModule,
    CoreModule,
    InfrastructureModule,
    CqrsModule.forRoot(),
    ReceiptModule,
    FileModule,
    AiModule,
    loggerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
