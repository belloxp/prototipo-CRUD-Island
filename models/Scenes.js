"use strict";
/* ===========================================================================
   CRUD ISLAND — Cenas (Menu, Cutscene, Navegação, Ilha, Boss, Vitória) + render
   (parte da arquitetura modular: index.html -> style.css + models/*.js + index.js)
   =========================================================================== */

/* ======================================================================
   CENAS
   ====================================================================== */
class Scene {
  constructor(game){ this.game = game; this.t = 0; }
  enter(){} exit(){}
  update(dt){} draw(c){}
}

/* ---------- Menu ---------- */
class MenuScene extends Scene {
  enter(){ this.t = 0; this.stars = Array.from({length:60}, () => ({x:rand(0,this.game.W), y:rand(0,this.game.H), s:rand(0.5,2), tw:rand(0,TAU)})); }
  update(dt){
    this.t += dt;
    if (this.game.input.anyJust(['Space','Enter'])){ this.game.audio.ensure(); this.game.audio.ok(); this.game.startCampaign(); }
  }
  draw(c){
    const {W,H} = this.game;
    // céu
    const g = c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#0a1a33'); g.addColorStop(0.6,'#123b56'); g.addColorStop(1,'#1b6f8c');
    c.fillStyle = g; c.fillRect(0,0,W,H);
    // estrelas
    for (const s of this.stars){ c.globalAlpha = 0.5 + 0.5*Math.sin(this.t*2 + s.tw); c.fillStyle='#cfe8ff';
      c.fillRect(s.x, s.y, s.s, s.s); } c.globalAlpha = 1;
    // lua
    c.fillStyle='#f4e7c0'; c.beginPath(); c.arc(W-130,110,46,0,TAU); c.fill();
    c.fillStyle='#123b56'; c.beginPath(); c.arc(W-112,98,40,0,TAU); c.fill();
    // mar
    drawSea(c, W, H, this.t, '#0e4a63', '#1b6f8c');
    // navio decorativo
    drawShip(c, W/2 + Math.sin(this.t*0.6)*30, H-150 + Math.sin(this.t*1.2)*6, this.t, 1.0);
    // título
    c.textAlign='center';
    c.save();
    c.fillStyle = '#f4c95d'; c.font = '120px "Pirata One"';
    c.shadowColor='rgba(0,0,0,.6)'; c.shadowBlur=20; c.shadowOffsetY=6;
    c.fillText('CRUD ISLAND', W/2, 180);
    c.restore();
    c.fillStyle='#cfe8ff'; c.font='18px "JetBrains Mono"';
    c.fillText('uma aventura pirata cooperativa no mar de dados', W/2, 214);
    // prompt
    if (Math.sin(this.t*3) > -0.3){
      c.fillStyle='#f4c95d'; c.font='700 22px "JetBrains Mono"';
      c.fillText('▶  PRESSIONE ESPAÇO PARA ZARPAR', W/2, H-70);
    }
    c.fillStyle='#9ec6da'; c.font='13px "JetBrains Mono"';
    c.fillText('P1: WASD + ESPAÇO   ·   P2: SETAS + ENTER', W/2, H-38);
    c.textAlign='left';
  }
}

/* ---------- Cutscene ---------- */
class CutsceneScene extends Scene {
  constructor(game, cfg){ super(game); this.cfg = cfg; } // {bg, lines, next}
  enter(){ this.t=0; this.fade=1; this.game.dialogue.start(this.cfg.lines, () => this.finish()); }
  finish(){ this.game.go(this.cfg.next()); }
  update(dt){ this.t += dt; this.fade = Math.max(0, this.fade - dt*1.6); this.game.dialogue.update(dt, this.game.input); }
  draw(c){
    const {W,H} = this.game;
    if (this.cfg.bg) this.cfg.bg(c, W, H, this.t);
    else { c.fillStyle='#06101e'; c.fillRect(0,0,W,H); }
    // letterbox
    c.fillStyle='#04080f'; c.fillRect(0,0,W,40); c.fillRect(0,H-40,W,40);
    this.game.dialogue.draw(c);
    if (this.fade>0){ c.fillStyle='rgba(0,0,0,'+this.fade+')'; c.fillRect(0,0,W,H); }
  }
}

/* ---------- Base de cenas no mar ---------- */
class SeaScene extends Scene {
  constructor(game, island){ super(game); this.island = island; }
  shake(m){ this.shakeMag = Math.max(this.shakeMag||0, m); this.shakeT = 0.3; }
  baseEnter(){ this.t=0; this.fade=1; this.shipBob=0; this.done=false; this.fail=false; this.shakeMag=0; this.shakeT=0; }
  baseUpdate(dt){
    this.t += dt; this.fade = Math.max(0, this.fade - dt*1.5); this.shipBob += dt*2;
    if (this.shakeT>0){ this.shakeT-=dt; if(this.shakeT<=0) this.shakeMag=0; }
  }
  sky(c){ const {W,H}=this.game; const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,this.island.skyTop); g.addColorStop(1,this.island.skyBot); c.fillStyle=g; c.fillRect(0,0,W,H); }
  retry(lines){ this.game.go(new CutsceneScene(this.game,{ bg:this.island.cutBg,
    lines:[{name:'NARRADOR',color:'#e2614b',text:lines}], next:()=> this.island.makeNav() })); }
}

