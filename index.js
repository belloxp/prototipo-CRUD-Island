"use strict";
/* ===========================================================================
   CRUD ISLAND — index.js (ENTRADA / BOOT)
   Carregado por último (defer). Como usa "defer", o DOM já está pronto aqui,
   então iniciamos direto — NÃO esperamos as fontes (o loop redesenha todo
   frame, então a fonte entra sozinha assim que carregar).
   Ordem de carga (ver index.html):
     models/Core.js -> Entities.js -> Scenes.js -> World.js -> Game.js -> index.js
   =========================================================================== */
function iniciarCrudIsland() {
  const canvas = document.getElementById('game');
  if (!canvas) { console.error('CRUD Island: canvas #game não encontrado.'); return; }
  try {
    new Game(canvas);
  } catch (err) {
    console.error('CRUD Island: erro ao iniciar o jogo:', err);
    // mostra o erro no próprio canvas para não ficar apenas "em branco"
    try {
      const c = canvas.getContext('2d');
      c.fillStyle = '#0a1428'; c.fillRect(0, 0, canvas.width, canvas.height);
      c.fillStyle = '#e2614b'; c.font = '16px monospace';
      c.fillText('Erro ao iniciar o jogo (veja o console):', 30, 50);
      c.fillStyle = '#f4c95d';
      c.fillText(String(err && err.message || err), 30, 80);
    } catch (e) {}
  }
}

// defer garante o DOM pronto; inicia imediatamente.
iniciarCrudIsland();