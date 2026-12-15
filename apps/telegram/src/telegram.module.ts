import { configModuleTelegram } from './config-dynamic-module';
import { Module } from '@nestjs/common';
import { TelegramController } from './modules/tg/app/telegram.controller';
import { TelegramService } from './modules/tg/application/telegram.service';
import { CoreModule } from './common/core.module';
import { telegramBotProvider } from './common/setup/telegram-bot.provider';
import { SavePhotoStorage } from './modules/tg/infrastructure/saveReceiptPhoto';
import {
  ClientsModule,
  TcpClientOptions,
  Transport,
} from '@nestjs/microservices';
import {
  CORE_TCP_CLIENT,
  CoreUserRegistrationClient,
} from './modules/tg/infrastructure/core-user-registration.client';
import { TelegramConfig } from './common/config/telegram.core.config';
import { TELEGRAM_USER_REGISTRATION } from './modules/tg/application/contracts/telegram-user-registration.interface';
import { TelegramBotController } from './modules/tg/app/telegram-bot.controller';

@Module({
  imports: [
    configModuleTelegram,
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
