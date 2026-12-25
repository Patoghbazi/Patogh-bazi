const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["7", "8", "9", "10", "J", "Q", "K", "A"];

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function createGame(players) {
  if (!players || players.length !== 4) {
    throw new Error("بازی حکم به ۴ بازیکن نیاز دارد");
  }

  const deck = shuffle(
    SUITS.flatMap(suit =>
      RANKS.map(rank => ({ suit, rank }))
    )
  );

  const hands = [
    deck.slice(0, 13),
    deck.slice(13, 26),
    deck.slice(26, 39),
    deck.slice(39, 52)
  ];

  return {
    players: players.map(p => ({ id: p.id, name: p.name })),
    hands,
    turn: 0,
    leader: 0,
    trump: null,
    trick: [],
    tricks: [0, 0],
    status: "choose_trump",
    message: "بازیکن اول خال حکم را انتخاب کند."
  };
}

function applyAction(game, player, action) {
  if (game.status === "finished") {
    return { error: "بازی تمام شده است" };
  }

  if (player !== game.turn) {
    return { error: "نوبت شما نیست" };
  }

  if (game.status === "choose_trump") {
    if (player !== game.leader) {
      return { error: "فقط حاکم می‌تواند حکم را انتخاب کند" };
    }

    if (!SUITS.includes(action.suit)) {
      return { error: "خال نامعتبر است" };
    }

    game.trump = action.suit;
    game.status = "playing";
    game.message = `خال حکم ${game.trump} انتخاب شد.`;
    return { ok: true };
  }

  if (action.type !== "play") {
    return { error: "حرکت نامعتبر است" };
  }

  const hand = game.hands[player];
  const card = hand[action.index];

  if (!card) {
    return { error: "کارت نامعتبر است" };
  }

  if (
    game.trick.length > 0 &&
    card.suit !== game.trick[0].card.suit &&
    hand.some(c => c.suit === game.trick[0].card.suit)
  ) {
    return { error: "باید از خال شروع‌شده بازی کنی" };
  }

  hand.splice(action.index, 1);
  game.trick.push({ player, card });

  if (game.trick.length < 4) {
    game.turn = (player + 1) % 4;
    game.message = "کارت بازی شد.";
    return { ok: true };
  }

  const leadSuit = game.trick[0].card.suit;

  function value(c) {
    return RANKS.indexOf(c.rank) +
      (c.suit === game.trump ? 100 : 0) +
      (c.suit === leadSuit ? 10 : 0);
  }

  const winner = game.trick.reduce((a, b) =>
    value(b.card) > value(a.card) ? b : a
  ).player;

  game.tricks[winner % 2]++;
  game.trick = [];
  game.leader = winner;
  game.turn = winner;

  if (game.hands.every(h => h.length === 0)) {
    game.status = "finished";

    if (game.tricks[0] === game.tricks[1]) {
      game.message = "بازی مساوی شد.";
    } else {
      game.message = `تیم ${game.tricks[0] > game.tricks[1] ? "اول" : "دوم"} برنده شد!`;
    }
  } else {
    game.message = `بازیکن ${winner + 1} این دست را برد.`;
  }

  return { ok: true };
}

module.exports = { createGame, applyAction };
