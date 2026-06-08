"use strict";
/* ===========================================================================
   CRUD ISLAND — Entidades (Entity, Bullet, Player, Enemy, Boss)
   (parte da arquitetura modular: index.html -> style.css + models/*.js + index.js)
   =========================================================================== */

/* ======================================================================
   ENTIDADES
   ====================================================================== */
class Entity {
  constructor(x, y, r){ this.pos = new Vec2(x, y); this.vel = new Vec2(); this.r = r; this.dead = false; }
  get x(){ return this.pos.x; } get y(){ return this.pos.y; }
}

class Bullet extends Entity {
  constructor(x, y, vx, vy, opt = {}){
    super(x, y, opt.r ?? 5);
    this.vel.set(vx, vy);
    this.friendly = opt.friendly ?? true;
    this.color = opt.color ?? (this.friendly ? '#7af2d0' : '#e2614b');
    this.dmg = opt.dmg ?? 1; this.life = opt.life ?? 2.2;
  }
  update(dt, scene){
    this.pos.x += this.vel.x * dt * 60; this.pos.y += this.vel.y * dt * 60;
    this.life -= dt;
    scene.fx.trail(this.x, this.y, this.color);
    if (this.life <= 0) this.dead = true;
    if (this.x < -20 || this.x > scene.game.W + 20 || this.y < -20 || this.y > scene.game.H + 20) this.dead = true;
  }
  draw(c){
    c.save();
    c.shadowColor = this.color; c.shadowBlur = 12;
    c.fillStyle = this.color; c.beginPath(); c.arc(this.x, this.y, this.r, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(this.x, this.y, this.r*0.4, 0, TAU); c.fill();
    c.restore();
  }
}

class Player extends Entity {
  constructor(x, y, cfg){
    super(x, y, 16);
    this.cfg = cfg;               // controles + cores + nome
    this.maxHp = 6; this.hp = this.maxHp;
    this.face = new Vec2(1, 0);
    this.cool = 0; this.speed = 3.1;
    this.invuln = 0; this.down = false; this.reviveT = 0;
    this.flash = 0; this.bob = Math.random()*TAU; this.walk = 0;
  }
  takeDamage(d, scene){
    if (this.invuln > 0 || this.down) return;
    this.hp -= d; this.invuln = 1.0; this.flash = .3; scene.shake(8);
    scene.fx.burst(this.x, this.y, this.cfg.color, 12, 4); scene.game.audio.hit();
    if (this.hp <= 0){ this.hp = 0; this.down = true; this.reviveT = 6; scene.fx.burst(this.x, this.y, '#fff', 20, 5); }
  }
  update(dt, scene){
    this.invuln = Math.max(0, this.invuln - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.bob += dt * 6;
    if (this.down){
      this.reviveT -= dt;
      // reanimação cooperativa: parceiro perto acelera
      const mate = scene.players.find(p => p !== this && !p.down);
      if (mate && dist(mate.pos, this.pos) < 60){ this.reviveT -= dt * 2.5; scene.fx.trail(this.x, this.y, this.cfg.color); }
      if (this.reviveT <= 0){ this.down = false; this.hp = Math.ceil(this.maxHp/2); this.invuln = 1.5; scene.game.audio.ok(); }
      return;
    }
    const i = scene.game.input, k = this.cfg.keys;
    const mv = new Vec2();
    if (i.isDown(k.up)) mv.y -= 1; if (i.isDown(k.down)) mv.y += 1;
    if (i.isDown(k.left)) mv.x -= 1; if (i.isDown(k.right)) mv.x += 1;
    if (mv.len > 0){ mv.norm(); this.face.set(mv.x, mv.y); this.walk += dt*10; }
    this.pos.x = clamp(this.pos.x + mv.x * this.speed * dt * 60, this.r, scene.game.W - this.r);
    this.pos.y = clamp(this.pos.y + mv.y * this.speed * dt * 60, 90, scene.game.H - this.r);
    // tiro
    this.cool = Math.max(0, this.cool - dt);
    if (i.isDown(k.shoot) && this.cool <= 0){
      this.cool = 0.22;
      const s = 8.5;
      scene.bullets.push(new Bullet(this.x + this.face.x*18, this.y + this.face.y*18, this.face.x*s, this.face.y*s,
        { friendly: true, color: this.cfg.bullet, dmg: 1 }));
      scene.fx.spark(this.x + this.face.x*20, this.y + this.face.y*20, this.cfg.bullet, 3);
      scene.game.audio.shot();
    }
  }
  draw(c){
    c.save();
    const yo = Math.sin(this.bob) * 2;
    c.translate(this.x, this.y + yo);
    if (this.down){ c.globalAlpha = 0.45; }
    if (this.invuln > 0 && Math.floor(this.invuln*12)%2===0) c.globalAlpha = 0.35;
    // sombra
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, this.r+4-yo, this.r*0.9, 5, 0, 0, TAU); c.fill();
    // corpo (pirata)
    const col = this.flash > 0 ? '#fff' : this.cfg.color;
    c.fillStyle = col; roundRect(c, -12, -6, 24, 22, 7); c.fill();
    // cinto
    c.fillStyle = this.cfg.belt; c.fillRect(-12, 6, 24, 4);
    // cabeça
    c.fillStyle = '#f0c9a4'; c.beginPath(); c.arc(0, -14, 9, 0, TAU); c.fill();
    // bandana / chapéu
    c.fillStyle = this.cfg.hat;
    c.beginPath(); c.moveTo(-12,-16); c.quadraticCurveTo(0,-30,12,-16); c.lineTo(10,-13); c.quadraticCurveTo(0,-22,-10,-13); c.closePath(); c.fill();
    // olho / direção
    c.fillStyle = '#1a1a1a';
    c.beginPath(); c.arc(this.face.x*3, -14 + this.face.y*2, 1.8, 0, TAU); c.fill();
    // arma apontando
    c.strokeStyle = '#2b2b2b'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0,2); c.lineTo(this.face.x*22, 2 + this.face.y*16); c.stroke();
    c.restore();
    // arco de reanimação
    if (this.down){
      c.save(); c.translate(this.x, this.y - 30);
      c.strokeStyle = this.cfg.color; c.lineWidth = 4;
      c.beginPath(); c.arc(0,0,12, -Math.PI/2, -Math.PI/2 + TAU*(1 - this.reviveT/6)); c.stroke();
      c.fillStyle = '#fff'; c.font = '10px "JetBrains Mono"'; c.textAlign='center';
      c.fillText('REVIVER', 0, 24); c.restore();
    }
  }
}

