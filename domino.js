function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function createGame(players){
  const deck=[]; for(let a=0;a<=6;a++) for(let b=a;b<=6;b++) deck.push([a,b]);
  shuffle(deck);
  return { players:players.map(p=>p.name), hands:[deck.splice(0,7),deck.splice(0,7)], boneyard:deck,
    line:[], turn:0, status:"playing", message:"بازی شروع شد؛ مهره مناسب را انتخاب کن." };
}
function canPlay(tile,line){
  if(!line.length) return true;
  const [left,right]=line;
  return tile.includes(left[0]) || tile.includes(right[1]) || tile.includes(left[1]) || tile.includes(right[0]);
}
function applyAction(s, player, action){
  if(s.status!=="playing") return {error:"بازی تمام شده است"};
  if(player!==s.turn) return {error:"نوبت شما نیست"};
  if(action.type==="draw"){
    if(!s.boneyard.length) return {error:"مهره‌ای برای برداشتن باقی نمانده"};
    s.hands[player].push(s.boneyard.pop()); s.message="یک مهره برداشتی.";
    return {ok:true};
  }
  if(action.type==="play"){
    const i=Number(action.index), tile=s.hands[player][i];
    if(!tile) return {error:"مهره نامعتبر است"};
    if(!canPlay(tile,s.line)) return {error:"این مهره به دو سر زنجیره نمی‌خورد"};
    let placed=tile.slice();
    if(!s.line.length) s.line.push(placed);
    else {
      const left=s.line[0], right=s.line[s.line.length-1];
      if(tile[0]===right[1]) s.line.push(placed);
      else if(tile[1]===right[1]) s.line.push([tile[1],tile[0]]);
      else if(tile[1]===left[0]) s.line.unshift(placed);
      else if(tile[0]===left[0]) s.line.unshift([tile[1],tile[0]]);
      else return {error:"جهت قرارگیری مهره معتبر نیست"};
    }
    s.hands[player].splice(i,1);
    if(!s.hands[player].length){s.status="finished";s.message=`${s.players[player]} برنده شد!`;}
    else {s.turn=1-player;s.message="مهره گذاشته شد.";}
    return {ok:true};
  }
  return {error:"حرکت ناشناخته است"};
}
module.exports={createGame,applyAction};