/* ---------- 1) Travessia tranquila (Create): encher a barra (ESPAÇO 5x + ENTER 5x) ---------- */
class CalmSailScene extends SeaScene {
  enter(){
    this.baseEnter();
    this.MAX = 5; this.p1 = 0; this.p2 = 0; this.progresso = 0;
    this.game.dialogue.start(this.island.sailLines, null);
  }
  update(dt){
    this.baseUpdate(dt);
    if (this.game.dialogue.active){ this.game.dialogue.update(dt, this.game.input); return; }
    if (this.done){ if (this.t > this.doneAt + 1.2) this.game.go(this.island.makeArrival()); return; }
    const i = this.game.input;

    // P1 aperta ESPAÇO, P2 aperta ENTER (cada um 5x)
    if (i.just('Space') && this.p1 < this.MAX){ this.p1++; this.game.audio.ok(); this.game.fx.burst(150, this.game.H-200, '#f4c95d', 8, 3); }
    if (i.just('Enter') && this.p2 < this.MAX){ this.p2++; this.game.audio.ok(); this.game.fx.burst(this.game.W-150, this.game.H-200, '#7af2d0', 8, 3); }

    // barra acompanha (suave)
    const alvo = (this.p1 + this.p2) / (this.MAX * 2);
    this.progresso += (alvo - this.progresso) * 0.18; if (this.progresso > 0.999) this.progresso = 1;

    // cheia só com OS DOIS em 5
    if (this.p1 >= this.MAX && this.p2 >= this.MAX && !this.done){ this.done = true; this.doneAt = this.t; this.game.audio.ok(); this.shake(6); }
  }
  draw(c){
    const {W,H} = this.game; this.sky(c);
    c.fillStyle='rgba(255,240,200,.85)'; c.beginPath(); c.arc(W-150,120,40,0,TAU); c.fill();
    drawIslandSilhouette(c, W/2, 230, lerp(0.2, 1, this.progresso), this.island);
    drawSea(c, W, H, this.t, this.island.seaDeep, this.island.seaTop);
    drawShip(c, W/2, H-110 + Math.sin(this.shipBob)*6, this.t, 1.3, this.progresso);
    if (this.game.dialogue.active){ letterbox(c,W,H); this.game.dialogue.draw(c); if (this.fade>0) fadeOut(c,W,H,this.fade); return; }

    progressBar(c, W, 100*(1-this.progresso), 'RUMO À '+this.island.title.toUpperCase());

    // P1 · TIMÃO — só indicador, a agulha segue o progresso (sem A/D)
    drawStation(c, 150, H-210, 'P1 · TIMÃO', '#f4c95d', () => {
      c.strokeStyle='rgba(255,255,255,.2)'; c.lineWidth=10; c.beginPath(); c.arc(0,0,52,Math.PI,TAU); c.stroke();
      c.strokeStyle='#7af2d0'; c.lineWidth=10; c.beginPath(); c.arc(0,0,52,Math.PI,Math.PI+Math.PI*this.progresso); c.stroke();
      const ha = Math.PI + Math.PI*this.progresso;
      c.strokeStyle='#fff'; c.lineWidth=4; c.lineCap='round'; c.beginPath(); c.moveTo(0,0); c.lineTo(Math.cos(ha)*46, Math.sin(ha)*46); c.stroke();
      c.fillStyle='#fff'; c.beginPath(); c.arc(0,0,5,0,TAU); c.fill();
    });
    // P2 · VELAS — enche junto com o progresso
    drawStation(c, W-150, H-210, 'P2 · VELAS', '#7af2d0', () => {
      c.fillStyle='rgba(255,255,255,.15)'; roundRect(c,-14,-50,28,80,6); c.fill();
      const h = 76*this.progresso; c.fillStyle='#7af2d0'; roundRect(c,-12,28-h,24,h,5); c.fill();
    });

    // CENTRO — barra de progresso + contadores (P1 ESPAÇO 5x / P2 ENTER 5x)
    const bx = W/2-160, by = H-188, bw = 320;
    c.fillStyle='#cfe8ff'; c.font='12px "JetBrains Mono"'; c.textAlign='center';
    c.fillText('REMEM JUNTOS:  P1 ESPAÇO 5x  +  P2 ENTER 5x', W/2, by-10);
    c.fillStyle='rgba(6,12,22,.8)'; roundRect(c, bx, by, bw, 28, 8); c.fill();
    c.fillStyle = this.progresso>=1 ? '#ffd166' : '#7af2d0'; roundRect(c, bx+3, by+3, (bw-6)*this.progresso, 22, 6); c.fill();
    c.fillStyle='#06120c'; c.font='700 13px "JetBrains Mono"'; c.fillText(Math.round(this.progresso*100)+'%', W/2, by+18);
    this._caixas(c, bx, by+40, this.p1, '#f4c95d', 'P1');
    this._caixas(c, W/2+24, by+40, this.p2, '#7af2d0', 'P2');
    c.textAlign='left';

    if (this.done){ c.fillStyle='rgba(6,12,22,.6)'; c.fillRect(0,0,W,H); c.fillStyle='#f4c95d'; c.font='64px "Pirata One"'; c.textAlign='center'; c.fillText('Terra à vista!',W/2,H/2); c.textAlign='left'; }
    if (this.fade>0) fadeOut(c,W,H,this.fade);
  }
  _caixas(c, x, y, val, cor, rotulo){
    c.textAlign='left'; c.fillStyle=cor; c.font='700 10px "JetBrains Mono"'; c.fillText(rotulo, x, y-5);
    const lado=18, gap=6;
    for (let k=0;k<this.MAX;k++){ c.fillStyle = k<val?cor:'rgba(255,255,255,.14)'; roundRect(c, x+k*(lado+gap), y, lado, lado, 4); c.fill(); }
    c.textAlign='center';
  }
}

/* ---------- 2) Batalha naval (Read / Delete): briga de navio (com sprites) ---------- */

// imagens da batalha (carregadas 1x; se faltar, cai no desenho procedural)
function carregarImagem(src){
  const img = new Image();
  img.pronta = false;
  img.onload = () => img.pronta = true;
  img.onerror = () => img.erro = true;
  img.src = src;
  return img;
}
const IMG_BATALHA = {
  mar:          carregarImagem('./assets/mar.png'),
  barco:        carregarImagem('./assets/barco.png'),
  barcoAtira:   carregarImagem('./assets/barco_atira.png'),
  inimigo:      carregarImagem('./assets/inimigo.png'),
  inimigoAtira: carregarImagem('./assets/inimigo_atira.png'),
};
// desenha um navio mantendo a proporção da imagem, ancorando o casco na linha d'água
function drawNavio(c, img, x, yBase, alturaAlvo, fallbackCol, yo){
  yo = yo || 0;
  if (img && img.pronta && !img.erro){
    const h = alturaAlvo, w = img.width / img.height * h;
    c.drawImage(img, x - w/2, yBase - h + yo, w, h);
  } else {
    const w = alturaAlvo * 1.3;
    c.fillStyle = fallbackCol;
    roundRect(c, x - w/2, yBase - alturaAlvo + yo, w, alturaAlvo, 8); c.fill();
  }
}

