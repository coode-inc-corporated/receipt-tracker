import { Module } from '@nestjs/common';
import { ProcessRequestController } from './api/process-request.controller';
import { FileModule } from '../file/file.module';

@Module({
  imports:[FileModule],
  controllers: [ProcessRequestController]
})
export class ProccesRequestModule {}
