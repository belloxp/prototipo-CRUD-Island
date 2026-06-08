"use strict";
/* ===========================================================================
   CRUD ISLAND — Mundo (configuração das 4 ilhas CRUD)
   (parte da arquitetura modular: index.html -> style.css + models/*.js + index.js)
   =========================================================================== */

/* ======================================================================
   DADOS DAS ILHAS (CRUD)  — visuais e parâmetros distintos
   ====================================================================== */
function makeIslands(game){
  const mk = (cfg) => {
    const isl = Object.assign({
      enemiesPerWave: w => Math.min(3 + w, 8),
      objective: 'none',
      makeArrival(){ return new CutsceneScene(game, { bg:cfg.cutBg, lines:cfg.arriveLines, next:()=> new IslandScene(game, isl) }); },
      makeCleared(){ return new CutsceneScene(game, { bg:cfg.cutBg, lines:cfg.clearedLines, next:()=> isl.next() }); },
    }, cfg);
    return isl;
  };
  const islands = {};

  islands.create = mk({
    key:'create', letter:'C', title:'Ilha Create', clue:'INSERT', objective:'plates',
    skyTop:'#0a2818', skyBot:'#1f6e3e', seaDeep:'#0c3d3a', seaTop:'#1f8a6e', silhouette:'#08361f',
    enemyColor:'#52b788', shooterColor:'#95d5b2', enemyHp:3, enemySpeed:1.25, allowShooters:false, waves:2,
    sailLines:[
      {name:'ADA',color:'#f4c95d',text:'Alan, o Capitão Byte foi capturado por Lorde NULL! Ele apagou metade do mar de dados.'},
      {name:'ALAN',color:'#7af2d0',text:'Então vamos restaurar tudo, registro por registro. Bora remar juntos pra chegar na ilha!'},
      {name:'NARRADOR',color:'#cfe8ff',text:'TRAVESSIA: encham a barra remando — P1 aperta ESPAÇO 5x e P2 aperta ENTER 5x.'}
    ],
    arriveLines:[
      {name:'ADA',color:'#f4c95d',text:'A Ilha CREATE... aqui nasce todo dado novo. E os bugs adoram nascer junto.'},
      {name:'ALAN',color:'#7af2d0',text:'Limpem as ondas de inimigos. Depois a jaula tem DUAS placas — uma pra cada um, ao mesmo tempo!'}
    ],
    clearedLines:[
      {name:'PRISIONEIRO',color:'#7aa6c2',text:'Obrigado! Anotem a pista: o feitiço de criação é "INSERT". Adiante, há uma frota inimiga no caminho!'}
    ],
    cutBg:(c,W,H,t)=>{ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0a2818'); g.addColorStop(1,'#1f6e3e'); c.fillStyle=g; c.fillRect(0,0,W,H); },
    drawTerrain(c,W,H,t){
      const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#123d22'); g.addColorStop(1,'#1f6e3e'); c.fillStyle=g; c.fillRect(0,0,W,H);
      c.fillStyle='#3a8a55'; c.fillRect(0,H-60,W,60);
      for (let i=0;i<6;i++){ const px=80+i*150; drawPalm(c, px, H-60, t, i); }
      for (let i=0;i<30;i++){ c.fillStyle=['#95d5b2','#d8f3dc','#52b788'][i%3]; c.fillRect((i*97%W),120+(i*53%(H-260)),4,4); }
    },
    silhouetteExtra:(c)=>{ c.fillStyle='#0a3a22'; for(let i=-2;i<=2;i++) drawPalmSmall(c, i*40, 36); },
    makeNav:()=> new CalmSailScene(game, islands.create),
    next:()=> islands.read.makeNav()
  });

  islands.read = mk({
    key:'read', letter:'R', title:'Ilha Read', clue:'SELECT', objective:'fragments',
    skyTop:'#3a2a10', skyBot:'#caa15a', seaDeep:'#2a4a5a', seaTop:'#4f86a0', silhouette:'#6b531f',
    enemyColor:'#e9c46a', shooterColor:'#f4a261', enemyHp:4, enemySpeed:1.35, allowShooters:true, waves:2,
    foeHp:120, foeName:'NAU CORSÁRIA',
    sailLines:[
      {name:'ALAN',color:'#7af2d0',text:'Pista "INSERT" na rota! Mas tem uma NAU CORSÁRIA cruzando o nosso caminho. Vai ter briga!'},
      {name:'ADA',color:'#f4c95d',text:'BATALHA NAVAL! P1, leme nas mãos: sobe e desce o navio (W/S) pra desviar das balas deles!'},
      {name:'ALAN',color:'#7af2d0',text:'Eu assumo o canhão: miro com ▲/▼ e disparo no ENTER. Afundem aquela nau!'}
    ],
    arriveLines:[
      {name:'ADA',color:'#f4c95d',text:'Deserto de dados... aqui os bugs aprenderam a ATIRAR. Cuidado com os de antena!'},
      {name:'ALAN',color:'#7af2d0',text:'Depois das ondas, espalhem-se: há 3 FRAGMENTOS de dados pra coletar (passe por cima deles).'}
    ],
    clearedLines:[
      {name:'PRISIONEIRO',color:'#7aa6c2',text:'A pista de leitura é "SELECT". A próxima travessia é gelada e traiçoeira... cuidado com a tempestade.'}
    ],
    cutBg:(c,W,H,t)=>{ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#3a2a10'); g.addColorStop(1,'#caa15a'); c.fillStyle=g; c.fillRect(0,0,W,H); },
    drawTerrain(c,W,H,t){
      const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#caa15a'); g.addColorStop(1,'#e6c992'); c.fillStyle=g; c.fillRect(0,0,W,H);
      c.fillStyle='#d9b873'; c.beginPath(); c.moveTo(0,H-40); for(let x=0;x<=W;x+=40)c.lineTo(x,H-40-Math.sin(x*0.01)*18); c.lineTo(W,H); c.lineTo(0,H); c.fill();
      for (let i=0;i<5;i++){ const px=120+i*180; c.fillStyle='#a8763e';
        c.beginPath(); c.moveTo(px-30,H-60); c.lineTo(px,H-130); c.lineTo(px+30,H-60); c.closePath(); c.fill();
        c.fillStyle='rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(px,H-130); c.lineTo(px+30,H-60); c.lineTo(px,H-60); c.closePath(); c.fill(); }
    },
    silhouetteExtra:(c)=>{ c.fillStyle='#5a4418'; c.beginPath(); c.moveTo(-30,40); c.lineTo(0,-10); c.lineTo(30,40); c.closePath(); c.fill(); },
    makeNav:()=> new SeaBattleScene(game, islands.read),
    next:()=> islands.update.makeNav()
  });

  islands.update = mk({
    key:'update', letter:'U', title:'Ilha Update', clue:'UPDATE', objective:'totem',
    skyTop:'#0b1b33', skyBot:'#6fa8c7', seaDeep:'#1c2f55', seaTop:'#3f6fa0', silhouette:'#bcd3e6',
    enemyColor:'#90e0ef', shooterColor:'#48cae4', enemyHp:5, enemySpeed:1.5, allowShooters:true, waves:2,
    enemiesPerWave: w => Math.min(4 + w, 9), stormTime:30,
    sailLines:[
      {name:'ALAN',color:'#7af2d0',text:'"SELECT" gravado! Mas o céu fechou: TEMPESTADE DE GELO à frente. Segurem firme!'},
      {name:'ADA',color:'#f4c95d',text:'P1, no leme: W/S pra desviar dos icebergs! Bater neles racha o casco e abre rombos.'},
      {name:'ALAN',color:'#7af2d0',text:'Eu fico na BOMBA: martelo ENTER pra tirar água. Se abrir ROMBO, aperto ▲ pra tapar. Sobrevivam!'}
    ],
    arriveLines:[
      {name:'ADA',color:'#f4c95d',text:'Neve e gelo. Os bugs aqui são rápidos e resistentes — atualizados pelo NULL.'},
      {name:'ALAN',color:'#7af2d0',text:'Pra abrir a jaula, temos que CARREGAR os dois totens — fiquem perto deles, juntos carrega mais rápido!'}
    ],
    clearedLines:[
      {name:'PRISIONEIRO',color:'#7aa6c2',text:'A pista é "UPDATE". Com CREATE, READ e UPDATE vocês alcançam a Ilha DELETE. Mas a nau-fantasma do NULL guarda a entrada!'}
    ],
    cutBg:(c,W,H,t)=>{ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0b1b33'); g.addColorStop(1,'#6fa8c7'); c.fillStyle=g; c.fillRect(0,0,W,H); },
    drawTerrain(c,W,H,t){
      const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#9ec6da'); g.addColorStop(1,'#e8f4fb'); c.fillStyle=g; c.fillRect(0,0,W,H);
      c.fillStyle='#cfe8f5'; c.fillRect(0,H-60,W,60);
      for (let i=0;i<4;i++){ const px=120+i*230; c.fillStyle='#bcd9ea';
        c.beginPath(); c.moveTo(px-70,H-60); c.lineTo(px,H-170); c.lineTo(px+70,H-60); c.closePath(); c.fill();
        c.fillStyle='#fff'; c.beginPath(); c.moveTo(px-20,H-118); c.lineTo(px,H-170); c.lineTo(px+20,H-118); c.closePath(); c.fill(); }
      for (let i=0;i<40;i++){ const sx=(i*83 + t*30)%W, sy=(i*61 + t*70)%(H-60); c.fillStyle='rgba(255,255,255,.7)'; c.fillRect(sx,sy,2,2); }
    },
    silhouetteExtra:(c)=>{ c.fillStyle='#fff'; c.beginPath(); c.moveTo(-20,-10); c.lineTo(0,-46); c.lineTo(20,-10); c.closePath(); c.fill(); },
    makeNav:()=> new StormScene(game, islands.update),
    next:()=> islands.del.makeNav()
  });

  islands.del = mk({
    key:'delete', letter:'D', title:'Ilha Delete', clue:'DELETE', objective:'none',
    skyTop:'#1a0510', skyBot:'#5a1020', seaDeep:'#2a0610', seaTop:'#6a1424', silhouette:'#2a0810',
    enemyColor:'#e2614b', shooterColor:'#ff8a5b', enemyHp:5, enemySpeed:1.4, allowShooters:true, waves:1,
    foeHp:170, foeName:'NAU-FANTASMA',
    sailLines:[
      {name:'ADA',color:'#f4c95d',text:'"UPDATE" marcado. À frente: a Ilha DELETE — e a NAU-FANTASMA de Lorde NULL bloqueia a entrada!'},
      {name:'ALAN',color:'#7af2d0',text:'Última batalha no mar. Mesmo esquema: P1 desvia (W/S), P2 mira e atira (▲/▼ + ENTER). Sem piedade!'}
    ],
    bossLines:[
      {name:'LORDE NULL',color:'#e2614b',text:'Tolos piratas... Eu DELETO tudo o que existe. Seu Capitão já é apenas um registro perdido!'},
      {name:'ADA',color:'#f4c95d',text:'Nada se perde de verdade enquanto houver quem lute para restaurar. Alan, FOGO!'},
      {name:'NARRADOR',color:'#cfe8ff',text:'CHEFE FINAL! Desviem dos padrões de tiro e revezem o ataque. Quando ele ficar VERMELHO, fica esperto!'}
    ],
    cutBg:(c,W,H,t)=>{ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#1a0510'); g.addColorStop(1,'#5a1020'); c.fillStyle=g; c.fillRect(0,0,W,H); },
    drawTerrain(c,W,H,t){
      const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#2a0810'); g.addColorStop(1,'#5a1424'); c.fillStyle=g; c.fillRect(0,0,W,H);
      c.fillStyle='#1a0508'; c.fillRect(0,H-60,W,60);
      c.strokeStyle='#ff5a2a'; c.lineWidth=3;
      for (let i=0;i<6;i++){ const bx=(i*180+40); c.beginPath(); c.moveTo(bx,H);
        let yy=H, xx=bx; for(let s=0;s<6;s++){ xx+=rand(-25,25); yy-=24; c.lineTo(xx,yy);} c.stroke(); }
      for (let i=0;i<24;i++){ const ex=(i*101 - t*40)%W, ey=H-60-((i*57 + t*60)%(H-120)); c.fillStyle='rgba(255,120,60,.6)'; c.fillRect((ex+W)%W,ey,3,3); }
    },
    makeNav:()=> new SeaBattleScene(game, islands.del),
    makeArrival(){ return new CutsceneScene(game, { bg:islands.del.cutBg, lines:islands.del.bossLines, next:()=> new BossScene(game, islands.del) }); },
    makeVictory(){ return new CutsceneScene(game, {
      bg:(c,W,H,t)=>{ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0a1a33'); g.addColorStop(1,'#1b6f8c'); c.fillStyle=g; c.fillRect(0,0,W,H); },
      lines:[
        {name:'CAPITÃO BYTE',color:'#f4c95d',text:'Ahh... ar livre de novo! Vocês restauraram cada registro. Eu sabia que viriam.'},
        {name:'ADA',color:'#f4c95d',text:'Create, Read, Update, Delete — o ciclo completo. O mar de dados está salvo, Capitão.'},
        {name:'ALAN',color:'#7af2d0',text:'Então... rumo à próxima aventura? Iça as velas!'}
      ],
      next:()=> new VictoryScene(game)
    }); },
    next:()=> null
  });

  return islands;
}

function drawPalm(c, x, y, t, seed){
  c.save(); c.translate(x,y);
  c.strokeStyle='#6b4423'; c.lineWidth=6; c.lineCap='round';
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(8,-30,4,-58); c.stroke();
  const sway = Math.sin(t*1.5+seed)*4;
  c.fillStyle='#2d6a4f';
  for (let a=0;a<5;a++){ c.save(); c.translate(4,-58); c.rotate((a/5)*Math.PI - Math.PI/2 + sway*0.03);
    c.beginPath(); c.ellipse(18,0,20,6,0,0,TAU); c.fill(); c.restore(); }
  c.restore();
}
function drawPalmSmall(c, x, y){ c.save(); c.translate(x,y); c.fillStyle='#0a3a22';
  for(let a=0;a<4;a++){ c.save(); c.rotate(a*0.6-0.9); c.beginPath(); c.ellipse(8,-8,10,3,0,0,TAU); c.fill(); c.restore(); } c.restore(); }