class SeaBattleScene extends SeaScene {
  enter(){
    this.baseEnter();
    const {W,H} = this.game;
    this.aguaY = H * 0.66;                 // linha d'água (onde os cascos encostam)
    this.playerX = 250; this.foeX = W - 250;
    this.hull = 100;
    this.foeHp = this.island.foeHp || 120; this.foeMax = this.foeHp;
    this.foeName = this.island.foeName || 'NAU INIMIGA';
    this.MAX = 5; this.p1 = 0; this.p2 = 0; this.prog = 0;   // carregar canhão
    this.balas = [];
    this.atiraT = 0; this.foeAtiraT = 0;                     // sprites de tiro
    this.foeCool = 3; this.phase = 1; this.flash = 0; this.winT = 0;
    this.bobP = 0; this.bobF = Math.PI;
    this.game.dialogue.start(this.island.sailLines, null);
  }
  fire(){
    this.atiraT = 0.35; this.shake(4); this.game.audio.shot();
    this.balas.push({ x:this.playerX+70, y:this.aguaY-58, vx:9, r:8, dano:20, amiga:true });
    this.p1 = 0; this.p2 = 0;
  }
  foeFire(){
    this.foeAtiraT = 0.35;
    this.balas.push({ x:this.foeX-70, y:this.aguaY-58, vx:-7.5, r:8, dano:this.phase===2?16:13, amiga:false });
    this.game.audio.blip(160, 0.18, 'sawtooth', 0.04);
  }
  update(dt){
    this.baseUpdate(dt);
    this.flash = Math.max(0, this.flash - dt);
    this.atiraT = Math.max(0, this.atiraT - dt); this.foeAtiraT = Math.max(0, this.foeAtiraT - dt);
    this.bobP += dt*2; this.bobF += dt*2;
    if (this.game.dialogue.active){ this.game.dialogue.update(dt, this.game.input); return; }
    if (this.done){ if (this.t > this.winT + 2) this.game.go(this.island.makeArrival()); return; }
    const i = this.game.input, {W,H} = this.game;

    // CARREGAR canhão: P1 ESPAÇO + P2 ENTER (5x cada)
    if (i.just('Space')) this.p1 = Math.min(this.MAX, this.p1 + 1);
    if (i.just('Enter')) this.p2 = Math.min(this.MAX, this.p2 + 1);
    const alvo = (this.p1 + this.p2) / (this.MAX * 2);
    this.prog += (alvo - this.prog) * 0.2; if (this.prog > 0.999) this.prog = 1;
    if (this.p1 >= this.MAX && this.p2 >= this.MAX) this.fire();   // cheio -> dispara

    // inimigo atira sozinho
    this.foeCool -= dt;
    if (this.foeCool <= 0){ this.foeCool = this.phase === 2 ? 2 : 3; this.foeFire(); }

    // balas
    const step = dt * 60;
    for (const b of this.balas){
      b.x += b.vx * step;
      this.game.fx.trail(b.x, b.y, b.amiga ? '#f4c95d' : '#ff8a5b');
      if (b.amiga && b.x >= this.foeX - 60){
        b.dead = true; this.foeHp -= b.dano; this.flash = .1; this.shake(6);
        this.game.fx.burst(b.x, b.y, '#ffb347', 16, 5); this.game.audio.hit();
        if (this.foeHp <= this.foeMax * 0.5 && this.phase === 1){ this.phase = 2; this.shake(16); }
      } else if (!b.amiga && b.x <= this.playerX + 60){
        b.dead = true; this.hull -= b.dano; this.shake(10);
        this.game.fx.burst(b.x, b.y, '#e2614b', 16, 5); this.game.audio.boom();
      } else if (b.x < -40 || b.x > W + 40){ b.dead = true; }
    }
    this.balas = this.balas.filter(b => !b.dead);
    this.game.fx.update(dt);

    if (this.foeHp <= 0 && !this.done){
      this.done = true; this.winT = this.t; this.shake(24); this.game.audio.boom();
      for (let k=0;k<26;k++) this.game.fx.burst(this.foeX+rand(-50,50), this.aguaY-60+rand(-40,20), ['#f4c95d','#ffb347','#fff'][randInt(0,2)], 6, 6);
    }
    if (this.hull <= 0 && !this.done){ this.retry('Nosso casco foi destroçado! Ao mar... mas piratas voltam. De novo!'); }
  }
  draw(c){
    const {W,H} = this.game;
    c.save(); if (this.shakeMag > 0) c.translate(rand(-1,1)*this.shakeMag, rand(-1,1)*this.shakeMag);

    // MAR (imagem rolando; fallback procedural)
    if (IMG_BATALHA.mar.pronta && !IMG_BATALHA.mar.erro){
      const off = (this.t * 30) % W;
      c.drawImage(IMG_BATALHA.mar, -off, 0, W, H);
      c.drawImage(IMG_BATALHA.mar, W - off, 0, W, H);
    } else { this.sky(c); drawSea(c, W, H, this.t, this.island.seaDeep, this.island.seaTop); }

    // INIMIGO (vermelho, direita) e PLAYER (preto, esquerda)
    const yoF = Math.sin(this.bobF)*4, yoP = Math.sin(this.bobP)*4;
    if (this.flash > 0) c.globalAlpha = 0.7;
    drawNavio(c, this.foeAtiraT > 0 ? IMG_BATALHA.inimigoAtira : IMG_BATALHA.inimigo, this.foeX, this.aguaY, 160, '#7a1322', yoF);
    c.globalAlpha = 1;
    drawNavio(c, this.atiraT > 0 ? IMG_BATALHA.barcoAtira : IMG_BATALHA.barco, this.playerX, this.aguaY, 150, '#333', yoP);

    // balas
    for (const b of this.balas) drawBall(c, b, b.amiga ? '#f4c95d' : '#ff8a5b');
    this.game.fx.draw(c);
    c.restore();

    if (this.game.dialogue.active){ letterbox(c,W,H); this.game.dialogue.draw(c); if (this.fade>0) fadeOut(c,W,H,this.fade); return; }

    // HP
    c.fillStyle='rgba(6,12,22,.8)'; roundRect(c,16,16,300,22,6); c.fill();
    c.fillStyle='#7af2d0'; roundRect(c,19,19,294*clamp(this.hull/100,0,1),16,4); c.fill();
    c.fillStyle='#06101e'; c.font='700 11px "JetBrains Mono"'; c.textAlign='left'; c.fillText('NOSSO CASCO',26,31);
    c.fillStyle='rgba(6,12,22,.8)'; roundRect(c,W-316,16,300,22,6); c.fill();
    c.fillStyle=this.phase===2?'#e2614b':'#c77dff'; roundRect(c,W-313,19,294*clamp(this.foeHp/this.foeMax,0,1),16,4); c.fill();
    c.fillStyle='#fff'; c.font='700 11px "JetBrains Mono"'; c.textAlign='right'; c.fillText(this.foeName+(this.phase===2?' · FÚRIA':''),W-26,31);

    // CARREGAR canhão (barra + contadores)
    c.textAlign='center'; c.fillStyle='#eafff6'; c.font='14px "JetBrains Mono"';
    c.fillText('CARREGAR CANHÃO:  P1 ESPAÇO 5x  +  P2 ENTER 5x', W/2, H-96);
    c.fillStyle='rgba(6,12,22,.8)'; roundRect(c,W/2-190,H-84,380,28,8); c.fill();
    c.fillStyle=this.prog>=1?'#ffd166':'#7af2d0'; roundRect(c,W/2-186,H-80,372*this.prog,20,6); c.fill();
    c.fillStyle='#06120c'; c.font='700 13px "JetBrains Mono"'; c.fillText(Math.round(this.prog*100)+'%', W/2, H-65);
    this._caixas(c, W/2-186, H-44, this.p1, '#f4c95d', 'P1 · ESPAÇO');
    this._caixas(c, W/2+40,  H-44, this.p2, '#7af2d0', 'P2 · ENTER');
    c.textAlign='left';

    if (this.done){ c.fillStyle='rgba(6,12,22,.55)'; c.fillRect(0,0,W,H); c.fillStyle='#f4c95d'; c.font='58px "Pirata One"'; c.textAlign='center'; c.fillText(this.foeName+' afundou!',W/2,H/2); c.textAlign='left'; }
    if (this.fade>0) fadeOut(c,W,H,this.fade);
  }
  _caixas(c, x, y, val, cor, rotulo){
    c.textAlign='left'; c.fillStyle=cor; c.font='700 10px "JetBrains Mono"'; c.fillText(rotulo, x, y-6);
    const lado=16, gap=6;
    for (let k=0;k<this.MAX;k++){ c.fillStyle = k<val?cor:'rgba(255,255,255,.14)'; roundRect(c, x+k*(lado+gap), y, lado, lado, 4); c.fill(); }
    c.textAlign='center';
  }
}

