const SUITS=["♠","♥","♦","♣"], RANKS=["7","8","9","10","J","Q","K","A"];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function createGame(players){
  const deck=shuffle(SUITS.flatMap(s=>RANKS.map(r=>({suit:s,rank:r}))));
  const hands=[deck.slice(0,13),deck.slice(13,26),deck.slice(26,39),deck.slice(39,52)];
  return {players:players.map(p=>p.name),hands,turn:0,trump:null,trick:[],tricks:[0,0],status:"choose_trump",
    message:"نسخه اولیه: حاکم خال حکم را انتخاب می‌کند.",leader:0};
}
function applyAction(s,player,action){
  if(s.status==="finished") return {error:"بازی تمام شده است"};
  if(player!==s.turn) return {error:"نوبت شما نیست"};
  if(s.status==="choose_trump"){
    if(player!==0) return {error:"در این نسخه بازیکن اول حکم را انتخاب می‌کند"};
    if(!["♠","♥","♦","♣"].includes(action.suit)) return {error:"خال نامعتبر است"};
    s.trump=action.suit;s.status="playing";s.message=`خال حکم ${s.trump} شد.`;return {ok:true};
  }
  if(action.type!=="play") return {error:"حرکت نامعتبر است"};
  const hand=s.hands[player], card=hand[action.index];
  if(!card) return {error:"کارت نامعتبر است"};
  if(s.trick.length && card.suit!==s.trick[0].card.suit && hand.some(c=>c.suit===s.trick[0].card.suit))
    return {error:"باید از خال شروع‌شده بازی کنی"};
  hand.splice(action.index,1);s.trick.push({player,card});
  if(s.trick.length<4){s.turn=(player+1)%4;return {ok:true};}
  const lead=s.trick[0].card.suit;
  const value=c=>RANKS.indexOf(c.rank)+(c.suit===s.trump?100:0);
  const winner=s.trick.reduce((a,b)=>value(b.card)>value(a.card)?b:a).player;
  s.tricks[winner%2]++;
  s.trick=[];s.leader=winner;s.turn=winner;
  if(s.hands.every(h=>h.length===0)){s.status="finished";s.message=`تیم ${s.tricks[0]>s.tricks[1]?"اول":"دوم"} برنده شد.`;}
  else s.message=`این دست را بازیکن ${winner+1} برد.`;
  return {ok:true};
}
module.exports={createGame,applyAction};
