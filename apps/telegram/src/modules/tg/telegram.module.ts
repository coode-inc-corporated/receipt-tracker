import { Module } from '@nestjs/common';
import {
  ClientsModule,
  TcpClientOptions,
  Transport,
} from '@nestjs/microservices';
import { TelegramConfig } from '../../common/config/telegram.core.config';
import { CoreModule } from '../../common/core.module';
import { telegramBotProvider } from '../../common/setup/telegram-bot.provider';
import { TelegramBotController } from './app/telegram-bot.controller';
import { TelegramController } from './app/telegram.controller';
import { TELEGRAM_USER_REGISTRATION } from './application/contracts/telegram-user-registration.interface';
import { TelegramService } from './application/telegram.service';
import {
  CORE_TCP_CLIENT,
  CoreUserRegistrationClient,
} from './infrastructure/core-user-registration.client';
import { SavePhotoStorage } from './infrastructure/saveReceiptPhoto';

@Module({
  imports: [
    CoreModule,
    ClientsModule.registerAsync([
      {
        name: CORE_TCP_CLIENT,
        imports: [CoreModule], // Экспортирует TelegramConfig внутри apps/telegram.
        inject: [TelegramConfig],
        useFactory: (config: TelegramConfig): TcpClientOptions => ({
          transport: Transport.TCP,
          options: {
            host: config.coreTcpHost,
            port: Number(config.coreTcpPort),
          },
        }),
      },
    ]),
  ],

  controllers: [TelegramController],
  providers: [
    TelegramService,
    telegramBotProvider,
    SavePhotoStorage,
    {
      provide: TELEGRAM_USER_REGISTRATION,
      useClass: CoreUserRegistrationClient,
    },
    TelegramBotController,
  ],
})
export class TelegramModule {}
