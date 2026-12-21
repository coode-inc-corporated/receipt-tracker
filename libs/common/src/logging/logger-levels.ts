export const LOGGER_LEVELS = {
  log: 'info',
  debug: 'debug',
  error: 'error',
} as const;

export type LoggerLevel = keyof typeof LOGGER_LEVELS;