/* ---------- 3) Tempestade (Update): desviar de gelo + bombear água ---------- */
class StormScene extends SeaScene {
  enter(){
    this.baseEnter();
    this.distance=100; this.shipY=this.game.H*0.55; this.hull=100; this.water=0;
    this.bergs=[]; this.spawnT=1.2; this.leaks=0; this.leakPrompt=false; this.lightning=0; this.stormTime=this.island.stormTime||30;
    this.game.dialogue.start(this.island.sailLines, null);
  }
  update(dt){
    this.baseUpdate(dt);
    if (this.game.dialogue.active){ this.game.dialogue.update(dt,this.game.input); return; }
    if (this.done){ if (this.t>this.doneAt+1.2) this.game.go(this.island.makeArrival()); return; }
    const i=this.game.input, {W,H}=this.game;
    if (Math.random()<0.012) this.lightning=0.18; this.lightning=Math.max(0,this.lightning-dt);

    // P1 leme desvia
    if (i.isDown('KeyW')) this.shipY-=3.2*dt*60;
    if (i.isDown('KeyS')) this.shipY+=3.2*dt*60;
    this.shipY=clamp(this.shipY,210,H-100);

    // icebergs
    this.spawnT-=dt;
    if (this.spawnT<=0){ this.spawnT=rand(0.8,1.5); this.bergs.push({x:W+40,y:rand(210,H-100),r:rand(26,42),hit:false}); }
    const step=dt*60;
    for (const b of this.bergs){ b.x-=2.6*step;
      if (!b.hit && Math.abs(b.x-150)<b.r+24 && Math.abs(b.y-this.shipY)<b.r+18){
        b.hit=true; this.hull-=14; this.water=clamp(this.water+12,0,100); this.leaks++; this.shake(12);
        this.game.fx.burst(150,this.shipY,'#cfe8f5',18,5); this.game.audio.boom(); }
    }
    this.bergs=this.bergs.filter(b=>b.x>-50);

    // água sobe; P2 bombeia (ENTER) e tapa rombo (▲)
    this.water=clamp(this.water + (4 + this.leaks*5)*dt, 0, 100);
    if (i.isDown('Enter')) this.water=clamp(this.water-22*dt,0,100);
    if (i.just('Enter')) this.water=clamp(this.water-3,0,100);
    this.leakPrompt = this.leaks>0;
    if (this.leaks>0 && i.just('ArrowUp')){ this.leaks--; this.game.audio.ok(); this.game.fx.burst(150,this.shipY,'#7af2d0',12,4); }
    if (this.water>=100){ this.hull-=14*dt; }

    // progresso (atravessar a tempestade)
    this.distance=clamp(this.distance - (100/this.stormTime)*dt,0,100);
    this.game.fx.update(dt);
    if (this.distance<=0 && !this.done){ this.done=true; this.doneAt=this.t; this.game.audio.ok(); }
    if (this.hull<=0 && !this.done){ this.retry('O navio afundou na tempestade! Reagrupar e tentar de novo!'); }
  }
  draw(c){
    const {W,H}=this.game; this.sky(c);
    if (this.lightning>0){ c.fillStyle='rgba(255,255,255,'+(this.lightning*2)+')'; c.fillRect(0,0,W,H); }
    drawSea(c,W,H,this.t,this.island.seaDeep,this.island.seaTop);
    c.save(); if (this.shakeMag>0) c.translate(rand(-1,1)*this.shakeMag,rand(-1,1)*this.shakeMag);
    // chuva
    c.strokeStyle='rgba(200,225,245,.35)'; c.lineWidth=1;
    for (let r=0;r<60;r++){ const rx=(r*97 + this.t*600)%W, ry=(r*53 + this.t*900)%H; c.beginPath(); c.moveTo(rx,ry); c.lineTo(rx-6,ry+14); c.stroke(); }
    // icebergs
    for (const b of this.bergs){ c.fillStyle='#dbeefa'; c.beginPath(); c.moveTo(b.x-b.r,b.y+b.r*0.6); c.lineTo(b.x,b.y-b.r); c.lineTo(b.x+b.r,b.y+b.r*0.6); c.closePath(); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.moveTo(b.x-b.r*0.3,b.y); c.lineTo(b.x,b.y-b.r); c.lineTo(b.x+b.r*0.3,b.y); c.closePath(); c.fill(); }
    drawWarship2(c,150,this.shipY,this.t,'#5a3a1e','#0b1b33');
    this.game.fx.draw(c);
    c.restore();

    if (this.game.dialogue.active){ letterbox(c,W,H); this.game.dialogue.draw(c); if(this.fade>0)fadeOut(c,W,H,this.fade); return; }
    progressBar(c,W,this.distance,'ATRAVESSANDO A TEMPESTADE');
    // casco
    c.fillStyle='rgba(6,12,22,.8)'; roundRect(c,16,52,260,20,6); c.fill();
    c.fillStyle='#7af2d0'; roundRect(c,19,55,254*clamp(this.hull/100,0,1),14,4); c.fill();
    c.fillStyle='#06101e'; c.font='700 10px "JetBrains Mono"'; c.fillText('CASCO',26,66);
    // P1 dica
    c.fillStyle='#cfe8ff'; c.font='12px "JetBrains Mono"'; c.fillText('P1 (W/S): desviar do gelo', 18, 92);
    // P2 estação: bomba d'água
    drawStation(c,W-130,H-200,'P2 · BOMBA','#7af2d0',()=>{
      c.fillStyle='rgba(255,255,255,.15)'; roundRect(c,-16,-50,32,90,6); c.fill();
      const h=86*(this.water/100); c.fillStyle=this.water>80?'#e2614b':'#4f86a0'; roundRect(c,-14,40-h,28,h,5); c.fill();
      c.fillStyle='#9ec6da'; c.font='10px "JetBrains Mono"'; c.textAlign='center'; c.fillText('ENTER bombeia',0,56); c.textAlign='left';
    });
    if (this.leakPrompt){ const a=0.5+0.5*Math.sin(this.t*8);
      c.save(); c.translate(W/2,H-150); c.globalAlpha=a;
      c.fillStyle='rgba(6,12,22,.85)'; roundRect(c,-130,-26,260,52,8); c.fill(); c.strokeStyle='#e2614b'; c.lineWidth=2; c.stroke();
      c.globalAlpha=1; c.fillStyle='#e2614b'; c.font='700 15px "JetBrains Mono"'; c.textAlign='center';
      c.fillText('ROMBO! P2: ▲ para tapar ('+this.leaks+')',0,4); c.textAlign='left'; c.restore(); }
    if (this.done){ c.fillStyle='rgba(6,12,22,.6)'; c.fillRect(0,0,W,H); c.fillStyle='#f4c95d'; c.font='60px "Pirata One"'; c.textAlign='center'; c.fillText('Passamos a tempestade!',W/2,H/2); c.textAlign='left'; }
    if (this.fade>0) fadeOut(c,W,H,this.fade);
  }
}

/* ---------- helpers compartilhados das cenas de mar ---------- */
function letterbox(c,W,H){ c.fillStyle='#04080f'; c.fillRect(0,0,W,40); c.fillRect(0,H-40,W,40); }
function fadeOut(c,W,H,f){ c.fillStyle='rgba(0,0,0,'+f+')'; c.fillRect(0,0,W,H); }
function progressBar(c,W,distance,label){
  c.fillStyle='rgba(6,12,22,.7)'; roundRect(c,W/2-180,16,360,26,8); c.fill();
  c.fillStyle='#7af2d0'; roundRect(c,W/2-176,20,352*((100-distance)/100),18,6); c.fill();
  c.fillStyle='#cfe8ff'; c.font='12px "JetBrains Mono"'; c.textAlign='center';
  c.fillText(label+'  ·  '+Math.round(100-distance)+'%',W/2,33); c.textAlign='left';
}
function drawStation(c,x,y,label,color,inner){
  c.save(); c.translate(x,y);
  c.fillStyle='rgba(6,12,22,.55)'; c.beginPath(); c.arc(0,6,70,0,TAU); c.fill();
  c.strokeStyle=color; c.lineWidth=2; c.beginPath(); c.arc(0,6,70,0,TAU); c.stroke();
  inner();
  c.fillStyle=color; c.font='700 12px "JetBrains Mono"'; c.textAlign='center'; c.fillText(label,0,-56);
  c.restore(); c.textAlign='left';
}
function drawBall(c,b,glow){ c.save(); c.shadowColor=glow; c.shadowBlur=10; c.fillStyle='#1a1a1a'; c.beginPath(); c.arc(b.x,b.y,b.r,0,TAU); c.fill();
  c.fillStyle=glow; c.beginPath(); c.arc(b.x-2,b.y-2,b.r*0.4,0,TAU); c.fill(); c.restore(); }
