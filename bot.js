const TelegramBot = require('node-telegram-bot-api');
const hokm = require('./hokm');

const token = process.env.BOT_TOKEN;
if (!token) throw new Error('BOT_TOKEN missing');

const bot = new TelegramBot(token, { polling: true });

const rooms = {};
const games = {};

function makeCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function cardName(card) {
  return `${card.rank}${card.suit}`;
}

async function startGame(code) {
  const room = rooms[code];

  if (!room || room.players.length !== 4) return;

  const game = hokm.createGame(room.players);
  games[code] = game;
  room.started = true;

  for (const player of room.players) {
    await bot.sendMessage(
      player.id,
      '🎮 بازی حکم شروع شد!\nچهار بازیکن آماده‌اند.'
    );
  }

  await promptTurn(code);
}

async function promptTurn(code) {
  const game = games[code];
  if (!game || game.status === 'finished') return;

  const playerIndex = game.turn;
  const player = game.players[playerIndex];

  if (game.status === 'choose_trump') {
    const keyboard = [
      ['♠', '♥'],
      ['♦', '♣']
    ].map(row => row.map(suit => ({
      text: suit,
      callback_data: `hokm:trump:${suit}`
    })));

    return bot.sendMessage(
      player.id,
      '👑 نوبت انتخاب خال حکم است:',
      { reply_markup: { inline_keyboard: keyboard } }
    );
  }

  const cards = game.hands[playerIndex];

  const keyboard = cards.map((card, index) => [{
    text: cardName(card),
    callback_data: `hokm:play:${index}`
  }]);

  await bot.sendMessage(
    player.id,
    `🃏 نوبت شماست!\nخال حکم: ${game.trump}\nکارت موردنظرت را انتخاب کن:`,
    { reply_markup: { inline_keyboard: keyboard } }
  );
}

async function announce(code, message) {
  const game = games[code];
  if (!game) return;

  for (const player of game.players) {
    await bot.sendMessage(player.id, message);
  }
}

bot.onText(/\/start(?: (.+))?/, async (msg, match) => {
  const id = msg.chat.id;
  const name = msg.from.first_name || 'بازیکن';
  const code = match[1];

  if (code && rooms[code]) {
    const room = rooms[code];

    if (room.started) {
      return bot.sendMessage(id, 'این بازی قبلاً شروع شده است.');
    }

    if (room.players.some(p => p.id === id)) {
      return bot.sendMessage(id, 'شما عضو این اتاق هستید.');
    }

    if (room.players.length >= 4) {
      return bot.sendMessage(id, 'ظرفیت اتاق تکمیل است.');
    }

    room.players.push({ id, name });

    await bot.sendMessage(id, 'به اتاق پاتوق بازی پیوستی!');
    await bot.sendMessage(room.host, `${name} وارد اتاق شد.`);

    if (room.players.length === 4) {
      await startGame(code);
    } else {
      await bot.sendMessage(
        room.host,
        `تعداد بازیکنان: ${room.players.length} از 4`
      );
    }

    return;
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

  if (msg.text === '🃏 ساخت اتاق حکم') {
    const code = makeCode();

    rooms[code] = {
      host: id,
      players: [{ id, name }],
      started: false
    };

    const me = await bot.getMe();
    const link = `https://t.me/${me.username}?start=${code}`;

    return bot.sendMessage(
      id,
      `اتاق حکم ساخته شد!\nکد: ${code}\nظرفیت: ۴ نفر\nلینک دعوت:\n${link}`
    );
  }

  if (msg.text === '🎲 ساخت اتاق دومینو') {
    return bot.sendMessage(
      id,
      'بخش دومینو هنوز به ربات وصل نشده است.'
    );
  }
});

bot.on('callback_query', async query => {
  const id = query.from.id;
  const data = query.data || '';

  if (!data.startsWith('hokm:')) return;

  const parts = data.split(':');
  const actionType = parts[1];

  let found = null;
  let playerIndex = -1;

  for (const [code, game] of Object.entries(games)) {
    const index = game.players.findIndex(p => p.id === id);
    if (index !== -1) {
      found = { code, game };
      playerIndex = index;
      break;
    }
  }

  if (!found) {
    return bot.answerCallbackQuery(query.id, {
      text: 'بازی پیدا نشد.'
    });
  }

  const { code, game } = found;

  if (playerIndex !== game.turn) {
    return bot.answerCallbackQuery(query.id, {
      text: 'الان نوبت شما نیست!'
    });
  }

  let result;

  if (actionType === 'trump') {
    result = hokm.applyAction(game, playerIndex, {
      suit: parts[2]
    });
  } else if (actionType === 'play') {
    result = hokm.applyAction(game, playerIndex, {
      type: 'play',
      index: Number(parts[2])
    });
  }

  if (!result || result.error) {
    return bot.answerCallbackQuery(query.id, {
      text: result?.error || 'حرکت نامعتبر است.'
    });
  }

  await bot.answerCallbackQuery(query.id, {
    text: 'حرکت ثبت شد.'
  });

  if (game.status === 'finished') {
    await announce(code, `🏆 ${game.message}`);
    return;
  }

  await announce(code, game.message);
  await promptTurn(code);
});

bot.on('polling_error', error => {
  console.log(error.message);
});

console.log('Patogh Bazi started!');
