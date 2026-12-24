
const TelegramBot = require('node-telegram-bot-api');
const hokm = require('./hokm');
const domino = require('./domino');

const token = process.env.BOT_TOKEN;

if (!token) {
  throw new Error('BOT_TOKEN تنظیم نشده است');
}

const bot = new TelegramBot(token, { polling: true });

const rooms = {};

bot.onText(/\/start(?: (.+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const invite = match[1];

  if (invite && rooms[invite]) {
    bot.sendMessage(chatId, 'به اتاق بازی دعوت شدی!');
    return;
  }

  bot.sendMessage(chatId, '🎮 به پاتوق بازی خوش آمدی!', {
    reply_markup: {
      keyboard: [
        ['🃏 حکم', '🎲 دومینو'],
        ['📋 اتاق‌های بازی']
      ],
      resize_keyboard: true
    }
  });
});

bot.on('message', async (msg) => {
  if (!msg.text) return;

  const chatId = msg.chat.id;

  if (msg.text === '🃏 حکم') {
    bot.sendMessage(chatId, '🃏 برای حکم چهار نفره آماده‌ایم!');
  }

  if (msg.text === '🎲 دومینو') {
    bot.sendMessage(chatId, '🎲 برای دومینو آماده‌ایم!');
  }

  if (msg.text === '📋 اتاق‌های بازی') {
    bot.sendMessage(chatId, 'اتاق‌های بازی پاتوق به‌زودی نمایش داده می‌شوند.');
  }
});

bot.on('polling_error', (error) => {
  console.log(error.message);
});

console.log('Patogh Game Bot is running!');
