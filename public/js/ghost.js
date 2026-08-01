/**
 * ghost.js  —  Ghost entity (local player-ghost OR remote/AI ghost).
 *
 * If isLocal=true: WASD movement, physics collider, sends position to server.
 * If isLocal=false: smooth remote interpolation of server position.
 */

const GHOST_MOVE_SPEED  = 155;
const GHOST_SPRINT_MULT = 1.2;
const GHOST_SYNC_MS     = 40;

class Ghost {
  constructor(scene, x, y, isLocal) {
    this.scene   = scene;
    this.isLocal = isLocal;
    this.state   = 'patrol';   // patrol | investigate | chase

    // Visual breathe animation
    this._breatheT = 0;

    // Remote interp targets
    this._tx = x; this._ty = y; this._tAngle = 0;

    // Physics body (used only for local ghost)
    this.body = scene.physics.add.image(x, y, 'blank');
    this.body.setSize(28, 28);
    this.body.setVisible(false);
    if (isLocal) this.body.setCollideWorldBounds(true);

    this.gfx   = scene.add.graphics().setDepth(8);
    this.label = scene.add.text(x, y-30, isLocal ? '👻 YOU' : '👻',
      { fontFamily:'Creepster', fontSize:'14px', color:'#ccbbff',
        stroke:'#000', strokeThickness:2 })
      .setOrigin(0.5, 1).setDepth(9);

    this._lastSync = 0;
  }

  update(delta, pointer, cursors, keys) {
    const dt = delta/1000;
    this._breatheT += dt;

    if (this.isLocal) {
      this._move(dt, cursors, keys);
      this._updateAngle(pointer);
      this._syncToServer();
    } else {
      // Interpolate toward server position
      const k = Math.min(1, dt*14);
      this.body.x += (this._tx - this.body.x)*k;
      this.body.y += (this._ty - this.body.y)*k;
    }

    this._draw();
    this.label.setPosition(this.body.x, this.body.y-30);
  }

  _move(dt, cursors, keys) {
    if (!this.body.body) return;
    const sprinting = keys.SHIFT.isDown;
    const speed = sprinting
      ? GHOST_MOVE_SPEED * GHOST_SPRINT_MULT
      : GHOST_MOVE_SPEED;

    let vx=0, vy=0;
    if (cursors.left.isDown  || keys.A.isDown) vx=-speed;
    if (cursors.right.isDown || keys.D.isDown) vx= speed;
    if (cursors.up.isDown    || keys.W.isDown) vy=-speed;
    if (cursors.down.isDown  || keys.S.isDown) vy= speed;

    if (vx && vy) { vx*=0.7071; vy*=0.7071; }
    this.body.body.setVelocity(vx, vy);
  }

  _updateAngle(pointer) {
    this._tAngle = Math.atan2(
      pointer.worldY - this.body.y,
      pointer.worldX - this.body.x
    );
  }

  _syncToServer() {
    const now = Date.now();
    if (now - this._lastSync < GHOST_SYNC_MS) return;
    this._lastSync = now;
    socketHandler.sendGhostMove({
      x: this.body.x, y: this.body.y,
      angle: this._tAngle, state: this.state,
    });
  }

  _draw() {
    const g = this.gfx;
    g.clear();
    const x=this.body.x, y=this.body.y;
    const breathe = 0.8 + 0.2*Math.sin(this._breatheT * 2);

    // Ghost aura
    g.fillStyle(0x6644cc, 0.08 * breathe);
    g.fillCircle(x, y, 32 * breathe);

    // Wispy wisps at bottom
    const wispColors = [0xaabbff, 0x8899dd];
    for (let i=0; i<4; i++) {
      const wx = x - 12 + i*8;
      const wOff = 4*Math.sin(this._breatheT*3 + i);
      g.fillStyle(wispColors[i%2], 0.55);
      g.fillEllipse(wx, y+14+wOff, 8, 11);
    }

    // Main body
    g.fillStyle(0xbbccff, 0.82 * breathe);
    g.fillCircle(x, y-2, 14);

    // Highlight
    g.fillStyle(0xffffff, 0.18);
    g.fillCircle(x-4, y-6, 5);

    // Eyes
    g.fillStyle(0x200050, 1);
    g.fillCircle(x-5, y-3, 3);
    g.fillCircle(x+5, y-3, 3);
    g.fillStyle(0xff0022, 0.85);
    g.fillCircle(x-5, y-3, 1.5);
    g.fillCircle(x+5, y-3, 1.5);

    // State indicator
    if (this.state === 'chase') {
      g.lineStyle(2, 0xff2222, 0.7);
      g.strokeCircle(x, y, 20);
    } else if (this.state === 'investigate') {
      g.lineStyle(1, 0xffaa00, 0.5);
      g.strokeCircle(x, y, 18);
    }
  }

  // ── Remote update ─────────────────────────────────────────────────
  setRemoteState(data) {
    this._tx = data.x; this._ty = data.y;
    if (data.state) this.state = data.state;
  }

  get x() { return this.body.x; }
  get y() { return this.body.y; }

  destroy() { this.gfx.destroy(); this.label.destroy(); this.body.destroy(); }
}