// navio de guerra (inimigo) — desenhado a partir da origem, olhando p/ esquerda quando espelhado
function drawWarship(c, t, hullCol, sailCol){
  c.rotate(Math.sin(t*0.8)*0.03);
  c.fillStyle=hullCol; c.beginPath(); c.moveTo(-70,0); c.lineTo(70,0); c.lineTo(52,40); c.lineTo(-52,40); c.closePath(); c.fill();
  c.fillStyle='rgba(0,0,0,.3)'; c.fillRect(-70,-6,140,8);
  c.fillStyle='#3a2812'; c.fillRect(-4,-96,8,96);
  c.fillStyle=sailCol; c.beginPath(); c.moveTo(2,-92); c.quadraticCurveTo(54,-64,46,-16); c.lineTo(2,-20); c.closePath(); c.fill();
  // canhões
  c.fillStyle='#111'; c.fillRect(-66,8,18,8); c.fillRect(48,8,18,8);
  c.fillStyle='#1a1a1a'; c.beginPath(); c.moveTo(2,-96); c.lineTo(30,-90); c.lineTo(2,-84); c.closePath(); c.fill();
}
// nosso navio (lateral) na posição (x,y)
function drawWarship2(c, x, y, t, hullCol, sailTint){
  c.save(); c.translate(x,y); c.rotate(Math.sin(t*0.9)*0.04);
  c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0,38,64,8,0,0,TAU); c.fill();
  c.fillStyle=hullCol; c.beginPath(); c.moveTo(-64,0); c.lineTo(64,0); c.lineTo(48,38); c.lineTo(-48,38); c.closePath(); c.fill();
  c.fillStyle='#3e2812'; c.fillRect(-64,-6,128,8);
  c.fillStyle='#6b4423'; c.fillRect(-3,-92,6,92);
  c.fillStyle='#f3e3c0'; c.beginPath(); c.moveTo(0,-88); c.quadraticCurveTo(48,-60,42,-16); c.lineTo(0,-20); c.closePath(); c.fill();
  c.fillStyle='#111'; c.fillRect(44,10,20,9); // canhão p/ direita
  c.fillStyle='#1a1a1a'; c.beginPath(); c.moveTo(0,-92); c.lineTo(26,-86); c.lineTo(0,-80); c.closePath(); c.fill();
  c.fillStyle='#fff'; c.beginPath(); c.arc(9,-86,2.2,0,TAU); c.fill();
  c.restore();
}

/* ---------- Ilha (combate + objetivo cooperativo) ---------- */
class IslandScene extends Scene {
  constructor(game, island){ super(game); this.island = island; }
  enter(){
    const {W,H}=this.game;
    this.t=0; this.fade=1; this.shakeT=0; this.shakeMag=0;
    this.players=this.game.players;
    this.players[0].pos.set(W*0.4,H*0.72); this.players[0].down=false; this.players[0].hp=this.players[0].maxHp;
    this.players[1].pos.set(W*0.6,H*0.72); this.players[1].down=false; this.players[1].hp=this.players[1].maxHp;
    this.bullets=[]; this.enemies=[]; this.pickups=[]; this.fx=this.game.fx;
    this.wave=0; this.totalWaves=this.island.waves; this.waveTimer=1.4;
    this.phase='combat'; this.cleared=false; this.clearedT=0; this.banner=1.6;
    this.prisoner=new Entity(W/2,120,18); this.prisoner.freed=false;
    this.obj=null; this.trickleT=3;
    this.spawnWave();
  }
  shake(m){ this.shakeMag=Math.max(this.shakeMag,m); this.shakeT=0.3; }
  nearestPlayer(p){ let best=null,bd=1e9; for(const pl of this.players){ if(pl.down)continue; const d=dist(p,pl.pos); if(d<bd){bd=d;best=pl;} } return best; }
  onEnemyDead(e){ this.game.score+=e.score; }
  spawnOne(weak){
    const {W,H}=this.game; const edge=randInt(0,3); let x,y;
    if(edge===0){x=rand(40,W-40);y=90;} else if(edge===1){x=W-30;y=rand(110,H-40);}
    else if(edge===2){x=rand(40,W-40);y=H-30;} else {x=30;y=rand(110,H-40);}
    const shooter = !weak && this.island.allowShooters && Math.random()<0.3 && this.wave>1;
    this.enemies.push(new Enemy(x,y,{
      hp: weak?2:(this.island.enemyHp+Math.floor(this.wave/2)),
      speed: this.island.enemySpeed*(shooter?0.7:(weak?0.85:1)),
      color: shooter?this.island.shooterColor:this.island.enemyColor,
      kind: shooter?'shooter':'melee', dmg:1, score: shooter?150:100
    }));
  }
  spawnWave(){ this.wave++; const n=this.island.enemiesPerWave(this.wave); for(let i=0;i<n;i++) this.spawnOne(false); }

  startObjective(){
    const {W,H}=this.game; const type=this.island.objective||'none';
    this.phase = type==='none' ? 'cleared' : 'objective';
    if (type==='plates'){
      this.obj={ type, charge:0, plates:[{x:W/2-180,y:H-140,col:'#f4c95d'},{x:W/2+180,y:H-140,col:'#7af2d0'}] };
    } else if (type==='fragments'){
      const items=[]; for(let i=0;i<3;i++) items.push({x:rand(120,W-120),y:rand(180,H-110),got:false,bob:rand(0,TAU)});
      this.obj={ type, items, need:3, collected:0 };
    } else if (type==='totem'){
      this.obj={ type, totems:[{x:W*0.28,y:H*0.55,charge:0},{x:W*0.72,y:H*0.55,charge:0}] };
    }
    if (type==='cleared'){ this.cleared=true; this.clearedT=this.t; this.game.audio.ok(); }
    else { this.banner=1.6; this.game.audio.ok(); }
  }
  updateObjective(dt){
    const o=this.obj; if(!o) return;
    // inimigos de pressão durante o objetivo
    if (o.type!=='plates'){ this.trickleT-=dt; if(this.trickleT<=0 && this.enemies.length<3){ this.trickleT=rand(3.5,5.5); this.spawnOne(true); } }
    if (o.type==='plates'){
      const occ = o.plates.map(p=> this.players.some(pl=>!pl.down && dist(pl.pos,p)<46));
      if (occ[0] && occ[1]) o.charge=clamp(o.charge+50*dt,0,100); else o.charge=clamp(o.charge-30*dt,0,100);
      if (o.charge>=100){ this.completeObjective(); }
    } else if (o.type==='fragments'){
      for (const it of o.items){ it.bob+=dt*4; if(it.got) continue;
        for (const pl of this.players){ if(!pl.down && dist(pl.pos,it)<30){ it.got=true; o.collected++; this.game.audio.ok();
          this.fx.burst(it.x,it.y,'#f4c95d',16,4); this.game.score+=200; break; } } }
      if (o.collected>=o.need){ this.completeObjective(); }
    } else if (o.type==='totem'){
      let done=true;
      for (const tt of o.totems){ const n=this.players.filter(pl=>!pl.down && dist(pl.pos,tt)<50).length;
        if (n>0) tt.charge=clamp(tt.charge+38*n*dt,0,100); else tt.charge=clamp(tt.charge-7*dt,0,100);
        if (tt.charge<100) done=false;
        if (n>0 && Math.random()<0.4) this.fx.trail(tt.x+rand(-12,12),tt.y+rand(-12,12),'#90e0ef'); }
      if (done){ this.completeObjective(); }
    }
  }
  completeObjective(){ if(this.cleared)return; this.cleared=true; this.clearedT=this.t; this.game.audio.ok();
    this.enemies=[]; this.fx.burst(this.prisoner.x,this.prisoner.y,'#f4c95d',34,6); }

