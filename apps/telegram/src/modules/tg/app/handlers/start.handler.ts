import { Bot } from 'grammy';

export function registerStartHandler(bot: Bot): void {
  bot.command('start', async (ctx) => {
    await ctx.reply('Привет! Я Расходомер.');
  });
}
