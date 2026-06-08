"use strict";
/* ===========================================================================
   CRUD ISLAND — Game (controlador principal + game loop)
   (parte da arquitetura modular: index.html -> style.css + models/*.js + index.js)
   =========================================================================== */

/* ======================================================================
   GAME (controlador principal + loop)
   ====================================================================== */
class Game {
  constructor(canvas){
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.W = canvas.width; this.H = canvas.height;
    this.input = new Input(); this.audio = new Audio2();
    this.fx = new FX(); this.dialogue = new Dialogue(this);
    this.score = 0; this.collectedClues = [];
    // config dos jogadores
    this.playerCfg = [
      { name:'ADA',  tag:'P1', color:'#f4c95d', hat:'#b3271e', belt:'#7a4a18', bullet:'#ffe08a',
        keys:{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',shoot:'Space'} },
      { name:'ALAN', tag:'P2', color:'#7af2d0', hat:'#1f6e8c', belt:'#0e3a4a', bullet:'#aef9e6',
        keys:{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',shoot:'Enter'} },
    ];
    this.players = this.playerCfg.map((cfg,i)=> new Player(this.W*(0.4+0.2*i), this.H*0.7, cfg));
    this.islands = makeIslands(this);
    this.scene = new MenuScene(this); this.scene.enter();
    this.last = performance.now();
    // mute
    addEventListener('keydown', e=>{ if(e.code==='KeyM'){ this.audio.muted=!this.audio.muted; }});
    requestAnimationFrame(t=>this.loop(t));
  }
  startCampaign(){
    this.score = 0; this.collectedClues = [];
    this.players = this.playerCfg.map((cfg,i)=> new Player(this.W*(0.4+0.2*i), this.H*0.7, cfg));
    this.islands = makeIslands(this);
    // navegação -> ilha Create
    this.go(new CalmSailScene(this, this.islands.create));
  }
  go(scene){ if (this.scene) this.scene.exit(); this.fx.list.length = 0; this.dialogue.active=false; this.scene = scene; scene.enter(); }
  shake(m){ if (this.scene && this.scene.shake) this.scene.shake(m); }
  loop(now){
    let dt = (now - this.last)/1000; this.last = now; dt = Math.min(dt, 0.045);
    this.scene.update(dt);
    this.ctx.clearRect(0,0,this.W,this.H);
    this.scene.draw(this.ctx);
    this.input.endFrame();
    requestAnimationFrame(t=>this.loop(t));
  }
}
