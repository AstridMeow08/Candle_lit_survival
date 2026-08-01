const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const MAP_DATA = require('./map_data.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, 'public')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// ── Constants ──────────────────────────────────────────────────────────────
const GHOST_SPEED  = 155;
const GHOST_AI_MS  = 1000 / 25;   // 25 Hz AI tick
const TARGET_CANDLES = 3;

// Ghost patrol path (pixel coords for 1280×960 world)
const WAYPOINTS = [
  {x:1120,y:880},{x:640,y:880},{x:160,y:880},
  {x:160,y:480},{x:640,y:480},{x:1120,y:480},
  {x:1120,y:160},{x:640,y:160},{x:160,y:160},
];

// ── Room helpers ────────────────────────────────────────────────────────────
const rooms = new Map();

function genCode() {
  let c;
  do { c = Math.random().toString(36).substr(2,6).toUpperCase(); }
  while (rooms.has(c));
  return c;
}

function makePlayer(id, name, x, y, isHost) {
  return { id, name: name||'Survivor', x, y, angle:0,
           isGhost:false, isFrozen:false, hasCandle:false,
           candleId:null, batteryLevel:100, isHost, isEscaped:false };
}

// ── Ghost AI ────────────────────────────────────────────────────────────────
function startGhostAI(roomCode) {
  const room = rooms.get(roomCode);
  if (!room || room.ghostAITimer) return;

  const ai = { x:1120, y:880, angle:0, state:'patrol',
               wpIdx:0, iTarget:null, iTimer:0 };
  room.ghostAI = ai;

  room.ghostAITimer = setInterval(() => {
    if (room.state !== 'playing') { clearInterval(room.ghostAITimer); return; }

    const dt = GHOST_AI_MS / 1000;
    const humans = [...room.players.values()]
      .filter(p => !p.isGhost && !p.isFrozen && !p.isEscaped);

    // Find closest human
    let nearest = null, nearDist = Infinity;
    for (const h of humans) {
      const d = Math.hypot(h.x - ai.x, h.y - ai.y);
      if (d < nearDist) { nearDist = d; nearest = h; }
    }

    // State machine
    if (nearDist < 260 && nearest)          ai.state = 'chase';
    else if (ai.state==='chase' && nearDist>380) ai.state = ai.iTarget ? 'investigate' : 'patrol';
    if (ai.state==='investigate') {
      ai.iTimer -= dt;
      if (ai.iTimer <= 0) { ai.state='patrol'; ai.iTarget=null; }
    }

    // Target selection
    let tx, ty, speed;
    if (ai.state==='chase' && nearest) {
      tx=nearest.x; ty=nearest.y; speed=GHOST_SPEED*1.12;
    } else if (ai.state==='investigate' && ai.iTarget) {
      tx=ai.iTarget.x; ty=ai.iTarget.y; speed=GHOST_SPEED*0.88;
    } else {
      const wp = WAYPOINTS[ai.wpIdx % WAYPOINTS.length];
      tx=wp.x; ty=wp.y; speed=GHOST_SPEED*0.65;
      if (Math.hypot(wp.x-ai.x, wp.y-ai.y) < 30)
        ai.wpIdx = (ai.wpIdx+1) % WAYPOINTS.length;
    }

    // Move
    const dx=tx-ai.x, dy=ty-ai.y, dist=Math.hypot(dx,dy);
    if (dist > 2) {
      const nx = ai.x + (dx/dist)*speed*dt;
      const ny = ai.y + (dy/dist)*speed*dt;
      
      const hitWall = (x, y) => {
        const c = Math.floor(x / 32);
        const r = Math.floor(y / 32);
        return MAP_DATA[r] && MAP_DATA[r][c] === 2;
      };

      // 14px ghost collision radius
      if (!hitWall(nx-14, ai.y-14) && !hitWall(nx+14, ai.y-14) && !hitWall(nx-14, ai.y+14) && !hitWall(nx+14, ai.y+14)) {
        ai.x = nx;
      }
      if (!hitWall(ai.x-14, ny-14) && !hitWall(ai.x+14, ny-14) && !hitWall(ai.x-14, ny+14) && !hitWall(ai.x+14, ny+14)) {
        ai.y = ny;
      }
      ai.angle = Math.atan2(dy, dx);
    }

    // Freeze check (radius 36)
    for (const h of humans) {
      if (Math.hypot(h.x-ai.x, h.y-ai.y) < 36)
        freezePlayer(roomCode, h.id);
    }

    io.to(roomCode).emit('ghostMoved', { x:ai.x, y:ai.y, angle:ai.angle, state:ai.state });
  }, GHOST_AI_MS);
}

function freezePlayer(roomCode, playerId) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const p = room.players.get(playerId);
  if (!p || p.isFrozen || p.isEscaped) return;

  if (p.hasCandle) {
    p.hasCandle = false;
    io.to(roomCode).emit('candleDropped', { playerId, candleId:p.candleId, x:p.x, y:p.y });
    p.candleId = null;
  }
  p.isFrozen = true;
  io.to(roomCode).emit('playerFrozen', playerId);

  const humans = [...room.players.values()].filter(p => !p.isGhost && !p.isEscaped);
  if (humans.length && humans.every(h => h.isFrozen))
    endGame(roomCode, 'ghostWins');
}

