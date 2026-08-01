/**
 * player.js  —  Local + remote player entity.
 *
 * Physics body: scene.physics.add.image (hidden, drives collision).
 * Visual:       Graphics object redrawn each frame at body position.
 */

const PSPEED        = 130;   // px/s base
const PSPEED_CARRY  = PSPEED * 0.85;
const PSPRINT_MULT  = 1.55;
const BATT_DRAIN    = 3.5;   // % per second (on)  → ~28 s full charge
const BATT_CHARGE   = 7;     // % per second (off) → ~14 s to recharge
const THAW_HOLD_S   = 3;     // seconds to thaw
const SYNC_MS       = 50;    // position sync interval

const PLAYER_COLORS = [0x00aaff, 0x00ee77, 0xff9900, 0xff3377];
const PCOLOR_CSS    = ['#00aaff','#00ee77','#ff9900','#ff3377'];

class Player {
  constructor(scene, cfg) {
    this.scene      = scene;
    this.id         = cfg.id;
    this.name       = cfg.name   || 'Survivor';
    this.isLocal    = cfg.isLocal|| false;
    this.ci         = cfg.colorIndex||0;
    this.color      = PLAYER_COLORS[this.ci % PLAYER_COLORS.length];

    // State
    this.isFrozen   = cfg.isFrozen   || false;
    this.hasCandle  = cfg.hasCandle   || false;
    this.candleId   = cfg.candleId    || null;
    this.battery    = 100;
    this.flashOn    = true;
    this.angle      = 0;
    this.isEscaped  = false;

    // Thaw progress (0-1)
    this.thawProg   = 0;
    this.thawing    = false;   // being thawed by someone
    this._lastSync  = 0;

    // Remote interpolation targets
    this._tx = cfg.x; this._ty = cfg.y;

    // ── Physics body (invisible 24×24 rectangle) ──────────────────
    this.body = scene.physics.add.image(cfg.x, cfg.y, 'blank');
    this.body.setSize(24, 24);
    this.body.setVisible(false);
    if (this.isLocal) this.body.setCollideWorldBounds(true);

    // ── Visual graphics ───────────────────────────────────────────
    this.gfx = scene.add.graphics().setDepth(6);

    // Name label
    this.label = scene.add.text(cfg.x, cfg.y - 26, this.name, {
      fontFamily: 'Share Tech Mono', fontSize: '10px',
      color: PCOLOR_CSS[this.ci % PCOLOR_CSS.length],
      stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5, 1).setDepth(7);
  }

  // ── Update (called from GameScene.update) ─────────────────────────
  update(delta, pointer, cursors, keys) {
    const dt = delta / 1000;

    if (this.isLocal) {
      this._move(dt, cursors, keys);
      this._updateAngle(pointer);
      this._updateBattery(dt);
      this._syncToServer();
    } else {
      // Remote: smooth interpolation
      const lerpK = Math.min(1, dt * 12);
      this.body.x += (this._tx - this.body.x) * lerpK;
      this.body.y += (this._ty - this.body.y) * lerpK;
    }

    this._draw();
    this.label.setPosition(this.body.x, this.body.y - 26);
  }

  _move(dt, cursors, keys) {
    if (this.isFrozen || !this.body.body) return;

    const sprinting = keys.SHIFT.isDown;
    const base  = this.hasCandle ? PSPEED_CARRY : PSPEED;
    const speed = sprinting ? base * PSPRINT_MULT : base;

    let vx=0, vy=0;
    if (cursors.left.isDown  || keys.A.isDown) vx=-speed;
    if (cursors.right.isDown || keys.D.isDown) vx= speed;
    if (cursors.up.isDown    || keys.W.isDown) vy=-speed;
    if (cursors.down.isDown  || keys.S.isDown) vy= speed;

    if (vx && vy) { vx*=0.7071; vy*=0.7071; }
    this.body.body.setVelocity(vx, vy);

    if (sprinting && (vx||vy) && Math.random()<0.03)
      socketHandler.sendNoise(this.x, this.y, 'sprint');
  }

  _updateAngle(pointer) {
    if (this.isFrozen) return;
    this.rotation = Math.atan2(
      pointer.worldY - this.body.y,
      pointer.worldX - this.body.x
    );
  }

  _updateBattery(dt) {
    if (this.flashOn && this.battery > 0) {
      this.battery = Math.max(0, this.battery - BATT_DRAIN * dt);
      if (this.battery === 0) this.flashOn = false;
    } else if (!this.flashOn && this.battery < 100) {
      this.battery = Math.min(100, this.battery + BATT_CHARGE * dt);
    }
  }

  _syncToServer() {
    const now = Date.now();
    if (now - this._lastSync < SYNC_MS) return;
    this._lastSync = now;
    socketHandler.sendMove({
      x: this.x, y: this.y, angle: this.rotation,
      hasCandle: this.hasCandle, isFrozen: this.isFrozen,
      flashOn: this.flashOn, battery: this.battery,
    });
  }

  // ── Drawing ───────────────────────────────────────────────────────
  _draw() {
    const g = this.gfx;
    g.clear();
    const x=this.body.x, y=this.body.y;

    if (this.isFrozen) {
      // Ice tint
      g.fillStyle(0x88ccff, 0.15);
      g.fillCircle(x, y, 18);
      // Ice spokes
      g.lineStyle(1, 0x88ccff, 0.7);
      for (let i=0;i<6;i++) {
        const a=(i/6)*Math.PI*2;
        g.lineBetween(x, y, x+Math.cos(a)*16, y+Math.sin(a)*16);
      }
      g.lineStyle(2, 0x88ccff, 0.8);
      g.strokeCircle(x, y, 14);
      g.fillStyle(0x4488bb, 0.6);
      g.fillCircle(x, y, 11);
    } else {
      // Normal
      g.fillStyle(this.color, 0.15);
      g.fillCircle(x, y, 19);
      g.fillStyle(this.color, 0.92);
      g.fillCircle(x, y, 13);
      g.fillStyle(0xffffff, 0.25);
      g.fillCircle(x-4, y-4, 5);
      // Direction ray
      g.lineStyle(2, 0xffffff, 0.65);
      g.lineBetween(x, y, x+Math.cos(this.rotation)*18, y+Math.sin(this.rotation)*18);
    }

    // Candle indicator
    if (this.hasCandle) {
      g.fillStyle(0xffcc00, 0.9);
      g.fillCircle(x+12, y-12, 5);
      g.fillStyle(0xff6600, 0.8);
      g.fillTriangle(x+12,y-18, x+9,y-12, x+15,y-12);
    }

    // Thaw bar
    if (this.thawing && this.thawProg > 0) {
      const bw=40, bh=6, bx=x-bw/2, by=y+18;
      g.fillStyle(0x000000, 0.6);
      g.fillRect(bx, by, bw, bh);
      g.fillStyle(0x44aaff, 1);
      g.fillRect(bx, by, bw*this.thawProg, bh);
    }
  }

  // ── Public API ────────────────────────────────────────────────────
  get x() { return this.body.x; }
  get y() { return this.body.y; }

  setRemotePos(x, y, angle) {
    this._tx = x; this._ty = y; this.angle = angle;
  }

  freeze() {
    this.isFrozen = true;
    if (this.body.body) this.body.body.setVelocity(0, 0);
  }

  thaw() {
    this.isFrozen = false;
    this.thawProg = 0;
    this.thawing  = false;
  }

  toggleFlashlight() {
    if (this.battery <= 0) return;
    this.flashOn = !this.flashOn;
  }

  pickupCandle(cid) { this.hasCandle=true;  this.candleId=cid; socketHandler.sendCandlePickup(cid); }
  depositCandle()   { this.hasCandle=false; this.candleId=null; socketHandler.sendCandleDeposit(); }

  destroy() { this.gfx.destroy(); this.label.destroy(); this.body.destroy(); }
}
