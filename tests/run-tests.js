const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const fakeDocument = {
  getElementById: () => null,
  querySelectorAll: () => [],
  querySelector: () => null,
  createElement: () => ({ options: [], appendChild(){}, classList:{add(){},remove(){},toggle(){}}, style:{} }),
  addEventListener: () => {},
  body: { classList:{add(){},remove(){},toggle(){}}, appendChild(){} }
};
const ctx = vm.createContext({
  console, Date, Math, Number, String, Array, Object, Map, Set, JSON, RegExp,
  document: fakeDocument,
  window: { addEventListener(){}, location:{}, matchMedia:()=>({matches:false,addEventListener(){}}) },
  navigator: {}, localStorage:{getItem(){return null},setItem(){},removeItem(){}},
  alert(){}, prompt(){return null}, confirm(){return true}, restoreLogin(){}, setTimeout, clearTimeout, setInterval, clearInterval,
  fetch: async()=>({json:async()=>({ok:true})})
});

for (const file of ['state.js','ui.js','match-engine.js','matches.js','rounds.js','standings.js','data.js','stats.js','history.js','players.js','auth.js']) {
  vm.runInContext(fs.readFileSync(path.join(root,'js',file),'utf8'), ctx, {filename:file});
}

const tests=[];
function test(name, fn){ tests.push({name,fn}); }
function eq(actual, expected, msg=''){ if (actual !== expected) throw new Error(`${msg} expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
function ok(value,msg='expected truthy'){ if(!value) throw new Error(msg); }
function near(actual, expected, eps=1e-9){ if(Math.abs(actual-expected)>eps) throw new Error(`expected ${expected}, got ${actual}`); }
function run(code){ return vm.runInContext(code,ctx); }
function setState(obj){ run(`Object.assign(state, ${JSON.stringify(obj)})`); }
function reset(){ setState({players:[],matches:[],seasons:[],seasonPlayers:[],history:[],seasonBonus:[],seasonBonusAuthoritative:false,activeSeasonIds:null,avatarSeasonId:null,seasonConfigError:'',seasonIssues:[],activeSeasonId:4,activeSeason:'2026-PRE',currentUser:null,calculatedStandings:[],calculatedAvatarStandings:[],editingSeasonId:null,isEditing:false}); fakeDocument.getElementById=()=>null; fakeDocument.querySelectorAll=()=>[]; }
function baseMatch(over={}) { return Object.assign({seasonId:4,Season:'2026-PRE',id:'J1-M1',fecha:'2026-09-27',round:1,teamA_player1:'A',teamA_player2:'B',teamB_player1:'C',teamB_player2:'D',vaca1:'30',vaca2:'23',vaca3:'30',winner:'A/B',status:'confirmed',createdBy:'A',createdAt:'2026-09-27T10:00:00.000Z',avatarPlayers:'',faultPlayers:''},over); }
function standings(players,matches,bonus=[]){ reset(); setState({players:players.map(name=>({name})),matches,seasonBonus:bonus,activeSeasonId:4}); return JSON.parse(run('JSON.stringify(calculateStandings())')); }

// Match engine
test('T01 T4 30/23/30 = 2-1 y 8-3 juegos',()=>{ const r=run(`calculateMatch('30','23','30',4)`); ok(r.valid&&r.complete); eq(r.vacasA,2);eq(r.vacasB,1);eq(r.gamesA,8);eq(r.gamesB,3);eq(r.winnerSide,'A'); });
test('T02 T4 resultado incompleto no se da por completo',()=>{ const r=run(`calculateMatch('30','','',4)`); ok(r.valid);eq(r.complete,false); });
test('T03 T4 rechaza marcador legacy 20',()=>{ eq(run(`calculateMatch('20','21','',4).valid`),false); });
test('T04 T1 acepta reglas legacy 20/21',()=>{ const r=run(`calculateMatch('20','12','20',1)`); ok(r.valid&&r.complete);eq(r.winnerSide,'A'); });
test('T05 T1 rechaza 30',()=>{ eq(run(`calculateMatch('30','','',1).valid`),false); });

// Scoring and avatar
test('T06 victoria suma 3 a cada ganador',()=>{ const s=standings(['A','B','C','D'],[baseMatch()]); eq(s.find(x=>x.player==='A').points,3);eq(s.find(x=>x.player==='B').points,3);eq(s.find(x=>x.player==='C').points,0); });
test('T07 avatar T4 resta 0.1 solo al usuario marcado',()=>{ const s=standings(['A','B','C','D'],[baseMatch({avatarPlayers:'A'})]); near(s.find(x=>x.player==='A').points,2.9);eq(s.find(x=>x.player==='B').points,3);eq(s.find(x=>x.player==='A').avatar,1);eq(s.find(x=>x.player==='B').avatar,0); });
test('T08 dos avatares cuentan solo los usados',()=>{ const s=standings(['A','B','C','D'],[baseMatch({avatarPlayers:'A;C'})]);eq(s.find(x=>x.player==='A').avatar,1);eq(s.find(x=>x.player==='C').avatar,1);eq(s.find(x=>x.player==='B').avatar,0); });
test('T09 avatar T3 cuenta pero no resta puntos',()=>{ reset(); setState({players:[{name:'A'},{name:'B'},{name:'C'},{name:'D'}],matches:[baseMatch({seasonId:3,Season:'2025-2026',avatarPlayers:'A'})],seasonBonus:[],activeSeasonId:3}); const s=JSON.parse(run('JSON.stringify(calculateStandings())'));eq(s.find(x=>x.player==='A').points,3);eq(s.find(x=>x.player==='A').avatar,1); });
test('T10 múltiples usos de avatar acumulan -0.1 por partida',()=>{ const s=standings(['A','B','C','D'],[baseMatch({id:'1',avatarPlayers:'A'}),baseMatch({id:'2',avatarPlayers:'A'})]);near(s.find(x=>x.player==='A').points,5.8);eq(s.find(x=>x.player==='A').avatar,2); });

// Bonus
test('T11 seasonBonus aparece aun con 0 partidas',()=>{ const s=standings(['Alvaro'],[],[{seasonId:4,player:'Alvaro',points:3,reason:'Puto Amo temporada 3'}]);eq(s[0].player,'Alvaro');eq(s[0].points,3);eq(s[0].pj,0); });
test('T12 bonus de otra temporada no se aplica',()=>{ const s=standings(['Alvaro'],[],[{seasonId:3,player:'Alvaro',points:3}]);eq(s[0].points,0); });
test('T12B seasonBonus real del Sheet se normaliza y suma +3',()=>{ const raw=[{seasonId:4,player:'Alvaro',points:3,reason:'Puto Amo temporada 3'}]; ctx.__raw=raw; const normalized=JSON.parse(run('JSON.stringify(normalizeSeasonBonus(__raw))')); const s=standings(['Alvaro'],[],normalized);eq(s.find(x=>x.player==='Alvaro').points,3);eq(s.find(x=>x.player==='Alvaro').pj,0); });
test('T12C seasonBonus se suma a puntos obtenidos en partidas',()=>{ const raw=[{seasonId:4,player:'A',points:3,reason:'Bonus'}]; ctx.__raw=raw; const normalized=JSON.parse(run('JSON.stringify(normalizeSeasonBonus(__raw))')); const s=standings(['A','B','C','D'],[baseMatch()],normalized);eq(s.find(x=>x.player==='A').points,6); });
test('T12D integración getData real: seasonbonus -> state -> Alvaro pierde y conserva +3',()=>{ const payload={players:[{name:'A'},{name:'B'},{name:'Alvaro'},{name:'D'}],matches:[baseMatch({teamB_player1:'Alvaro'})],seasons:[{seasonId:4,Season:'2026-PRE',active:'SI'}],seasonbonus:[{seasonId:4,player:'Alvaro',points:3,reason:'Puto Amo temporada 3'}]}; ctx.__payload=payload; run('applyDataPayload(__payload)'); const s=JSON.parse(run('JSON.stringify(calculateStandings())')); const a=s.find(x=>x.player==='Alvaro'); eq(run('state.activeSeasonId'),4); eq(run('state.seasonBonus.length'),1); eq(a.pj,1); eq(a.points,3); });

test('T12E bonus integrado por backend en player suma +3',()=>{ reset(); setState({players:[{name:'Alvaro',seasonBonusPoints:3}],matches:[],seasonBonus:[],activeSeasonId:4}); const s=JSON.parse(run('JSON.stringify(calculateStandings())'));eq(s.find(x=>x.player==='Alvaro').points,3); });
test('T12F bonus backend + array auxiliar no se duplica',()=>{ reset(); setState({players:[{name:'Alvaro',seasonBonusPoints:3}],matches:[],seasonBonus:[{seasonId:4,player:'Alvaro',points:3}],activeSeasonId:4}); const s=JSON.parse(run('JSON.stringify(calculateStandings())'));eq(s.find(x=>x.player==='Alvaro').points,3); });

// Season isolation
test('T13 clasificación solo usa activeSeasonId',()=>{ const s=standings(['A','B','C','D'],[baseMatch({seasonId:4,id:'J1-M1'}),baseMatch({seasonId:3,Season:'2025-2026',id:'J1-M1'})]);eq(s.find(x=>x.player==='A').pj,1);eq(s.find(x=>x.player==='A').points,3); });

// Tie-breaks
test('T14 desempate prioriza diferencia JG-JP',()=>{ const rows=[{player:'A',points:3,jg:7,jp:5,penal:0,avatar:0},{player:'B',points:3,jg:8,jp:7,penal:0,avatar:0}]; rows.sort((a,b)=>b.points-a.points||((b.jg-b.jp)-(a.jg-a.jp))||b.jg-a.jg||a.jp-b.jp||a.penal-b.penal||a.avatar-b.avatar||a.player.localeCompare(b.player));eq(rows[0].player,'A'); });
test('T15 tras misma diferencia prioriza JG',()=>{ const rows=[{player:'A',points:3,jg:7,jp:5,penal:0,avatar:0},{player:'B',points:3,jg:8,jp:6,penal:0,avatar:0}]; rows.sort((a,b)=>b.points-a.points||((b.jg-b.jp)-(a.jg-a.jp))||b.jg-a.jg||a.jp-b.jp||a.penal-b.penal||a.avatar-b.avatar);eq(rows[0].player,'B'); });
test('T16 tras igualdad prioriza menor penalización',()=>{ const rows=[{player:'A',points:3,jg:7,jp:5,penal:1,avatar:0},{player:'B',points:3,jg:7,jp:5,penal:0,avatar:2}]; rows.sort((a,b)=>b.points-a.points||((b.jg-b.jp)-(a.jg-a.jp))||b.jg-a.jg||a.jp-b.jp||a.penal-b.penal||a.avatar-b.avatar);eq(rows[0].player,'B'); });
test('T17 último desempate deportivo = menos avatares',()=>{ const rows=[{player:'A',points:3,jg:7,jp:5,penal:0,avatar:2},{player:'B',points:3,jg:7,jp:5,penal:0,avatar:1}]; rows.sort((a,b)=>b.points-a.points||((b.jg-b.jp)-(a.jg-a.jp))||b.jg-a.jg||a.jp-b.jp||a.penal-b.penal||a.avatar-b.avatar);eq(rows[0].player,'B'); });

// Permissions
test('T18 admin puede editar cualquier resultado',()=>{ reset(); setState({currentUser:{name:'Admin',role:'admin'}}); const m=baseMatch({createdBy:'A'}); ctx.__m=m;eq(run('canEditMatch(__m)'),true); });
test('T19 autor participante puede editar su propuesta',()=>{ reset(); setState({currentUser:{name:'A',role:'player'}});ctx.__m=baseMatch({status:'pending',createdBy:'A'});eq(run('canEditMatch(__m)'),true); });
test('T20 rival no puede editar propuesta',()=>{ reset();setState({currentUser:{name:'C',role:'player'}});ctx.__m=baseMatch({status:'pending',createdBy:'A'});eq(run('canEditMatch(__m)'),false); });
test('T21 autor no puede confirmar su propuesta',()=>{ reset();setState({currentUser:{name:'A',role:'player'}});ctx.__m=baseMatch({status:'pending',createdBy:'A'});eq(run('canConfirmMatch(__m)'),false); });
test('T22 pareja del autor tampoco confirma',()=>{ reset();setState({currentUser:{name:'B',role:'player'}});ctx.__m=baseMatch({status:'pending',createdBy:'A'});eq(run('canConfirmMatch(__m)'),false); });
test('T23 rival sí puede confirmar',()=>{ reset();setState({currentUser:{name:'C',role:'player'}});ctx.__m=baseMatch({status:'pending',createdBy:'A'});eq(run('canConfirmMatch(__m)'),true); });
test('T24 admin puede confirmar siempre',()=>{ reset();setState({currentUser:{name:'Admin',role:'admin'}});ctx.__m=baseMatch({status:'pending',createdBy:'A'});eq(run('canConfirmMatch(__m)'),true); });

// Integration/source guards for bugs found in production
test('T29 loadData refresca seasonbonus siempre desde getSeasonBonus',()=>{
  const src=fs.readFileSync(path.join(root,'js','data.js'),'utf8');
  ok(src.includes('apiGet("getSeasonBonus")'),'loadData debe consultar getSeasonBonus');
  ok(!src.includes('if (!state.seasonBonus.length)'),'getSeasonBonus no debe depender de que getData venga vacío');
});
test('T30 Pozo renderiza DIF antes de JG',()=>{
  const src=fs.readFileSync(path.join(root,'js','standings.js'),'utf8');
  const start=src.indexOf('preferredBody.innerHTML');
  const end=src.indexOf('const allTimeRows', start);
  const block=src.slice(start,end);
  const dif='${r.jg - r.jp > 0 ? "+" : ""}${r.jg - r.jp}';
  ok(block.includes(dif),'El Pozo debe incluir la celda DIF');
  ok(block.indexOf(dif) < block.indexOf('${r.jg}'),'DIF debe ir antes de JG');
});

// Status / auto confirmation
test('T25 pending completo <24h sigue pending',()=>{ctx.__m=baseMatch({status:'pending',createdAt:new Date(Date.now()-23*36e5).toISOString()});eq(run('effectiveStatus(__m)'),'pending');});
test('T26 pending completo >24h se considera confirmed',()=>{ctx.__m=baseMatch({status:'pending',createdAt:new Date(Date.now()-25*36e5).toISOString()});eq(run('effectiveStatus(__m)'),'confirmed');});
test('T27 rejected nunca auto-confirma',()=>{ctx.__m=baseMatch({status:'rejected',createdAt:new Date(Date.now()-48*36e5).toISOString()});eq(run('effectiveStatus(__m)'),'rejected');});
test('T28 pending incompleto no auto-confirma',()=>{ctx.__m=baseMatch({status:'pending',vaca2:'',vaca3:'',createdAt:new Date(Date.now()-48*36e5).toISOString()});eq(run('effectiveStatus(__m)'),'pending');});

test('T31 backend publica versión 3.3.0 y GET getSeasonBonus',()=>{
  const src=fs.readFileSync(path.join(root,'backend','Code.gs'),'utf8');
  ok(src.includes('BACKEND_VERSION = "3.3.0"'),'backend debe identificar la versión desplegada');
  ok(src.includes('action === "getSeasonBonus"'),'doGet debe exponer getSeasonBonus');
});
test('T32 frontend obtiene seasonbonus por GET sin caché',()=>{
  const apiSrc=fs.readFileSync(path.join(root,'js','api.js'),'utf8');
  const dataSrc=fs.readFileSync(path.join(root,'js','data.js'),'utf8');
  ok(apiSrc.includes('cache: "no-store"'),'GET diagnóstico debe evitar caché');
  ok(dataSrc.includes('apiGet("getSeasonBonus")'),'loadData debe usar endpoint GET verificable');
});

// V3.3.0: datos de prueba exclusivamente sintéticos.
const GUEST = "Artista Invitado";
function dualPayload() {
  const names = "ABCDEFGHIJKL".split("");
  return {
    players: [...names.map((name,i)=>({id:String(i+1),name,role:'player',seasonBonusPoints:0})),
      {id:'13',name:GUEST,role:'guest',password:''}],
    seasons: [{seasonId:6,label:'Avatar',active:'SI',type:'avatar'},
      {seasonId:4,label:'Anterior',active:'NO'},
      {seasonId:5,label:'Principal',active:'SI',type:'main'}],
    seasonplayers: names.map((name,i)=>({seasonId:i<8?5:6,playerId:String(i+1)})),
    matches: [],
    seasonBonus: []
  };
}
function guestMatch(over={}) {
  return baseMatch({seasonId:6,teamA_player1:'I',teamA_player2:GUEST,
    teamB_player1:'J',teamB_player2:GUEST,winner:'I/'+GUEST,createdBy:'I',...over});
}
function apply(payload){ctx.__payload=payload;run('applyDataPayload(__payload)');}
function jsonEval(code){return JSON.parse(run('JSON.stringify('+code+')'));}
function rowFor(rows,name){return rows.find(r=>r.player===name);}
function mockElement(value='') {
  const classes=new Set();let inputValue=String(value);
  return {get value(){return inputValue;},set value(v){inputValue=String(v);},options:[],appendChild(opt){this.options.push(opt);},innerHTML:'',textContent:'',scrolled:false,classList:{
    add(...args){args.forEach(c=>classes.add(c));},
    remove(...args){args.forEach(c=>classes.delete(c));},
    toggle(c,force){if(force===undefined) force=!classes.has(c);if(force) classes.add(c);else classes.delete(c);return force;},
    contains(c){return classes.has(c);}
  },scrollIntoView(){this.scrolled=true;}};
}
function mockDom(ids) {
  const els=Object.fromEntries(ids.map(id=>[id,mockElement()]));
  fakeDocument.getElementById=id=>els[id]||null;
  return els;
}
test('T33 una activa legacy: ocho primeros y cuatro restantes, sin invitado',()=>{
  const p=dualPayload();p.seasons=[{seasonId:5,label:'Común',active:'SI'}];p.seasonplayers=[];
  apply(p);eq(run('isDualSeason()'),false);
  eq(jsonEval('calculateStandings()').length,12);
  const el=mockDom(['standingsBody','preferredAvatarsBody','allTimeRankingBody']);
  run('state.calculatedStandings=calculateStandings(); renderStandings()');
  ok(el.standingsBody.innerHTML.includes('>8</td>'));ok(!el.standingsBody.innerHTML.includes('>9</td>'));
  ok(el.preferredAvatarsBody.innerHTML.includes('>9</td>'));ok(!el.preferredAvatarsBody.innerHTML.includes('bg-sky-950/60'));
  ok(!el.allTimeRankingBody.innerHTML.includes(GUEST));
});
test('T34 dual reconoce tipo, no orden, y separa 8 y 4 con 0 PJ',()=>{
  apply(dualPayload());eq(run('state.activeSeasonId'),5);eq(run('state.avatarSeasonId'),6);
  eq(JSON.stringify(jsonEval('getActiveSeasonIds()')),JSON.stringify([5,6]));
  const a=jsonEval('calculateStandings(5)'),b=jsonEval('calculateStandings(6)');
  eq(a.length,8);eq(b.length,4);ok(b.every(r=>r.pj===0 && r.points===0));ok(!rowFor(a,'I'));
});
test('T35 dual: puntos independientes aunque ID de partido sea igual',()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:5}),guestMatch()];apply(p);
  eq(rowFor(jsonEval('calculateStandings(5)'),'A').points,3);
  eq(rowFor(jsonEval('calculateStandings(6)'),'I').points,3);
  eq(rowFor(jsonEval('calculateStandings(6)'),'J').points,0);
  eq(run('findMatch("J1-M1",5).teamA_player1'),'A');
  eq(run('findMatch("J1-M1",6).teamA_player1'),'I');
  eq(run('state.matches.every(isActiveSeasonMatch)'),true);
});
test('T36 dual: bonus por liga y sin doble conteo de valor integrado',()=>{
  const p=dualPayload();p.players[0].seasonBonusPoints=99;p.players[8].seasonBonusPoints=77;
  p.matches=[guestMatch()];p.seasonBonus=[{seasonId:5,player:'A',points:2},{seasonId:6,player:'I',points:1.5},{seasonId:6,player:'K',points:3},{seasonId:5,player:'I',points:100},{seasonId:6,player:GUEST,points:100}];
  apply(p);const a=jsonEval('calculateStandings(5)'),b=jsonEval('calculateStandings(6)');
  eq(rowFor(a,'A').points,2);eq(rowFor(b,'I').points,4.5);eq(rowFor(b,'K').points,3);
  eq(rowFor(b,'K').pj,0);ok(!rowFor(a,'I')&&!rowFor(b,GUEST));eq(jsonEval('getSeasonIssues()').length,2);
});
test('T37 bonus autoritativo vacío no conserva valor integrado obsoleto',()=>{
  const p=dualPayload();p.seasons=[{seasonId:5,active:'SI'}];p.seasonplayers=[];p.players[0].seasonBonusPoints=3;apply(p);
  eq(rowFor(jsonEval('calculateStandings()'),'A').points,0);
});
test('T38 dual: miembros variables y numeración/colores Pozo',()=>{
  const p=dualPayload();p.players.push({id:'14',name:'M',role:'player'});p.seasonplayers.push({seasonId:5,playerId:'14'});
  apply(p);eq(jsonEval('calculateStandings(5)').length,9);
  const el=mockDom(['standingsBody','preferredAvatarsBody','allTimeRankingBody','mainRankDescription','avatarRankDescription']);
  run('state.calculatedStandings=calculateStandings();state.calculatedAvatarStandings=calculateStandings(6);renderStandings()');
  ok(el.standingsBody.innerHTML.includes('>9</td>'));
  eq((el.preferredAvatarsBody.innerHTML.match(/bg-sky-950\/60/g)||[]).length,2);
  eq((el.preferredAvatarsBody.innerHTML.match(/bg-red-950\/40/g)||[]).length,1);
  ok(el.preferredAvatarsBody.innerHTML.includes('>1</td>')&&el.preferredAvatarsBody.innerHTML.includes('>4</td>'));
});
test('T39 cierre ambas ligas: ninguna activa, histórico sigue disponible',()=>{
  const p=dualPayload();p.seasons.forEach(s=>s.active='NO');p.matches=[guestMatch()];
  apply(p);eq(run('state.activeSeasonId'),null);eq(jsonEval('calculateStandings()').length,0);
  eq(rowFor(jsonEval('calculateAllTimeRanking()'),'I').wins,1);
});
test('T40 configuración inválida: tipos duplicados y activos >2',()=>{
  let p=dualPayload();p.seasons[0].type='main';apply(p);ok(run('state.seasonConfigError'));
  eq(jsonEval('calculateStandings()').length,0);
  p=dualPayload();p.seasons[1].active='SI';apply(p);ok(run('state.seasonConfigError'));
});
test('T41 configuración inválida: membresía doble, duplicada, invitada o ausente',()=>{
  for(const entry of [{seasonId:6,playerId:'1'},{seasonId:5,playerId:'1'},{seasonId:6,playerId:'13'},{seasonId:6,playerId:'999'}]){
    const p=dualPayload();p.seasonplayers.push(entry);apply(p);ok(run('state.seasonConfigError'));
  }
  const p=dualPayload();p.seasonplayers=p.seasonplayers.filter(r=>r.seasonId===5);apply(p);ok(run('state.seasonConfigError'));
});
test('T42 configuración inválida: ID activo vacío o ilegible',()=>{
  const p=dualPayload();p.seasons[0].seasonId='';apply(p);ok(run('state.seasonConfigError'));
});
test('T43 modo común con composición explícita también excluye ajenos',()=>{
  const p=dualPayload();p.seasons[0].active='NO';apply(p);eq(jsonEval('calculateStandings()').length,8);
});
test('T44 roster inválido: no se computa y se notifica',()=>{
  const p=dualPayload();p.matches=[guestMatch({teamA_player1:'A',winner:'A/'+GUEST})];apply(p);
  eq(rowFor(jsonEval('calculateStandings(6)'),'J').pj,0);eq(jsonEval('getSeasonIssues()').length,1);
  ok(!rowFor(jsonEval('calculateStandings(6)'),'A'));
});
test('T45 invitados: dos, uno, ninguno, repetir oficial, dos en misma pareja y liga main',()=>{
  apply(dualPayload());
  eq(run('validateMatchPlayers(["I","Artista Invitado","J","Artista Invitado"],6).ok'),true);
  eq(run('validateMatchPlayers(["I","Artista Invitado","J","K"],6).ok'),true);
  eq(run('validateMatchPlayers(["I","J","K","L"],6).ok'),true);
  eq(run('validateMatchPlayers(["I","Artista Invitado","I","Artista Invitado"],6).ok'),false);
  eq(run('validateMatchPlayers(["I","J","Artista Invitado","Artista Invitado"],6).ok'),false);
  eq(run('validateMatchPlayers(["A","Artista Invitado","B","C"],5).ok'),false);
});
test('T46 resultado ganador A y B con invitado repetido, también sin winner',()=>{
  const p=dualPayload();p.matches=[guestMatch(),guestMatch({id:'2',vaca1:'03',vaca2:'13',vaca3:'',winner:GUEST+'/J'})];
  apply(p);let a=jsonEval('calculateStandings(6)');
  eq(rowFor(a,'I').pj,2);eq(rowFor(a,'I').points,3);eq(rowFor(a,'J').points,3);
  ok(!rowFor(a,GUEST));
  ctx.__m=guestMatch({winner:''});eq(JSON.stringify(jsonEval('getMatchOutcome(__m).winners')),JSON.stringify(['I']));
  eq(JSON.stringify(jsonEval('getMatchOutcome(__m).losers')),JSON.stringify(['J']));
});
test('T47 avatares, faltas y compensación nunca incluyen al invitado',()=>{
  const p=dualPayload();p.matches=[guestMatch({avatarPlayers:'I;'+GUEST,faultPlayers:'J;'+GUEST})];apply(p);
  const a=jsonEval('calculateStandings(6)');
  eq(rowFor(a,'I').points,3.9);eq(rowFor(a,'I').avatar,1);eq(rowFor(a,'J').penal,1);
  eq(rowFor(a,'J').points,-1);
  const all=jsonEval('calculateAllTimeRanking()');eq(rowFor(all,'I').avatar,1);eq(rowFor(all,'J').penal,1);ok(!rowFor(all,GUEST));
});
test('T48 estadísticas y perfiles: oficiales computan, guest solo en detalle',()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:5}),guestMatch(),guestMatch({id:'2'})];apply(p);
  const stats=jsonEval('getPlayerStats()');eq(stats.I.played,2);eq(stats.I.wins,2);eq(stats.J.losses,2);eq(stats.I.gamesWon,16);ok(!stats[GUEST]);eq(stats.A.wins,1);
  const st=jsonEval('getDetailedPlayerStats("I")');eq(st.played,2);eq(st.wins,2);eq(st.matches[0].partner,GUEST);ok(!st.partners[GUEST]&&!st.rivals[GUEST]);
  eq(jsonEval('calculateRivalInsights("I")').victim.rival,'J');
  const el=mockDom(['topCards','topCardsSeason','pairsTable','worstPairsTable','statsActiveSeasonLabel']);
  run('renderStats()');ok(!el.pairsTable.innerHTML.includes(GUEST));ok(!el.worstPairsTable.innerHTML.includes(GUEST));
  ok(el.statsActiveSeasonLabel.textContent.includes('Principal')&&el.statsActiveSeasonLabel.textContent.includes('Avatar'));
});
test('T49 All-Time conserva nombres históricos no registrados',()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:4,teamA_player1:'Antiguo',winner:'Antiguo/B'})];apply(p);
  eq(rowFor(jsonEval('calculateAllTimeRanking()'),'Antiguo').wins,1);
});
test('T50 login y perfil: invitado no aparece ni puede restaurar sesión',()=>{
  apply(dualPayload());const el=mockDom(['loginPlayer','loginScreenPlayer','profilePlayerSelect','playersGrid']);
  run('renderLoginPlayers(); renderPlayers()');
  ok(!el.loginPlayer.innerHTML.includes(GUEST));ok(!el.profilePlayerSelect.innerHTML.includes(GUEST));ok(!el.playersGrid.innerHTML.includes(GUEST));
  run('performLogin("13","")');eq(run('state.currentUser'),null);
  const ls=ctx.localStorage;ctx.localStorage={getItem:()=> '13',setItem(){},removeItem(){}};
  try{run('restoreLogin()');eq(run('state.currentUser'),null);}finally{ctx.localStorage=ls;}
});
test('T51 permisos con invitado y mismo ID en otra liga',()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:5}),guestMatch({status:'pending'})];apply(p);ctx.__m=p.matches[1];
  setState({currentUser:{name:'I',role:'player'}});eq(run('canEditMatch(__m)'),true);eq(run('canConfirmMatch(__m)'),false);
  setState({currentUser:{name:'J',role:'player'}});eq(run('canEditMatch(__m)'),false);eq(run('canConfirmMatch(__m)'),true);
  setState({currentUser:{name:'A',role:'player'}});eq(run('canConfirmMatch(__m)'),false);
  setState({currentUser:{name:GUEST,role:'guest'}});eq(run('canConfirmMatch(__m)'),false);eq(run('canEditMatch(__m)'),false);
  setState({currentUser:{name:'A',role:'admin'}});eq(run('canConfirmMatch(__m)'),true);
});
test('T52 pendientes: ambas ligas, solo propuestas completas, prioriza confirmable',()=>{
  const p=dualPayload(),createdAt=new Date(Date.now()-3600000).toISOString();
  p.matches=[baseMatch({seasonId:5,status:'pending',createdAt,round:1}),guestMatch({status:'pending',createdAt,round:2}),
    guestMatch({id:'bad',status:'pending',vaca2:'',vaca3:'',createdAt}),guestMatch({id:'rejected',status:'rejected'}),
    baseMatch({id:'old',seasonId:4,status:'pending',createdAt})];
  apply(p);setState({currentUser:{name:'J',role:'player'}});
  eq(jsonEval('pendingConfirmationMatches()').length,2);eq(run('firstPendingMatch().seasonId'),6);
  const el=mockDom(['pendingPanel','pendingPanelText','roundsTabBtn','tab-rounds','roundFilter','roundSummaryCards','roundDashboard',run('matchCardId(firstPendingMatch())')]);
  el.roundFilter.value='1';ctx.isBusyGuard=()=>false;
  run('renderPendingPanel(); showPendingMatches()');
  ok(el.pendingPanelText.textContent.startsWith('2 '));eq(el.roundFilter.value,'all');
  ok(el.roundDashboard.innerHTML.includes(run('matchCardId(firstPendingMatch())')));
  eq(el[run('matchCardId(firstPendingMatch())')].scrolled,true);
  run('state.matches[1].status="confirmed";renderPendingPanel()');
  eq(jsonEval('pendingConfirmationMatches()').length,1);eq(run('firstPendingMatch().seasonId'),5);
  run('state.matches[0].status="rejected";renderPendingPanel()');
  eq(el.pendingPanel.classList.contains('hidden'),true);
});
test('T53 auto-24h persiste por seasonId+id y conserva autor original',async()=>{
  const p=dualPayload(),createdAt=new Date(Date.now()-25*3600000).toISOString();
  p.matches=[baseMatch({seasonId:5,status:'pending',createdAt}),guestMatch({status:'pending',createdAt})];apply(p);
  const calls=[];ctx.api=async(action,payload)=>{calls.push({action,...payload});return {ok:true};};
  eq(await run('persistExpiredAutoConfirmations()'),2);eq(calls[0].seasonId,5);eq(calls[1].seasonId,6);eq(calls[0].id,calls[1].id);
  ok(!('createdBy' in calls[0])&&!('createdAt' in calls[0]));
  eq(run('state.matches[1].createdBy'),'I');eq(run('state.matches[1].confirmedBy'),'AUTO-24H');
});
test('T54 Hall y perfil Gran Pitufo desde history, no duplicado ni invitados',()=>{
  const p=dualPayload();p.history=[{season:'2025',category:'Puto Amo',winners:'A'},
    {season:'2026',category:'Gran Pitufo',winners:'I'},{season:'2026',category:'Gran Pitufo',winners:'I'},
    {season:'2027',category:'Gran Pitufo',winners:'I'},{season:'2028',category:'Gran Pitufo',winners:GUEST}];apply(p);
  eq(run('granPitufoCount(state.players[8])'),2);eq(run('granPitufoCount(state.players[12])'),0);
  const badge=run('renderPlayerFlags(state.players[8])');
  ok(badge.includes('title="Gran Pitufo ×2"'));
  eq((badge.match(/assets\/gran-pitufo\.png\?v=3304/g)||[]).length,2);
  eq(badge.replace(/<[^>]*>/g,'').trim(),'');
  ok(!run('renderPlayerFlags(state.players[0])').includes('gran-pitufo.png'));
  const el=mockDom(['historyGrid']);run('renderHistory()');
  eq((el.historyGrid.innerHTML.match(/>Gran Pitufo</g)||[]).length,2);ok(el.historyGrid.innerHTML.includes('Puto Amo'));ok(!el.historyGrid.innerHTML.includes(GUEST));
  eq((el.historyGrid.innerHTML.match(/assets\/gran-pitufo\.png\?v=3304/g)||[]).length,2);
  eq(rowFor(jsonEval('calculateStandings(6)'),'I').points,0);
});

// Entorno y backend: mocks en memoria (sin fetch ni Sheet reales).
function backendMock(sheetId='fake_preprod_sheet',env='PREPROD',data={}) {
  const rows=JSON.parse(JSON.stringify(data));const calls=[];
  const backendCtx=vm.createContext({
    Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(alg,val)=>Array.from(crypto.createHash('sha256').update(val).digest())},
    SpreadsheetApp:{openById:id=>{calls.push(id);return {getSheetByName:n=>{
      if(!rows[n])return null;
      return {getDataRange:()=>({getValues:()=>rows[n].map(r=>[...r])}),
        appendRow:r=>rows[n].push([...r]),
        getRange:i=>({setValues:values=>{rows[n][i-1]=[...values[0]];}})};
    }};}},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({text:t,setMimeType(){return this;}})}
  });
  const src=fs.readFileSync(path.join(root,'backend','Code.gs'),'utf8').replace(/const SHEET_ID = "[^"]*";/,'const SHEET_ID = '+JSON.stringify(sheetId)+';').replace(/const BACKEND_ENV = "[^"]*";/,'const BACKEND_ENV = '+JSON.stringify(env)+';');
  vm.runInContext(src,backendCtx);
  function post(body){backendCtx.e={postData:{contents:JSON.stringify(body)}};return JSON.parse(vm.runInContext('doPost(e).text',backendCtx));}
  function get(parameter={}){backendCtx.e={parameter};return JSON.parse(vm.runInContext('doGet(e).text',backendCtx));}
  return {rows,calls,post,get,backendCtx};
}
test('T55 backend: sin configurar o entorno distinto, cero acceso a Sheet',()=>{
  let b=backendMock('');eq(b.get().configured,false);eq(b.post({action:'saveMatch',environment:'PREPROD'}).ok,false);eq(b.calls.length,0);
  b=backendMock();eq(b.get().version,'3.3.0');eq(b.get().environment,'PREPROD');eq(b.get().configured,true);
  eq(b.post({action:'saveMatch',environment:'PROD'}).ok,false);eq(b.get({action:'getData',environment:'PROD'}).ok,false);eq(b.calls.length,0);
  b.backendCtx.Utilities.computeDigest=()=>Array.from(Buffer.from(vm.runInContext('PROD_SHEET_DIGEST',b.backendCtx),'hex'));
  eq(b.get().configured,false);eq(b.post({action:'saveMatch',environment:'PREPROD'}).ok,false);eq(b.calls.length,0);
});
test('T56 backend getData: seasonplayers y bonus por liga, preserva compatibilidad',()=>{
  const b=backendMock(undefined,undefined,{
    players:[['id','name','role'],['1','A','player'],['2','I','player']],
    seasons:[['seasonId','active','type'],[6,'SI','avatar'],[5,'SI','main']],
    seasonplayers:[['seasonId','playerId'],[5,'1'],[6,'2']],
    seasonbonus:[['seasonId','player','points'],[5,'A',3],[6,'I',4]]
  });
  const d=b.post({action:'getData',environment:'PREPROD'});eq(d.activeSeasonId,5);eq(d.seasonplayers.length,2);
  eq(d.seasonBonus.length,2);eq(d.players[0].seasonBonusPoints,0);eq(d.players[1].seasonBonusPoints,0);
  eq(b.get({action:'getSeasonBonus',environment:'PREPROD'}).seasonBonus.length,2);
  b.rows.seasons[1][1]='NO';const single=b.post({action:'getData',environment:'PREPROD'});eq(single.players[0].seasonBonusPoints,3);
});
test('T57 backend saveMatch: clave compuesta y columnas omitidas preservadas',()=>{
  const b=backendMock(undefined,undefined,{matches:[['id','seasonId','status','createdBy','extra'],['1',5,'pending','A','keep5'],['1',6,'pending','I','keep6']],logs:[['fecha','user','action','details']]});
  eq(b.post({action:'saveMatch',environment:'PREPROD',id:'1',seasonId:6,status:'confirmed'}).ok,true);
  eq(b.rows.matches[1][2],'pending');eq(b.rows.matches[2][2],'confirmed');eq(b.rows.matches[2][3],'I');eq(b.rows.matches[2][4],'keep6');
  eq(b.rows.matches.length,3);eq(b.rows.logs.length,2);
});
test('T58 backend savePlayer no permite editar ficha del invitado',()=>{
  const b=backendMock(undefined,undefined,{players:[['id','name','role','description'],['13',GUEST,'guest','original']]});
  eq(b.post({action:'savePlayer',environment:'PREPROD',id:'13',description:'modified'}).ok,false);eq(b.rows.players[1][3],'original');
});
test('T59 cliente: backend incorrecto falla antes de POST (red simulada)',async()=>{
  const calls=[];let reply={ok:true,configured:true,version:'3.3.0',environment:'PROD'};
  const client=vm.createContext({document:fakeDocument,Date,window:{location:{hostname:'example.github.io',pathname:'/project/PREPROD/index.html'}},
    fetch:async(url,opts)=>{calls.push({url,opts});return {json:async()=>reply,text:async()=>JSON.stringify({ok:true})};}});
  vm.runInContext(fs.readFileSync(path.join(root,'js','config.js'),'utf8').replace(/const API_URL = "[^"]*";/,'const API_URL = "https://script.google.com/macros/s/fake/exec";').replace(/const APP_ENV = "[^"]*";/,'const APP_ENV = "PREPROD";'),client);
  vm.runInContext(fs.readFileSync(path.join(root,'js','api.js'),'utf8'),client);
  let failed=false;try{await vm.runInContext('api("getData")',client);}catch{failed=true;}
  ok(failed);eq(calls.length,1);eq(calls[0].opts.method,'GET');
  reply={ok:true,configured:true,version:'3.3.0',environment:'PREPROD'};
  await vm.runInContext('api("getData")',client);eq(calls.length,3);eq(JSON.parse(calls[2].opts.body).environment,'PREPROD');
});
test('T60 caché y sesión PREPROD no comparten claves PROD',async()=>{
  const scope='https://example.github.io/project/PREPROD/',handlers={},deleted=[];
  const pre='mus-gents-lords-'+encodeURIComponent('/project/PREPROD/')+'-v';
  const swCtx=vm.createContext({URL,Promise,self:{registration:{scope},clients:{claim(){}},addEventListener:(name,fn)=>handlers[name]=fn},
    caches:{keys:async()=>[pre+'329',pre+'330',pre+'3301',pre+'3302',pre+'3303',pre+'3304','mus-gents-lords-v329','mus-gents-lords-'+encodeURIComponent('/project/v%203.1/')+'-v330'],delete:async key=>deleted.push(key)}});
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),swCtx);
  let p;handlers.activate({waitUntil:value=>p=value});await p;
  eq(JSON.stringify(deleted),JSON.stringify([pre+'329',pre+'330',pre+'3301',pre+'3302',pre+'3303']));
  let intercepted=false;handlers.fetch({request:{url:'https://example.github.io/project/v%203.1/index.html',method:'GET'},respondWith:()=>intercepted=true});eq(intercepted,false);
  const authSrc=fs.readFileSync(path.join(root,'js','auth.js'),'utf8');
  for(const env of ['PREPROD','PROD']){
    const c=vm.createContext({APP_ENV:env});vm.runInContext(authSrc,c);
    eq(vm.runInContext('sessionKey("current_user_id")',c),env==='PREPROD'?'mus_preprod_current_user_id':'mus_current_user_id');
  }
});
test('T61 versión recursos coherente y guardas de configuración',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const scripts=[...html.matchAll(/src="(js\/[^"]+)\?v=(\d+)"/g)];
  ok(scripts.length>0&&scripts.every(x=>x[2]==='3304'));
  const config=fs.readFileSync(path.join(root,'js','config.js'),'utf8');
  ok(/const API_URL = "[^"]*";/.test(config));
  ok(/const APP_ENV = "(PREPROD|PROD)";/.test(config));
  ok(config.includes('const APP_VERSION = "3.3.0"'));
  ok(fs.readFileSync(path.join(root,'backend','Code.gs'),'utf8').includes('backendConfigured()'));
});
test('T62 edición y guardado invitado usa temporada de la tarjeta, no principal',async()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:5}),guestMatch({status:'pending',winner:'',vaca1:'',vaca2:'',vaca3:'',createdBy:'',createdAt:'',fecha:'2027-01-22T08:00:00.000Z'})];apply(p);
  setState({currentUser:{name:'I',role:'player'}});
  const el=mockDom(['matchForm','matchId','matchFecha','matchRound','teamA1','teamA2','teamB1','teamB2','vaca1','vaca2','vaca3','matchStatus','matchAvatarFlags','matchFaultFlags','matchPreview','matchValidation','appStatus']);
  ctx.isBusyGuard=()=>false;ctx.setBusy=()=>{};
  const calls=[],oldLoad=ctx.loadData;ctx.loadData=async()=>{};
  ctx.api=async(action,payload)=>{calls.push({action,...payload});return {ok:true};};
  try{
    run('editMatch(state.matches[1])');eq(run('state.editingSeasonId'),6);
    eq(el.teamA2.value,GUEST);eq(el.teamB2.value,GUEST);eq(el.matchFecha.value,'22/01/2027');
    ok(!el.matchAvatarFlags.innerHTML.includes(GUEST)&&!el.matchFaultFlags.innerHTML.includes(GUEST));
    el.vaca1.value='30';el.vaca2.value='31';el.vaca3.value='';
    await run('saveMatch()');eq(calls.length,1);eq(calls[0].seasonId,6);eq(calls[0].id,'J1-M1');eq(calls[0].winner,'I/'+GUEST);
    eq(calls[0].teamB_player2,GUEST);eq(calls[0].status,'pending');ok(!('fecha' in calls[0]));eq(run('state.matches[1].fecha'),'2027-01-22T08:00:00.000Z');
  }finally{ctx.loadData=oldLoad;}
});
test('T63 confirmar y rechazar la tarjeta avatar con ID compartido',async()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:5}),guestMatch({status:'pending'})];apply(p);
  setState({currentUser:{name:'J',role:'player'}});ctx.isBusyGuard=()=>false;ctx.setBusy=()=>{};
  const oldLoad=ctx.loadData,oldPrompt=ctx.prompt,calls=[];
  ctx.loadData=async()=>{};ctx.prompt=()=> 'Revisión de prueba';ctx.api=async(action,payload)=>{calls.push(payload);return {ok:true};};
  try{
    await run('confirmMatch("J1-M1",6)');await run('rejectMatch("J1-M1",6)');
    eq(calls[0].seasonId,6);eq(calls[0].status,'confirmed');eq(calls[1].seasonId,6);eq(calls[1].status,'rejected');eq(calls[1].rejectionReason,'Revisión de prueba');
    eq(run('state.matches[0].status'),'confirmed');
  }finally{ctx.loadData=oldLoad;ctx.prompt=oldPrompt;}
});
test('T64 misma edicion, premios de las dos ligas agrupados sin alterar sus IDs',()=>{
  const p=dualPayload();
  p.seasons.filter(s=>[5,6].includes(Number(s.seasonId))).forEach(s=>s.season='2026-2027');
  p.history=[{season:'2026-2027',category:'Puto Amo',winners:'A'}, {season:'2026-2027',category:'Gran Pitufo',winners:'I'}, {season:'2025-2026',category:'Puto Amo',winners:'B'}];
  apply(p);eq(run('state.activeSeasonId'),5);eq(run('state.avatarSeasonId'),6);
  const el=mockDom(['historyGrid']);run('renderHistory()');
  const html=el.historyGrid.innerHTML;
  eq((html.match(/>2026-2027</g)||[]).length,1);eq((html.match(/>2025-2026</g)||[]).length,1);
  eq((html.match(/>Gran Pitufo</g)||[]).length,1);
  ok(html.indexOf('>Gran Pitufo<') < html.indexOf('>2025-2026<'));
});
test('T65 icono PNG incluido en precache y recursos de frontend coherentes',async()=>{
  const handlers={};let added=[],cacheName='';
  const swCtx=vm.createContext({URL,Promise,self:{registration:{scope:'https://example.github.io/project/PREPROD/'},skipWaiting(){},addEventListener:(name,fn)=>handlers[name]=fn},
    caches:{open:async name=>{cacheName=name;return {addAll:async paths=>{added=Array.from(paths);}};}}});
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),swCtx);
  let done;handlers.install({waitUntil:value=>done=value});await done;
  ok(cacheName.endsWith('-v3304'));
  ok(added.includes('./assets/gran-pitufo.png?v=3304'));
  const png=fs.readFileSync(path.join(root,'assets','gran-pitufo.png'));
  eq(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  for(const [,script] of html.matchAll(/src="(js\/[^"]+\?v=3304)"/g))ok(added.includes('./'+script));
});
test('T66 SW raiz PROD no intercepta PREPROD ni otras versiones',async()=>{
  const handlers={},deleted=[];
  const scope='https://example.github.io/project/';
  const prod='mus-gents-lords-'+encodeURIComponent('/project/')+'-v';
  const pre='mus-gents-lords-'+encodeURIComponent('/project/PREPROD/')+'-v3301';
  const alt='mus-gents-lords-'+encodeURIComponent('/project/v%203.1/')+'-v3301';
  const c=vm.createContext({URL,Promise,fetch:async()=>({ok:true}),self:{registration:{scope},clients:{claim(){}},addEventListener:(name,fn)=>handlers[name]=fn},
    caches:{keys:async()=>[prod+'3301',prod+'3302',prod+'3303',prod+'3304',pre,alt],delete:async key=>deleted.push(key)}});
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),c);
  let done;handlers.activate({waitUntil:value=>done=value});await done;
  eq(JSON.stringify(deleted),JSON.stringify([prod+'3301',prod+'3302',prod+'3303']));
  for(const entry of ['PREPROD/','PREPROD/index.html','PREPROD/js/config.js','v%203.1/index.html','v%203.1/assets/logo.png','V%2020%20estable%20sin%20modular/index.html']){
    let intercepted=false;handlers.fetch({request:{url:scope+entry,method:'GET',mode:'navigate'},respondWith:()=>intercepted=true});eq(intercepted,false,entry);
  }
  for(const entry of ['', '?v=300','index.html?v=3304','js/config.js?v=3304','assets/gran-pitufo.png?v=3304','players/player.jpg']){
    let intercepted=false;handlers.fetch({request:{url:scope+entry,method:'GET'},respondWith:()=>{intercepted=true;}});eq(intercepted,true,entry);
  }
});
test('T67 manifest conserva la ruta de inicio de cada entorno',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
  const config=fs.readFileSync(path.join(root,'js','config.js'),'utf8');
  eq(manifest.start_url,config.includes('const APP_ENV = "PROD"')?'./?v=300':'./index.html?v=330');eq(manifest.scope,'./');
});
test('T68 Rules enlaza el PDF con nombre permanente, relativo al entorno',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const rules=html.split('id="tab-rules"')[1].split('</section>')[0];
  ok(rules.includes('href="docs/reglamento-mus.pdf" target="_blank" rel="noopener noreferrer"'));
  ok(rules.includes('Consultar reglamento vigente (PDF)'));
  const pdf=fs.readFileSync(path.join(root,'docs','reglamento-mus.pdf'));
  eq(pdf.subarray(0,5).toString('ascii'),'%PDF-');
});
test('T69 Reglamento permanece fuera del precache y se solicita normalmente en cada entorno',async()=>{
  for(const scope of ['https://example.github.io/project/','https://example.github.io/project/PREPROD/']){
    const handlers={};let added=[];
    const c=vm.createContext({URL,Promise,self:{registration:{scope},skipWaiting(){},addEventListener:(name,fn)=>handlers[name]=fn},
      caches:{open:async()=>({addAll:async paths=>{added=Array.from(paths);}})}});
    vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),c);
    let done;handlers.install({waitUntil:value=>done=value});await done;
    ok(!added.some(p=>p.includes('reglamento-mus.pdf')));
    let intercepted=false;handlers.fetch({request:{url:scope+'docs/reglamento-mus.pdf',method:'GET',mode:'navigate'},respondWith:()=>intercepted=true});
    eq(intercepted,false);
  }
});
test('T70 formato de calendario ISO sin hora ni cambios de zona',()=>{
  eq(run('formatMatchDate("2027-01-22T08:00:00.000Z")'),'22/01/2027');
  eq(run('formatMatchDate("2027-01-22")'),'22/01/2027');
  eq(run('formatMatchDate("2027-01-22T23:59:59.000Z")'),'22/01/2027');
  eq(run('formatMatchDate("2027-01-22 08:00:00")'),'22/01/2027');
  eq(run('formatMatchDate("22/01/2027")'),'22/01/2027');
  eq(run('formatMatchDate(null)'),'');eq(run('formatMatchDate("Pendiente")'),'Pendiente');
});
test('T71 tarjetas y tabla muestran la fecha legible sin mutar el modelo',()=>{
  const p=dualPayload();p.matches=[baseMatch({seasonId:5,fecha:'2027-01-22T08:00:00.000Z'})];apply(p);
  const el=mockDom(['roundFilter','roundSummaryCards','roundDashboard','matchesBody']);
  run('renderRoundDashboard();renderMatches()');
  ok(el.roundDashboard.innerHTML.includes('J1-M1 · 22/01/2027'));
  ok(el.matchesBody.innerHTML.includes('>22/01/2027</td>'));
  eq(run('state.matches[0].fecha'),'2027-01-22T08:00:00.000Z');
});
(async()=>{
  let pass=0,fail=0;
  for(const t of tests){
    try{reset();await t.fn();pass++;console.log('PASS '+t.name);}
    catch(e){fail++;console.error('FAIL '+t.name+': '+e.stack);}
  }
  console.log(`\nRESULT: ${pass} PASS / ${fail} FAIL / ${tests.length} TOTAL`);
  process.exitCode=fail?1:0;
})();