  update(dt){
    this.t+=dt; this.fade=Math.max(0,this.fade-dt*1.6); this.banner=Math.max(0,this.banner-dt);
    if (this.shakeT>0){ this.shakeT-=dt; if(this.shakeT<=0)this.shakeMag=0; }
    if (this.game.dialogue.active){ this.game.dialogue.update(dt,this.game.input); return; }

    for (const p of this.players) p.update(dt,this);
    for (const b of this.bullets) b.update(dt,this);
    for (const e of this.enemies) e.update(dt,this);
    this.fx.update(dt);

    for (const b of this.bullets){ if(b.dead)continue;
      if (b.friendly){ for(const e of this.enemies){ if(!e.dead && dist(b.pos,e.pos)<b.r+e.r){ e.hurt(b.dmg,this); b.dead=true; break; } } }
      else { for(const p of this.players){ if(!p.down && dist(b.pos,p.pos)<b.r+p.r){ p.takeDamage(b.dmg,this); b.dead=true; break; } } }
    }
    this.bullets=this.bullets.filter(b=>!b.dead); this.enemies=this.enemies.filter(e=>!e.dead);

    if (this.players.every(p=>p.down) && !this.cleared){ this.game.go(new CutsceneScene(this.game,{
      bg:(c,W,H)=>{c.fillStyle='#1a0a12';c.fillRect(0,0,W,H);},
      lines:[{name:'NARRADOR',color:'#e2614b',text:'A tripulação caiu... mas piratas de verdade nunca desistem. De volta à praia!'}],
      next:()=> new IslandScene(this.game,this.island) })); return; }

    if (this.phase==='combat'){
      if (this.enemies.length===0){
        if (this.wave<this.totalWaves){ this.waveTimer-=dt; if(this.waveTimer<=0){ this.waveTimer=2; this.banner=1.4; this.spawnWave(); } }
        else { this.startObjective(); }
      }
    } else if (this.phase==='objective' && !this.cleared){
      this.updateObjective(dt);
    }

    if (this.cleared){ this.prisoner.freed=true;
      if (this.t>this.clearedT+2){ this.game.collectedClues.push(this.island.clue); this.game.go(this.island.makeCleared()); } }
  }
  draw(c){
    const {W,H}=this.game;
    c.save(); if(this.shakeMag>0) c.translate(rand(-1,1)*this.shakeMag,rand(-1,1)*this.shakeMag);
    this.island.drawTerrain(c,W,H,this.t);
    // elementos de objetivo (atrás das entidades)
    this.drawObjectiveWorld(c);
    drawCage(c,this.prisoner.x,this.prisoner.y,this.prisoner.freed,this.t);
    for (const e of this.enemies) e.draw(c);
    for (const b of this.bullets) b.draw(c);
    [...this.players].sort((a,b)=>a.y-b.y).forEach(p=>p.draw(c));
    this.fx.draw(c);
    c.restore();

    this.drawHUD(c);
    if (this.banner>0){ const a=clamp(this.banner,0,1); c.globalAlpha=a; c.fillStyle='#f4c95d'; c.font='48px "Pirata One"'; c.textAlign='center';
      const txt = this.phase==='combat' ? ('ONDA '+this.wave+' / '+this.totalWaves) : this.objectiveTitle();
      c.fillText(txt,W/2,92); c.globalAlpha=1; c.textAlign='left'; }
    if (this.phase==='objective' && !this.cleared) this.drawObjectiveHUD(c);
    if (this.cleared){ c.fillStyle='rgba(6,12,22,.45)'; c.fillRect(0,0,W,H);
      c.fillStyle='#f4c95d'; c.font='56px "Pirata One"'; c.textAlign='center'; c.fillText('Prisioneiro libertado!',W/2,H/2-10);
      c.fillStyle='#cfe8ff'; c.font='16px "JetBrains Mono"'; c.fillText('Pista coletada: '+this.island.clue,W/2,H/2+28); c.textAlign='left'; }
    if (this.game.dialogue.active){ c.fillStyle='#04080f'; c.fillRect(0,0,W,40); c.fillRect(0,H-40,W,40); this.game.dialogue.draw(c); }
    if (this.fade>0){ c.fillStyle='rgba(0,0,0,'+this.fade+')'; c.fillRect(0,0,W,H); }
  }
  objectiveTitle(){ const t=this.island.objective;
    return t==='plates'?'ABRAM A JAULA!':t==='fragments'?'COLETEM OS FRAGMENTOS!':t==='totem'?'ATIVEM OS TOTENS!':'LIBERTEM!'; }
  drawObjectiveWorld(c){
    if (this.phase!=='objective' || !this.obj) return; const o=this.obj;
    if (o.type==='plates'){
      for (const p of o.plates){ const occ=this.players.some(pl=>!pl.down && dist(pl.pos,p)<46);
        c.save(); c.translate(p.x,p.y); c.fillStyle=occ?p.col:'rgba(255,255,255,.15)';
        c.beginPath(); c.ellipse(0,0,40,16,0,0,TAU); c.fill();
        c.strokeStyle=p.col; c.lineWidth=3; c.globalAlpha=occ?1:0.5; c.beginPath(); c.ellipse(0,0,40,16,0,0,TAU); c.stroke();
        c.globalAlpha=1; c.fillStyle=p.col; c.font='700 18px "JetBrains Mono"'; c.textAlign='center'; c.fillText(occ?'✓':'◇',0,6);
        // feixe para a jaula
        if (occ){ c.strokeStyle=p.col; c.globalAlpha=0.4; c.lineWidth=2; c.beginPath(); c.moveTo(0,-8); c.lineTo(this.prisoner.x-p.x,this.prisoner.y-p.y); c.stroke(); c.globalAlpha=1; }
        c.restore(); }
    } else if (o.type==='fragments'){
      for (const it of o.items){ if(it.got) continue; c.save(); c.translate(it.x,it.y+Math.sin(it.bob)*4);
        c.shadowColor='#f4c95d'; c.shadowBlur=14; c.fillStyle='#f4c95d'; c.rotate(it.bob*0.3);
        c.beginPath(); for(let k=0;k<4;k++){ const a=k/4*TAU; c.lineTo(Math.cos(a)*11,Math.sin(a)*11); const b=a+TAU/8; c.lineTo(Math.cos(b)*5,Math.sin(b)*5); } c.closePath(); c.fill();
        c.shadowBlur=0; c.restore(); }
    } else if (o.type==='totem'){
      for (const tt of o.totems){ c.save(); c.translate(tt.x,tt.y);
        c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0,30,26,7,0,0,TAU); c.fill();
        c.fillStyle='#48cae4'; roundRect(c,-16,-30,32,58,6); c.fill();
        c.fillStyle='rgba(255,255,255,.2)'; roundRect(c,-16,-30,32,58*(1-tt.charge/100),6); c.fill();
        c.strokeStyle='#90e0ef'; c.lineWidth=2; roundRect(c,-16,-30,32,58,6); c.stroke();
        c.fillStyle='#06101e'; c.font='700 11px "JetBrains Mono"'; c.textAlign='center'; c.fillText(Math.round(tt.charge)+'%',0,4);
        c.restore(); }
    }
  }
  drawObjectiveHUD(c){
    const {W,H}=this.game; const o=this.obj; if(!o) return;
    c.textAlign='center';
    if (o.type==='plates'){
      c.fillStyle='rgba(6,12,22,.7)'; roundRect(c,W/2-170,H-70,340,40,8); c.fill();
      c.fillStyle='#7af2d0'; roundRect(c,W/2-166,H-66,332*(o.charge/100),14,4); c.fill();
      c.fillStyle='#cfe8ff'; c.font='12px "JetBrains Mono"'; c.fillText('Cada pirata em uma placa ao mesmo tempo!',W/2,H-44);
    } else if (o.type==='fragments'){
      c.fillStyle='#cfe8ff'; c.font='700 14px "JetBrains Mono"';
      c.fillText('Fragmentos de dados: '+o.collected+' / '+o.need+'   (passe por cima para coletar)',W/2,H-40);
    } else if (o.type==='totem'){
      c.fillStyle='#cfe8ff'; c.font='700 13px "JetBrains Mono"';
      c.fillText('Fiquem perto dos totens para carregá-los (juntos é mais rápido!)',W/2,H-40);
    }
    c.textAlign='left';
  }
  drawHUD(c){
    const {W}=this.game;
    drawPlayerHUD(c,16,12,this.players[0]);
    drawPlayerHUD(c,W-216,12,this.players[1],true);
    c.fillStyle='#cfe8ff'; c.font='13px "JetBrains Mono"'; c.textAlign='center';
    const info = this.phase==='combat' ? ('Inimigos: '+this.enemies.length) : 'OBJETIVO';
    c.fillText(info+'   ·   Pontos: '+this.game.score,W/2,70); c.textAlign='left';
  }
}

