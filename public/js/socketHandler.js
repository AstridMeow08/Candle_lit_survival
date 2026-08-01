/**
 * socketHandler.js
 * Thin Socket.io wrapper — single global instance `socketHandler`
 */
class SocketHandler {
  constructor() {
    this.socket    = null;
    this.playerId  = null;
    this.roomCode  = null;
    this.playerData = null;
    this._cbs = {};       // event → [callbacks]
  }

  connect() {
    this.socket = io(window.location.origin);
    this._bind();
  }

  // ── Subscribe ────────────────────────────────────────────────────────
  on(event, cb) {
    (this._cbs[event] = this._cbs[event] || []).push(cb);
  }

  _fire(event, ...args) {
    (this._cbs[event] || []).forEach(cb => cb(...args));
  }

  _bind() {
    const s = this.socket;

    s.on('connect', () => {
      this.playerId = s.id;
      this._fire('connect', s.id);
    });

    // Room events
    s.on('roomCreated', d => {
      this.roomCode   = d.roomCode;
      this.playerData = d.player;
      this._fire('roomCreated', d);
    });
    s.on('roomJoined', d => {
      this.roomCode   = d.roomCode;
      this.playerData = d.player;
      this._fire('roomJoined', d);
    });
    s.on('joinError',     m  => this._fire('joinError', m));
    s.on('ghostError',    m  => this._fire('ghostError', m));
    s.on('playerJoined',  p  => this._fire('playerJoined', p));
    s.on('playerLeft',    id => this._fire('playerLeft', id));
    s.on('ghostRoleAssigned', id => this._fire('ghostRoleAssigned', id));
    s.on('ghostLeft',    ()  => this._fire('ghostLeft'));
    s.on('hostChanged',  id  => this._fire('hostChanged', id));

    // Game events
    s.on('gameStarted',  d   => this._fire('gameStarted', d));
    s.on('playerMoved',  d   => this._fire('playerMoved', d));
    s.on('ghostMoved',   d   => this._fire('ghostMoved', d));
    s.on('playerFrozen', id  => this._fire('playerFrozen', id));
    s.on('playerThawed', id  => this._fire('playerThawed', id));
    s.on('candlePickedUp', d => this._fire('candlePickedUp', d));
    s.on('candleDropped',  d => this._fire('candleDropped', d));
    s.on('candleDeposited',d => this._fire('candleDeposited', d));
    s.on('gateOpened',  ()   => this._fire('gateOpened'));
    s.on('playerEscaped',id  => this._fire('playerEscaped', id));
    s.on('gameOver',    d    => this._fire('gameOver', d));
    s.on('noiseEvent',  d    => this._fire('noiseEvent', d));
    s.on('disconnect',  ()   => this._fire('disconnect'));
  }

  // ── Emit helpers ─────────────────────────────────────────────────────
  createRoom(name)           { this.socket.emit('createRoom',   { playerName: name }); }
  joinRoom(code, name)       { this.socket.emit('joinRoom',     { roomCode: code.toUpperCase(), playerName: name }); }
  takeGhostRole()            { this.socket.emit('takeGhostRole'); }
  startGame(ids)             { this.socket.emit('startGame',    { candleSpawnIds: ids }); }
  sendMove(d)                { this.socket.emit('playerMove',   d); }
  sendGhostMove(d)           { this.socket.emit('ghostMove',    d); }
  sendCandlePickup(id)       { this.socket.emit('candlePickup', { candleId: id }); }
  sendCandleDeposit()        { this.socket.emit('candleDeposit'); }
  sendThaw(targetId)         { this.socket.emit('thawPlayer',   { targetId }); }
  sendEscaped()              { this.socket.emit('playerEscaped'); }
  sendNoise(x, y, type)     { this.socket.emit('noiseEvent',   { x, y, type }); }
}

const socketHandler = new SocketHandler();
