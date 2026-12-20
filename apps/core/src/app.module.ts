import { configModule } from './config-dynamic-module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { CoreModule } from './common/core.module';
import { ProccesRequestModule } from './process-request/procces-request.module';
import { CqrsModule } from '@nestjs/cqrs';
import { FileModule } from './file/file.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    configModule,
    CoreModule,
    CqrsModule.forRoot(),
    InfrastructureModule,
    ProccesRequestModule,
    FileModule, 
    AiModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