/* ---------- Boss (Ilha DELETE) ---------- */
class BossScene extends Scene {
  constructor(game, island){ super(game); this.island = island; }
  enter(){
    this.t=0; this.fade=1; this.shakeMag=0; this.shakeT=0;
    this.players = this.game.players;
    this.players[0].pos.set(this.game.W*0.4, this.game.H-90); this.players[0].down=false; this.players[0].hp=this.players[0].maxHp;
    this.players[1].pos.set(this.game.W*0.6, this.game.H-90); this.players[1].down=false; this.players[1].hp=this.players[1].maxHp;
    this.bullets=[]; this.fx=this.game.fx;
    this.boss = new Boss(this.game.W/2, 200, this.game);
    this.win=false; this.winT=0; this.banner=2;
    this.game.dialogue.start(this.island.bossLines, null);
  }
  shake(m){ this.shakeMag=Math.max(this.shakeMag,m); this.shakeT=0.3; }
  nearestPlayer(p){ let best=null,bd=1e9; for (const pl of this.players){ if(pl.down)continue; const d=dist(p,pl.pos); if(d<bd){bd=d;best=pl;} } return best; }
  update(dt){
    this.t+=dt; this.fade=Math.max(0,this.fade-dt*1.6); this.banner=Math.max(0,this.banner-dt);
    if (this.shakeT>0){ this.shakeT-=dt; if(this.shakeT<=0)this.shakeMag=0; }
    if (this.game.dialogue.active){ this.game.dialogue.update(dt,this.game.input); return; }

    for (const p of this.players) p.update(dt,this);
    for (const b of this.bullets) b.update(dt,this);
    if (!this.win) this.boss.update(dt,this);
    this.fx.update(dt);

    for (const b of this.bullets){ if (b.dead) continue;
      if (b.friendly){ if (!this.win && dist(b.pos,this.boss.pos) < b.r+this.boss.r){ this.boss.hurt(b.dmg,this); b.dead=true; } }
      else { for (const p of this.players){ if(!p.down && dist(b.pos,p.pos)<b.r+p.r){ p.takeDamage(b.dmg,this); b.dead=true; break; } } }
    }
    this.bullets=this.bullets.filter(b=>!b.dead);

    if (this.boss.dead && !this.win){ this.win=true; this.winT=this.t; this.shake(30); this.game.audio.boom();
      for (let i=0;i<40;i++) this.fx.burst(rand(0,this.game.W), rand(80,300), ['#f4c95d','#7af2d0','#fff'][randInt(0,2)], 6, 6); }

    if (this.players.every(p=>p.down) && !this.win){
      this.game.go(new CutsceneScene(this.game,{ bg:(c,W,H)=>{c.fillStyle='#1a0a12';c.fillRect(0,0,W,H);},
        lines:[{name:'NARRADOR',color:'#e2614b',text:'Lorde NULL os derrubou... mas o Capitão Byte ainda espera. Levantem-se e tentem de novo!'}],
        next:()=> new BossScene(this.game, this.island) })); return; }

    if (this.win && this.t > this.winT + 2.4) this.game.go(this.island.makeVictory());
  }
  draw(c){
    const {W,H}=this.game;
    c.save();
    if (this.shakeMag>0) c.translate(rand(-1,1)*this.shakeMag, rand(-1,1)*this.shakeMag);
    this.island.drawTerrain(c, W, H, this.t);
    if (!this.win || this.t < this.winT+1) this.boss.draw(c);
    for (const b of this.bullets) b.draw(c);
    [...this.players].sort((a,b)=>a.y-b.y).forEach(p=>p.draw(c));
    this.fx.draw(c);
    c.restore();

    // HUD players
    drawPlayerHUD(c, 16, 12, this.players[0]);
    drawPlayerHUD(c, W-216, 12, this.players[1], true);
    // HP do boss
    if (!this.win){
      c.fillStyle='rgba(6,12,22,.8)'; roundRect(c, W/2-220, 44, 440, 26, 8); c.fill();
      c.fillStyle = this.boss.phase===2 ? '#e2614b' : '#c77dff';
      roundRect(c, W/2-216, 48, 432*clamp(this.boss.hp/this.boss.maxHp,0,1), 18, 6); c.fill();
      c.fillStyle='#fff'; c.font='700 13px "JetBrains Mono"'; c.textAlign='center';
      c.fillText('LORDE NULL'+(this.boss.phase===2?'  ·  FÚRIA!':''), W/2, 61); c.textAlign='left';
    }
    if (this.banner>0 && this.boss.intro>0){
      c.globalAlpha=clamp(this.banner,0,1); c.fillStyle='#e2614b'; c.font='66px "Pirata One"'; c.textAlign='center';
      c.fillText('LORDE NULL', W/2, H/2); c.globalAlpha=1; c.textAlign='left';
    }
    if (this.win){
      c.fillStyle='rgba(6,12,22,.5)'; c.fillRect(0,0,W,H);
      c.fillStyle='#f4c95d'; c.font='72px "Pirata One"'; c.textAlign='center';
      c.fillText('NULL foi deletado!', W/2, H/2); c.textAlign='left';
    }
    if (this.game.dialogue.active){ c.fillStyle='#04080f'; c.fillRect(0,0,W,40); c.fillRect(0,H-40,W,40); this.game.dialogue.draw(c); }
    if (this.fade>0){ c.fillStyle='rgba(0,0,0,'+this.fade+')'; c.fillRect(0,0,W,H); }
  }
}