class Enemy extends Entity {
  constructor(x, y, opt = {}){
    super(x, y, opt.r ?? 16);
    this.maxHp = opt.hp ?? 3; this.hp = this.maxHp;
    this.speed = opt.speed ?? 1.2; this.color = opt.color ?? '#9b5de5';
    this.kind = opt.kind ?? 'melee';   // melee | shooter
    this.touch = 0; this.shootCd = rand(1, 2.5); this.flash = 0; this.bob = rand(0,TAU);
    this.dmg = opt.dmg ?? 1; this.score = opt.score ?? 100;
  }
  hurt(d, scene){
    this.hp -= d; this.flash = .12; scene.fx.spark(this.x, this.y, this.color, 4);
    if (this.hp <= 0){ this.dead = true; scene.fx.burst(this.x, this.y, this.color, 16, 4.5); scene.game.audio.boom(); scene.onEnemyDead(this); }
  }
  update(dt, scene){
    this.flash = Math.max(0, this.flash - dt); this.bob += dt*5; this.touch = Math.max(0, this.touch - dt);
    const target = scene.nearestPlayer(this.pos);
    if (!target) return;
    const dir = new Vec2(target.x - this.x, target.y - this.y);
    const d = dir.len; dir.norm();
    if (this.kind === 'shooter'){
      // mantém distância e atira
      const ideal = 230;
      const m = d > ideal + 30 ? 1 : (d < ideal - 30 ? -1 : 0);
      this.pos.x += dir.x * this.speed * m * dt * 60;
      this.pos.y += dir.y * this.speed * m * dt * 60;
      this.shootCd -= dt;
      if (this.shootCd <= 0 && d < 420){ this.shootCd = rand(1.4, 2.4);
        const s = 4.2;
        scene.bullets.push(new Bullet(this.x, this.y, dir.x*s, dir.y*s, { friendly:false, color:'#ff8a5b', dmg:1 }));
        scene.game.audio.blip(300,0.08,'square',0.03);
      }
    } else {
      this.pos.x += dir.x * this.speed * dt * 60;
      this.pos.y += dir.y * this.speed * dt * 60;
    }
    this.pos.y = clamp(this.pos.y, 80, scene.game.H - 10);
    // contato
    if (d < this.r + target.r && this.touch <= 0){ target.takeDamage(this.dmg, scene); this.touch = 0.8; }
  }
  draw(c){
    c.save();
    const yo = Math.sin(this.bob)*2;
    c.translate(this.x, this.y + yo);
    c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0,this.r+2-yo,this.r*0.85,4,0,0,TAU); c.fill();
    const col = this.flash>0 ? '#fff' : this.color;
    // corpo gosma/bug
    c.fillStyle = col;
    c.beginPath(); c.arc(0,0,this.r,0,TAU); c.fill();
    // dentes / borda
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.beginPath(); c.arc(0,0,this.r,0.1,Math.PI-0.1); c.fill();
    // olhos
    c.fillStyle='#fff';
    c.beginPath(); c.arc(-5,-3,4,0,TAU); c.arc(5,-3,4,0,TAU); c.fill();
    c.fillStyle='#1a1a1a';
    c.beginPath(); c.arc(-5,-2,2,0,TAU); c.arc(5,-2,2,0,TAU); c.fill();
    if (this.kind==='shooter'){ // antena de atirador
      c.strokeStyle=col; c.lineWidth=3; c.beginPath(); c.moveTo(0,-this.r); c.lineTo(0,-this.r-8); c.stroke();
      c.fillStyle='#ff8a5b'; c.beginPath(); c.arc(0,-this.r-10,3,0,TAU); c.fill();
    }
    c.restore();
    // hp bar
    if (this.hp < this.maxHp){
      c.fillStyle='rgba(0,0,0,.5)'; c.fillRect(this.x-16,this.y-this.r-12,32,4);
      c.fillStyle='#7af2d0'; c.fillRect(this.x-16,this.y-this.r-12,32*(this.hp/this.maxHp),4);
    }
  }
}

