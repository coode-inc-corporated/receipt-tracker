import { Module } from '@nestjs/common';
import { FileService } from './application/file.service';

@Module({
  providers: [FileService],
  exports: [FileService]
})
export class FileModule {}