/* ---------- Vitória final ---------- */
class VictoryScene extends Scene {
  enter(){ this.t=0; this.conf=[]; for(let i=0;i<120;i++) this.conf.push({x:rand(0,this.game.W),y:rand(-600,0),vy:rand(60,160),s:rand(4,9),c:['#f4c95d','#7af2d0','#e2614b','#c77dff','#fff'][randInt(0,4)],r:rand(0,TAU),vr:rand(-4,4)}); }
  update(dt){ this.t+=dt; for(const p of this.conf){ p.y+=p.vy*dt; p.r+=p.vr*dt; if(p.y>this.game.H+10){p.y=-10;p.x=rand(0,this.game.W);} }
    if (this.t>1 && this.game.input.anyJust(['Space','Enter'])) this.game.go(new MenuScene(this.game)); }
  draw(c){
    const {W,H}=this.game;
    const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0a1a33'); g.addColorStop(1,'#1b6f8c');
    c.fillStyle=g; c.fillRect(0,0,W,H);
    drawSea(c,W,H,this.t,'#0e4a63','#1b6f8c');
    drawShip(c, W/2, H-150+Math.sin(this.t)*6, this.t, 1.2, 1);
    // confete
    for (const p of this.conf){ c.save(); c.translate(p.x,p.y); c.rotate(p.r); c.fillStyle=p.c; c.fillRect(-p.s/2,-p.s/2,p.s,p.s); c.restore(); }
    c.textAlign='center';
    c.fillStyle='#f4c95d'; c.font='96px "Pirata One"'; c.fillText('VITÓRIA!', W/2, 160);
    c.fillStyle='#fff'; c.font='20px "JetBrains Mono"';
    c.fillText('Ada e Alan libertaram o Capitão Byte e restauraram o mar de dados.', W/2, 210);
    c.fillStyle='#cfe8ff'; c.font='15px "JetBrains Mono"';
    c.fillText('Pistas coletadas: '+this.game.collectedClues.join('  ·  '), W/2, 244);
    c.fillStyle='#f4c95d'; c.font='700 20px "JetBrains Mono"';
    c.fillText('Pontuação final: '+this.game.score, W/2, 290);
    if (Math.sin(this.t*3)>-0.3){ c.fillStyle='#fff'; c.font='16px "JetBrains Mono"';
      c.fillText('▶ ESPAÇO para voltar ao menu', W/2, H-50); }
    c.textAlign='left';
  }
}

/* ======================================================================
   DESENHO DE CENÁRIO (procedural)
   ====================================================================== */
function drawSea(c, W, H, t, deep, top){
  const seaY = H - 130;
  const g = c.createLinearGradient(0, seaY, 0, H); g.addColorStop(0, top); g.addColorStop(1, deep);
  c.fillStyle = g; c.fillRect(0, seaY, W, H - seaY);
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2;
  for (let r=0;r<4;r++){ c.beginPath();
    for (let x=0;x<=W;x+=12){ const y = seaY + 20 + r*26 + Math.sin(x*0.03 + t*2 + r)*5; if(x===0)c.moveTo(x,y); else c.lineTo(x,y);} c.stroke(); }
}
function drawShip(c, x, y, t, scale=1, sailPow=1){
  c.save(); c.translate(x,y); c.scale(scale,scale); c.rotate(Math.sin(t*0.8)*0.03);
  // casco
  c.fillStyle='#5a3a1e'; c.beginPath(); c.moveTo(-60,0); c.lineTo(60,0); c.lineTo(44,34); c.lineTo(-44,34); c.closePath(); c.fill();
  c.fillStyle='#3e2812'; c.fillRect(-60,-6,120,8);
  // mastro
  c.fillStyle='#6b4423'; c.fillRect(-3,-86,6,86);
  // vela
  const sp = clamp(sailPow,0.15,1);
  c.fillStyle='#f3e3c0'; c.beginPath();
  c.moveTo(0,-82); c.quadraticCurveTo(46*sp,-58,40*sp,-14); c.lineTo(0,-18); c.closePath(); c.fill();
  c.fillStyle='rgba(0,0,0,.08)'; c.fillRect(0,-82,2,68);
  // bandeira
  c.fillStyle='#1a1a1a'; c.beginPath(); c.moveTo(0,-86); c.lineTo(26,-80); c.lineTo(0,-74); c.closePath(); c.fill();
  c.fillStyle='#fff'; c.beginPath(); c.arc(9,-80,2.2,0,TAU); c.fill();
  c.restore();
}
function drawIslandSilhouette(c, x, y, scale, island){
  c.save(); c.translate(x,y); c.scale(scale,scale); c.globalAlpha=0.92;
  c.fillStyle=island.silhouette; c.beginPath();
  c.moveTo(-120,40); c.quadraticCurveTo(-60,-30,0,-50); c.quadraticCurveTo(70,-30,120,40); c.closePath(); c.fill();
  island.silhouetteExtra && island.silhouetteExtra(c);
  c.restore();
}
function drawCage(c, x, y, freed, t){
  c.save(); c.translate(x,y);
  if (!freed){
    c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0,30,32,8,0,0,TAU); c.fill();
    c.fillStyle='#caa15a'; c.fillRect(-26,28,52,6); // base
    c.strokeStyle='#c9c9c9'; c.lineWidth=3;
    for (let i=-3;i<=3;i++){ c.beginPath(); c.moveTo(i*8,-28); c.lineTo(i*8,28); c.stroke(); }
    c.beginPath(); c.arc(0,-28,26,Math.PI,TAU); c.stroke();
    // prisioneiro
    c.fillStyle='#7aa6c2'; c.beginPath(); c.arc(0,2,12,0,TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(-4,0,3,0,TAU); c.arc(4,0,3,0,TAU); c.fill();
    c.fillStyle='#1a1a1a'; c.beginPath(); c.arc(-4,1,1.5,0,TAU); c.arc(4,1,1.5,0,TAU); c.fill();
  } else {
    // livre, pulando
    const jy = Math.abs(Math.sin(t*5))*-10;
    c.fillStyle='#f4c95d'; c.beginPath(); c.arc(0,2+jy,13,0,TAU); c.fill();
    c.fillStyle='#06101e'; c.font='10px "JetBrains Mono"'; c.textAlign='center'; c.fillText(':D',0,5+jy);
    c.fillStyle='#f4c95d'; c.font='20px "Pirata One"'; c.fillText('LIVRE!',0,-26+jy);
  }
  c.restore();
}
function drawPlayerHUD(c, x, y, p, right=false){
  c.save();
  c.fillStyle='rgba(6,12,22,.7)'; roundRect(c, x, y, 200, 44, 8); c.fill();
  c.strokeStyle=p.cfg.color; c.lineWidth=1.5; c.stroke();
  // mini retrato
  c.fillStyle=p.cfg.color; c.beginPath(); c.arc(x+22, y+22, 13, 0, TAU); c.fill();
  c.fillStyle='#06101e'; c.font='700 11px "JetBrains Mono"'; c.textAlign='center'; c.fillText(p.cfg.tag, x+22, y+26);
  c.textAlign='left'; c.fillStyle=p.cfg.color; c.font='700 13px "JetBrains Mono"';
  c.fillText(p.cfg.name, x+42, y+18);
  // corações
  for (let i=0;i<p.maxHp;i++){ const hx=x+42+i*15, hy=y+30;
    c.fillStyle = i < p.hp ? '#e2614b' : 'rgba(255,255,255,.15)';
    drawHeart(c, hx, hy, 5);
  }
  if (p.down){ c.fillStyle='#e2614b'; c.font='10px "JetBrains Mono"'; c.fillText('CAÍDO', x+150, y+18); }
  c.restore();
}
function drawHeart(c, x, y, s){ c.save(); c.translate(x,y); c.beginPath();
  c.moveTo(0,s*0.3); c.bezierCurveTo(-s,-s*0.6,-s*0.5,-s*1.1,0,-s*0.4);
  c.bezierCurveTo(s*0.5,-s*1.1,s,-s*0.6,0,s*0.3); c.closePath(); c.fill(); c.restore(); }