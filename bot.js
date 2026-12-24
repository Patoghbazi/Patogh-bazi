
const TelegramBot = require('node-telegram-bot-api');
const hokm = require('./hokm');
const domino = require('./domino');

const token = process.env.BOT_TOKEN;
if (!token) throw new Error('BOT_TOKEN missing');

const bot = new TelegramBot(token, { polling: true });

const rooms = {};
const games = {};

function makeCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

bot.onText(/\/start(?: (.+))?/, async (msg, match) => {
  const id = msg.chat.id;
  const name = msg.from.first_name || 'بازیکن';
  const code = match[1];

  if (code && rooms[code]) {
    const room = rooms[code];

    if (room.players.some(p => p.id === id)) {
      return bot.sendMessage(id, 'شما عضو این اتاق هستید.');
    }

    if (room.players.length >= room.max) {
      return bot.sendMessage(id, 'ظرفیت اتاق تکمیل است.');
    }

    room.players.push({ id, name });
    await bot.sendMessage(id, 'به اتاق پاتوق بازی پیوستی!');
    return bot.sendMessage(room.host, `${name} وارد اتاق شد.`);
  }

  bot.sendMessage(id, '🎮 به پاتوق بازی خوش آمدی!', {
    reply_markup: {
      keyboard: [
        ['🃏 ساخت اتاق حکم'],
        ['🎲 ساخت اتاق دومینو']
      ],
      resize_keyboard: true
    }
  });
});

bot.on('message', async msg => {
  if (!msg.text || msg.text.startsWith('/')) return;

  const id = msg.chat.id;
  const name = msg.from.first_name || 'بازیکن';

  let type = null;
  if (msg.text === '🃏 ساخت اتاق حکم') type = 'hokm';
  if (msg.text === '🎲 ساخت اتاق دومینو') type = 'domino';

  if (type) {
    const code = makeCode();
    const max = type === 'hokm' ? 4 : 2;

    rooms[code] = {
      host: id,
      type,
      max,
      players: [{ id, name }]
    };

    const me = await bot.getMe();
    const link = `https://t.me/${me.username}?start=${code}`;

    return bot.sendMessage(id,
      `اتاق ساخته شد!\nکد: ${code}\nظرفیت: ${max} نفر\nلینک دعوت:\n${link}`
    );
  }
});

bot.on('polling_error', error => console.log(error.message));

console.log('Patogh Bazi started!');
