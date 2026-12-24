import { writeSync } from 'node:fs';
import type { NestApplicationOptions } from '@nestjs/common';

// Only release the buffer after Pino is installed and the server is listening.
export const bootstrapOptions = {
  bufferLogs: true,
  autoFlushLogs: false,
  abortOnError: false,
} satisfies NestApplicationOptions;

export async function startApplication(
  service: 'core' | 'telegram',
  configuration: Promise<unknown>,
  bootstrap: () => Promise<void>,
): Promise<void> {
  let stage = 'configuration';
  try {
    // ConfigModule.forRoot starts when the root module is imported.
    await configuration;
    stage = 'bootstrap';
    await bootstrap();
  } catch {
    // A failed provider may leave open handles. Write a safe diagnostic before exit.
    const record = {
      level: 'error',
      time: Date.now(),
      service,
      stage,
      msg: 'Не удалось запустить приложение',
    };
    try {
      writeSync(2, JSON.stringify(record) + '\n');
    } finally {
      process.exit(1);
    }
  }
}