class Boss extends Entity {
  constructor(x, y, game){
    super(x, y, 56);
    this.maxHp = 120; this.hp = this.maxHp; this.game = game;
    this.phase = 1; this.t = 0; this.atkCd = 1.6; this.flash = 0; this.angle = 0;
    this.moveT = 0; this.target = new Vec2(x, y); this.dead = false; this.intro = 1.5;
  }
  hurt(d, scene){
    if (this.intro > 0) return;
    this.hp -= d; this.flash = .08; scene.fx.spark(this.x + rand(-40,40), this.y + rand(-40,40), '#f4c95d', 5);
    if (this.hp <= this.maxHp*0.5 && this.phase === 1){ this.phase = 2; scene.shake(20); scene.game.audio.boom(); }
    if (this.hp <= 0){ this.dead = true; }
  }
  update(dt, scene){
    this.t += dt; this.flash = Math.max(0, this.flash - dt); this.angle += dt*0.6;
    if (this.intro > 0){ this.intro -= dt; return; }
    // movimento flutuante
    this.moveT -= dt;
    if (this.moveT <= 0){ this.moveT = rand(2,3.5); this.target.set(rand(160, scene.game.W-160), rand(140, 320)); }
    this.pos.x = lerp(this.pos.x, this.target.x, 0.02);
    this.pos.y = lerp(this.pos.y, this.target.y, 0.02);
    // ataques
    this.atkCd -= dt;
    if (this.atkCd <= 0){
      const fast = this.phase === 2;
      this.atkCd = fast ? 1.1 : 1.7;
      const patt = randInt(0, this.phase === 2 ? 2 : 1);
      if (patt === 0){ // leque radial
        const n = fast ? 16 : 11;
        for (let i=0;i<n;i++){ const a = (i/n)*TAU + this.angle;
          scene.bullets.push(new Bullet(this.x, this.y, Math.cos(a)*3.4, Math.sin(a)*3.4, {friendly:false,color:'#e2614b',r:6})); }
        scene.game.audio.blip(160,0.2,'sawtooth',0.04);
      } else if (patt === 1){ // mirado nos players
        for (const p of scene.players){ if (p.down) continue;
          const dir = new Vec2(p.x-this.x, p.y-this.y).norm();
          for (let s=-1;s<=1;s++){ const a = Math.atan2(dir.y,dir.x)+s*0.18;
            scene.bullets.push(new Bullet(this.x, this.y, Math.cos(a)*4.6, Math.sin(a)*4.6, {friendly:false,color:'#ff8a5b',r:6})); } }
        scene.game.audio.blip(220,0.15,'square',0.04);
      } else { // espiral
        for (let i=0;i<6;i++){ const a = this.angle*4 + i*1.0;
          scene.bullets.push(new Bullet(this.x, this.y, Math.cos(a)*3.8, Math.sin(a)*3.8, {friendly:false,color:'#c77dff',r:6})); }
        scene.game.audio.blip(140,0.1,'triangle',0.03);
      }
    }
    // contato
    for (const p of scene.players){ if (!p.down && dist(p.pos,this.pos) < this.r + p.r){ p.takeDamage(1, scene); } }
  }
  draw(c){
    c.save(); c.translate(this.x, this.y);
    const pulse = 1 + Math.sin(this.t*3)*0.03;
    c.scale(pulse, pulse);
    // anéis girando
    c.globalAlpha = 0.35;
    for (let r=0;r<3;r++){ c.strokeStyle = ['#e2614b','#c77dff','#7af2d0'][r]; c.lineWidth=3;
      c.beginPath(); c.arc(0,0,this.r+18+r*14, this.angle*(r+1), this.angle*(r+1)+Math.PI*1.4); c.stroke(); }
    c.globalAlpha = 1;
    // núcleo NULL
    const col = this.flash>0 ? '#fff' : (this.phase===2 ? '#e2614b' : '#3a1d52');
    const g = c.createRadialGradient(0,0,8,0,0,this.r);
    g.addColorStop(0,'#1a0a26'); g.addColorStop(0.7, col); g.addColorStop(1,'#0a0413');
    c.fillStyle = g; c.beginPath(); c.arc(0,0,this.r,0,TAU); c.fill();
    // olho central
    c.fillStyle = this.phase===2 ? '#ffd' : '#f4c95d';
    c.beginPath(); c.ellipse(0,0,22,30,0,0,TAU); c.fill();
    c.fillStyle='#0a0413'; c.beginPath(); c.ellipse(0,Math.sin(this.t*2)*6,9,16,0,0,TAU); c.fill();
    // texto NULL
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font='700 14px "JetBrains Mono"'; c.textAlign='center'; c.textBaseline='middle';
    c.fillText('NULL', 0, this.r-10);
    c.restore();
    if (this.intro > 0){
      c.fillStyle = 'rgba(226,97,75,'+(0.4*this.intro)+')'; c.beginPath(); c.arc(this.x,this.y,this.r+ (1-this.intro)*200,0,TAU); c.fill();
    }
  }
}
