import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { createPinoConfig } from '@app/common';

export const loggerModule = LoggerModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => createPinoConfig(config, 'telegram'),
});