function endGame(roomCode, result) {
  const room = rooms.get(roomCode);
  if (!room || room.state==='ended') return;
  room.state = 'ended';
  if (room.ghostAITimer) { clearInterval(room.ghostAITimer); room.ghostAITimer=null; }
  io.to(roomCode).emit('gameOver', { result });
}

// ── Socket.io ───────────────────────────────────────────────────────────────
io.on('connection', socket => {
  console.log('+ connect', socket.id);

  // ---- Create room ----
  socket.on('createRoom', ({ playerName }) => {

    const code = genCode();
    const room = { code, hostId:socket.id, state:'lobby',
                   players: new Map(), ghostPlayerId:null,
                   ghostAI:null, ghostAITimer:null,
                   candlesDeposited:0, targetCandles:TARGET_CANDLES,
                   activeCandles: new Set() };
    const player = makePlayer(socket.id, playerName, 80, 80, true);
    room.players.set(socket.id, player);
    rooms.set(code, room);
    socket.join(code);
    socket.data.room = code;
    socket.emit('roomCreated', { roomCode:code, player,
      players: Object.fromEntries(room.players) });
  });

  // ---- Join room ----
  socket.on('joinRoom', ({ roomCode, playerName }) => {
    const room = rooms.get(roomCode);
    if (!room)                { socket.emit('joinError','Room not found'); return; }
    if (room.state !== 'lobby'){ socket.emit('joinError','Game already started'); return; }

    const idx  = room.players.size;
    const spawnX = 80 + idx * 64;
    const player = makePlayer(socket.id, playerName, spawnX, 80, false);
    room.players.set(socket.id, player);
    socket.join(roomCode);
    socket.data.room = roomCode;
    socket.emit('roomJoined', { roomCode, player,
      players: Object.fromEntries(room.players) });
    socket.to(roomCode).emit('playerJoined', player);
  });

  // ---- Take ghost role ----
  socket.on('takeGhostRole', () => {
    const room = rooms.get(socket.data.room);
    if (!room || room.ghostPlayerId) { socket.emit('ghostError','Unavailable'); return; }
    room.ghostPlayerId = socket.id;
    const p = room.players.get(socket.id);
    if (p) p.isGhost = true;
    io.to(socket.data.room).emit('ghostRoleAssigned', socket.id);
  });

  // ---- Start game ----
  socket.on('startGame', ({ candleSpawnIds }) => {
    const room = rooms.get(socket.data.room);
    if (!room || room.hostId !== socket.id) return;
    room.state = 'playing';
    room.candlesDeposited = 0;
    candleSpawnIds.forEach(id => room.activeCandles.add(id));
    io.to(socket.data.room).emit('gameStarted', {
      players: Object.fromEntries(room.players),
      ghostPlayerId: room.ghostPlayerId,
      candleSpawnIds });
    if (!room.ghostPlayerId) startGhostAI(socket.data.room);
  });

  // ---- Player movement ----
  socket.on('playerMove', data => {
    const room = rooms.get(socket.data.room);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (p) Object.assign(p, { x:data.x, y:data.y, angle:data.angle,
                               hasCandle:data.hasCandle, isFrozen:data.isFrozen });
    socket.to(socket.data.room).emit('playerMoved', { id:socket.id, ...data });
  });

  // ---- Ghost movement (player-controlled) ----
  socket.on('ghostMove', data => {
    const room = rooms.get(socket.data.room);
    if (!room || room.ghostPlayerId !== socket.id) return;
    // Server-side freeze check
    const humans = [...room.players.values()]
      .filter(p => !p.isGhost && !p.isFrozen && !p.isEscaped);
    for (const h of humans)
      if (Math.hypot(h.x-data.x, h.y-data.y) < 36)
        freezePlayer(socket.data.room, h.id);
    socket.to(socket.data.room).emit('ghostMoved', data);
  });

  // ---- Candle pickup ----
  socket.on('candlePickup', ({ candleId }) => {
    const room = rooms.get(socket.data.room);
    if (!room || !room.activeCandles.has(candleId)) return;
    room.activeCandles.delete(candleId);
    const p = room.players.get(socket.id);
    if (p) { p.hasCandle=true; p.candleId=candleId; }
    io.to(socket.data.room).emit('candlePickedUp', { playerId:socket.id, candleId });
    _alertGhostAI(room, p, 'pickup', 5);
  });

  // ---- Candle deposit ----
  socket.on('candleDeposit', () => {
    const room = rooms.get(socket.data.room);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (!p || !p.hasCandle) return;
    p.hasCandle=false; p.candleId=null;
    room.candlesDeposited++;
    io.to(socket.data.room).emit('candleDeposited',
      { playerId:socket.id, count:room.candlesDeposited, target:room.targetCandles });
    _alertGhostAI(room, p, 'deposit', 8);
    if (room.candlesDeposited >= room.targetCandles)
      io.to(socket.data.room).emit('gateOpened');
  });

  // ---- Thaw ----
  socket.on('thawPlayer', ({ targetId }) => {
    const room = rooms.get(socket.data.room);
    if (!room) return;
    const t = room.players.get(targetId);
    if (!t || !t.isFrozen) return;
    t.isFrozen = false;
    io.to(socket.data.room).emit('playerThawed', targetId);
  });

  // ---- Escape ----
  socket.on('playerEscaped', () => {
    const room = rooms.get(socket.data.room);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (p) p.isEscaped = true;
    io.to(socket.data.room).emit('playerEscaped', socket.id);
    const humans = [...room.players.values()].filter(p => !p.isGhost);
    if (humans.some(h=>h.isEscaped) && humans.every(h=>h.isEscaped||h.isFrozen))
      endGame(socket.data.room, 'humansWin');
  });

  // ---- Noise relay ----
  socket.on('noiseEvent', data => {
    const room = rooms.get(socket.data.room);
    if (!room) return;
    const p = room.players.get(socket.id);
    _alertGhostAI(room, p, data.type, data.type==='sprint'?3:6);
    socket.to(socket.data.room).emit('noiseEvent', data);
  });

  // ---- Disconnect ----
  socket.on('disconnect', () => {
    console.log('- disconnect', socket.id);
    const roomCode = socket.data.room;
    if (!roomCode) return;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.players.delete(socket.id);
    if (room.ghostPlayerId === socket.id) {
      room.ghostPlayerId = null;
      io.to(roomCode).emit('ghostLeft');
      if (room.state==='playing') startGhostAI(roomCode);
    }
    io.to(roomCode).emit('playerLeft', socket.id);
    if (room.players.size === 0) {
      if (room.ghostAITimer) clearInterval(room.ghostAITimer);
      rooms.delete(roomCode);
    } else if (room.hostId === socket.id) {
      const next = room.players.values().next().value;
      if (next) { next.isHost=true; room.hostId=next.id;
                  io.to(roomCode).emit('hostChanged', next.id); }
    }
  });
});

function _alertGhostAI(room, player, type, duration) {
  if (!room.ghostAI || !player) return;
  room.ghostAI.state = 'investigate';
  room.ghostAI.iTarget = { x: player.x, y: player.y };
  room.ghostAI.iTimer  = duration;
}

// ── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () =>
  console.log(`🕯  Candlelit Survival → http://localhost:${PORT}`)
);
