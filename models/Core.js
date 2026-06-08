"use strict";
/* ===========================================================================
   CRUD ISLAND — Núcleo (utilidades, Input, Áudio, Partículas, Diálogo)
   (parte da arquitetura modular: index.html -> style.css + models/*.js + index.js)
   =========================================================================== */

/* =========================================================================
   CRUD ISLAND — Jogo cooperativo 2D (HTML5 Canvas, POO)
   Piratas Ada & Alan navegam o mar de dados para libertar o Capitão Byte,
   preso por Lorde NULL nas quatro Ilhas CRUD (Create, Read, Update, Delete).
   Arquitetura: Game -> Scenes -> Entities. Tudo desenhado proceduralmente.
   ========================================================================= */

/* -------------------- Utilidades -------------------- */
class Vec2 {
  constructor(x = 0, y = 0){ this.x = x; this.y = y; }
  set(x, y){ this.x = x; this.y = y; return this; }
  add(v){ this.x += v.x; this.y += v.y; return this; }
  clone(){ return new Vec2(this.x, this.y); }
  get len(){ return Math.hypot(this.x, this.y); }
  norm(){ const l = this.len || 1; this.x /= l; this.y /= l; return this; }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp  = (a, b, t) => a + (b - a) * t;
const rand  = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const dist  = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const TAU   = Math.PI * 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

/* -------------------- Áudio (sintetizado, sem arquivos) -------------------- */
class Audio2 {
  constructor(){ this.ctx = null; this.muted = false; }
  ensure(){
    if (!this.ctx){ try { this.ctx = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){} }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  blip(freq = 440, dur = 0.08, type = 'square', vol = 0.05){
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  shot(){ this.blip(rand(620,720), 0.06, 'square', 0.04); }
  hit(){ this.blip(rand(180,240), 0.10, 'sawtooth', 0.05); }
  boom(){ this.blip(90, 0.30, 'sawtooth', 0.06); this.blip(60, 0.4, 'triangle', 0.05); }
  ok(){ this.blip(660, 0.08, 'triangle', 0.05); this.blip(990, 0.10, 'triangle', 0.05); }
  page(){ this.blip(520, 0.03, 'sine', 0.02); }
}

/* -------------------- Input (2 jogadores) -------------------- */
class Input {
  constructor(){
    this.down = new Set(); this.pressed = new Set();
    addEventListener('keydown', e => {
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
  }
  isDown(code){ return this.down.has(code); }
  just(code){ return this.pressed.has(code); }
  anyJust(codes){ return codes.some(c => this.pressed.has(c)); }
  endFrame(){ this.pressed.clear(); }
}

/* -------------------- Partículas -------------------- */
class Particle {
  constructor(x, y, opt = {}){
    this.x = x; this.y = y;
    this.vx = opt.vx ?? rand(-2,2); this.vy = opt.vy ?? rand(-2,2);
    this.life = opt.life ?? 1; this.max = this.life;
    this.r = opt.r ?? rand(2,5); this.color = opt.color ?? '#ffd';
    this.grav = opt.grav ?? 0; this.shrink = opt.shrink ?? true;
  }
  update(dt){
    this.x += this.vx * dt * 60; this.y += this.vy * dt * 60;
    this.vy += this.grav * dt * 60; this.life -= dt;
    this.vx *= 0.97; this.vy *= 0.97;
  }
  get dead(){ return this.life <= 0; }
  draw(c){
    const a = clamp(this.life / this.max, 0, 1);
    c.globalAlpha = a; c.fillStyle = this.color;
    const r = this.shrink ? this.r * a : this.r;
    c.beginPath(); c.arc(this.x, this.y, r, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
}
class FX {
  constructor(){ this.list = []; }
  burst(x, y, color, n = 14, spread = 4){
    for (let i = 0; i < n; i++)
      this.list.push(new Particle(x, y, {
        vx: rand(-spread,spread), vy: rand(-spread,spread),
        life: rand(0.3,0.8), r: rand(2,5), color, grav: 0.04
      }));
  }
  trail(x, y, color){ this.list.push(new Particle(x, y, { vx: rand(-.4,.4), vy: rand(-.4,.4), life: 0.3, r: rand(1.5,3), color })); }
  spark(x, y, color, n = 6){
    for (let i = 0; i < n; i++){
      const a = rand(0, TAU), s = rand(2, 6);
      this.list.push(new Particle(x, y, { vx: Math.cos(a)*s, vy: Math.sin(a)*s, life: rand(.2,.5), r: rand(1,3), color }));
    }
  }
  update(dt){ for (const p of this.list) p.update(dt); this.list = this.list.filter(p => !p.dead); }
  draw(c){ for (const p of this.list) p.draw(c); }
}

/* -------------------- Caixa de diálogo (efeito máquina de escrever) -------------------- */
class Dialogue {
  constructor(game){ this.game = game; this.lines = []; this.i = 0; this.active = false; this.shown = 0; this.t = 0; this.onDone = null; }
  start(lines, onDone){ this.lines = lines; this.i = 0; this.shown = 0; this.t = 0; this.active = true; this.onDone = onDone; }
  get cur(){ return this.lines[this.i]; }
  advance(){
    const full = this.cur ? this.cur.text.length : 0;
    if (this.shown < full){ this.shown = full; return; }     // completa a linha
    this.i++; this.shown = 0; this.t = 0;
    if (this.i >= this.lines.length){ this.active = false; const cb = this.onDone; this.onDone = null; if (cb) cb(); }
  }
  update(dt, input){
    if (!this.active) return;
    const full = this.cur.text.length;
    if (this.shown < full){
      this.t += dt; const speed = 42;
      while (this.t > 1/speed && this.shown < full){ this.t -= 1/speed; this.shown++; if (this.shown % 2 === 0) this.game.audio.page(); }
    }
    if (input.anyJust(['Space','Enter'])) this.advance();
  }
  draw(c){
    if (!this.active || !this.cur) return;
    const W = this.game.W, H = this.game.H;
    const bx = 70, by = H - 168, bw = W - 140, bh = 128;
    // portrait
    const ln = this.cur;
    c.save();
    // painel pergaminho
    c.fillStyle = 'rgba(6,12,22,.86)';
    roundRect(c, bx, by, bw, bh, 10); c.fill();
    c.lineWidth = 2; c.strokeStyle = ln.color || '#f4c95d'; c.stroke();
    // faixa nome
    c.fillStyle = ln.color || '#f4c95d';
    roundRect(c, bx + 24, by - 18, 14 + measure(c, ln.name, '700 20px "JetBrains Mono"') , 30, 6); c.fill();
    c.fillStyle = '#06101e'; c.font = '700 20px "JetBrains Mono"'; c.textBaseline = 'middle';
    c.fillText(ln.name, bx + 31, by - 2);
    // texto
    c.fillStyle = '#e9ddc2'; c.font = '18px "JetBrains Mono"'; c.textBaseline = 'top';
    wrapText(c, ln.text.slice(0, this.shown), bx + 28, by + 26, bw - 56, 26);
    // prompt
    if (this.shown >= ln.text.length){
      const blink = (Math.sin(performance.now()/250) > 0);
      if (blink){ c.fillStyle = ln.color || '#f4c95d'; c.font = '14px "JetBrains Mono"'; c.textAlign = 'right';
        c.fillText('▶ ESPAÇO', bx + bw - 16, by + bh - 24); c.textAlign = 'left'; }
    }
    c.restore();
  }
}

/* helpers de canvas */
function roundRect(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function measure(c, t, font){ const f = c.font; c.font = font; const w = c.measureText(t).width; c.font = f; return w; }
function wrapText(c, text, x, y, maxW, lh){
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words){ const test = line + w + ' ';
    if (c.measureText(test).width > maxW && line){ c.fillText(line, x, yy); line = w + ' '; yy += lh; }
    else line = test; }
  c.fillText(line, x, yy);
}
