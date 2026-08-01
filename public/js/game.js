/**
 * game.js  —  Phaser 3 game entry point.
 *
 * Scenes:  BootScene → GameScene (always running)
 * HTML overlays handle lobby / result screens.
 */

// ═══════════════════════════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════
const TILE        = 32;
const MAP_COLS    = 40;
const MAP_ROWS    = 30;
const WORLD_W     = MAP_COLS * TILE;   // 1280
const WORLD_H     = MAP_ROWS * TILE;   // 960
const TARGET_C    = 3;                 // candles needed
const ACTIVE_C    = 5;                 // candles spawned per game

// Altar world position (tile 20,15 centre)
const ALTAR_X     = 20*TILE + 16;     // 656
const ALTAR_Y     = 15*TILE + 16;     // 496

// Gate world position (right wall, rows 14-15)
const GATE_X      = 39*TILE;          // 1248
const GATE_Y      = 14*TILE;          // 448  (top of opening)
const GATE_W      = 32;
const GATE_H      = 64;

// ── 40×30 tile map   (1 = floor, 2 = wall) ─────────────────────────────
const MAP_DATA = [
 [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,2,2,2,1,1,1,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,1,1,1,2,2,2,1,1,1,2],
 [2,1,2,1,2,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,2,1,2,1,1,1,2],
 [2,1,2,1,2,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,2,1,2,1,1,1,2],
 [2,1,2,2,2,1,1,1,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,1,1,1,2,2,2,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,1,1,1,1,1,1,2],
 [2,1,1,2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,2,1,1,1,1,1,1,2],
 [2,1,1,2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,2,1,1,1,1,1,1,2],
 [2,1,1,2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,2,1,1,1,1,1,1,2],
 [2,1,1,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2],
 [2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,2],
 [2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,2],
 [2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2],
 [2,1,1,1,2,2,2,1,1,1,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,2,1,1,1,2,1,2,1,1,1,1,1,1,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,2,1,1,1,2,1,2,1,1,1,1,1,1,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,2,1,1,1,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2],
 [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
];

// ── Candle spawn points (row,col) ───────────────────────────────────────
const ALL_CANDLE_SPAWNS = [
  {id:0,row:4, col:3 }, {id:1,row:4, col:10},
  {id:2,row:5, col:27}, {id:3,row:5, col:34},
  {id:4,row:10,col:5 }, {id:5,row:10,col:28},
  {id:6,row:22,col:7 }, {id:7,row:22,col:13},
  {id:8,row:22,col:27}, {id:9,row:27,col:20},
];

// ── Player spawn points ─────────────────────────────────────────────────
const PLAYER_SPAWNS = [
  {row:2,col:2},{row:2,col:5},{row:2,col:14},{row:2,col:18},
];
const GHOST_SPAWN = {row:27,col:35};

// Player dot colours for HUD
const HUD_COLORS = ['#00aaff','#00ee77','#ff9900','#ff3377'];

// ═══════════════════════════════════════════════════════════════════════════
//  BOOT SCENE — creates all programmatic textures
// ═══════════════════════════════════════════════════════════════════════════
class BootScene extends Phaser.Scene {
  constructor() { super({ key:'BootScene' }); }

  create() {
    this._tex();
    this.scene.start('GameScene');
  }

  _g(add=false) { return this.make.graphics({add}); }

  _tex() {
    // ── Player textures (one per colour) ──────────────────────────
    const PC = [0x00aaff,0x00ee77,0xff9900,0xff3377];
    PC.forEach((c,i)=>{
      const g=this._g();
      g.fillStyle(c,0.18); g.fillCircle(16,16,16);
      g.fillStyle(c,1);    g.fillCircle(16,16,12);
      g.fillStyle(0xffffff,0.22); g.fillCircle(12,12,5);
      g.generateTexture(`player_${i}`,32,32); g.destroy();
    });

    // ── Ghost texture ──────────────────────────────────────────────
    {
      const g=this._g();
      g.fillStyle(0xbbccff,0.8); g.fillCircle(20,16,14);
      g.fillStyle(0xaabbee,0.65);
      [7,15,23,31].forEach((wx,i)=>g.fillEllipse(wx,28+2*Math.sin(i),8,11));
      g.fillStyle(0x200040,1); g.fillCircle(15,13,3); g.fillCircle(25,13,3);
      g.fillStyle(0xff0022,0.9); g.fillCircle(15,13,1.5); g.fillCircle(25,13,1.5);
      g.generateTexture('ghost',40,40); g.destroy();
    }

    // ── Candle texture ─────────────────────────────────────────────
    {
      const g=this._g();
      g.fillStyle(0xf0ddb8,1); g.fillRect(7,14,6,16);
      g.fillStyle(0xff6600,0.9); g.fillEllipse(10,10,10,14);
      g.fillStyle(0xffee00,0.85); g.fillEllipse(10,9,6,10);
      g.generateTexture('candle',20,32); g.destroy();
    }

    // ── Altar texture (96×96) ──────────────────────────────────────
    {
      const g=this._g();
      g.fillStyle(0x2a1a08,1); g.fillCircle(48,48,46);
      g.lineStyle(3,0x3d2510,1); g.strokeCircle(48,48,46);
      g.lineStyle(2,0x5a3820,0.6); g.strokeCircle(48,48,34);
      g.lineStyle(1,0x9a6030,0.4); g.strokeCircle(48,48,22);
      g.fillStyle(0x1a0d04,1); g.fillCircle(48,48,16);
      for(let i=0;i<6;i++){
        const a=(i/6)*Math.PI*2;
        g.fillStyle(0xaa7733,0.45);
        g.fillCircle(48+Math.cos(a)*34,48+Math.sin(a)*34,4);
      }
      g.generateTexture('altar',96,96); g.destroy();
    }

    // ── Gate textures ──────────────────────────────────────────────
    {
      const g=this._g();
      g.fillStyle(0x3d1e00,1); g.fillRect(0,0,32,64);
      g.lineStyle(2,0x7a4a10,1); g.strokeRect(1,1,30,62);
      for(let y=10;y<62;y+=10){ g.lineStyle(1,0x7a4a10,0.8); g.lineBetween(1,y,31,y); }
      for(let x=6;x<30;x+=8){  g.lineStyle(2,0x7a4a10,0.9); g.lineBetween(x,2,x,62);  }
      g.generateTexture('gate_closed',32,64); g.destroy();

      const g2=this._g();
      g2.fillStyle(0x003300,0.35); g2.fillRect(0,0,32,64);
      g2.lineStyle(2,0x00ff55,0.6); g2.strokeRect(0,0,32,64);
      for(let y=8;y<64;y+=8){ g2.lineStyle(1,0x00ff55,0.2); g2.lineBetween(0,y,32,y); }
      g2.generateTexture('gate_open',32,64); g2.destroy();
    }

    // ── Tileset (64×32: floor | wall) ─────────────────────────────
    {
      const g=this._g();
      // floor
      g.fillStyle(0x111111,1); g.fillRect(0,0,32,32);
      g.lineStyle(1,0x1a1a1a,0.6); g.strokeRect(0,0,32,32);
      // wall
      g.fillStyle(0x1c0c04,1); g.fillRect(32,0,32,32);
      g.lineStyle(1,0x0d0500,1);
      [8,16,24].forEach(y=>g.lineBetween(32,y,64,y));
      [48,40,56].forEach(x=>{ g.lineBetween(x,0,x,8); g.lineBetween(x-4,16,x-4,24); });
      g.generateTexture('tileset',64,32); g.destroy();
    }

    // ── Blank 64px physics placeholder ─────────────────────────────
    {
      const g=this._g();
      g.fillStyle(0xffffff,0); g.fillRect(0,0,64,64);
      g.generateTexture('blank',64,64); g.destroy();
    }

    // ── Battery pickup texture ─────────────────────────────────────
    {
      const g=this._g();
      g.fillStyle(0x33cc33,1); g.fillRect(0,3,18,12);
      g.fillRect(18,6,3,6);
      g.fillStyle(0x000000,1); g.fillRect(2,5,14,8);
      g.fillStyle(0x33cc33,1); g.fillRect(2,5,5,8);
      g.generateTexture('battery',22,18); g.destroy();
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  GAME SCENE
// ═══════════════════════════════════════════════════════════════════════════
class GameScene extends Phaser.Scene {
  constructor() { super({ key:'GameScene' }); }

  // ── create ─────────────────────────────────────────────────────────────
  create() {
    // State
    this.active          = false;
    this.gateOpen        = false;
    this.deposited       = 0;
    this.isGhostPlayer   = false;
    this.localId         = null;
    this.localPlayer     = null;        // Player instance
    this.ghostObj        = null;        // Ghost instance
    this.players         = {};          // id→Player
    this.candles         = {};          // id→Sprite
    this.altar           = null;

    // Thaw tracking
    this._thawTarget     = null;
    this._thawTimer      = 0;
    this._thawHolding    = false;

    // ── Tilemap ──────────────────────────────────────────────────
    const map = this.make.tilemap({ data:MAP_DATA, tileWidth:TILE, tileHeight:TILE });
    const ts  = map.addTilesetImage('tileset','tileset', TILE, TILE, 0, 0);
    this.wallLayer = map.createLayer(0, ts, 0, 0).setDepth(1);
    this.wallLayer.setCollision([2]);

    // ── Physics world ────────────────────────────────────────────
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);

    // ── Input ────────────────────────────────────────────────────
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys    = this.input.keyboard.addKeys({
      W:Phaser.Input.Keyboard.KeyCodes.W, A:Phaser.Input.Keyboard.KeyCodes.A,
      S:Phaser.Input.Keyboard.KeyCodes.S, D:Phaser.Input.Keyboard.KeyCodes.D,
      E:Phaser.Input.Keyboard.KeyCodes.E, F:Phaser.Input.Keyboard.KeyCodes.F,
      SHIFT:Phaser.Input.Keyboard.KeyCodes.SHIFT,
    }, false);

    // Disable global capture so HTML inputs work normally
    this.input.keyboard.disableGlobalCapture();

    this.keys.F.on('down', ()=>{ if(this.localPlayer) this.localPlayer.toggleFlashlight(); });
    this.keys.E.on('down', ()=>this._onInteractDown());
    this.keys.E.on('up',   ()=>this._onInteractUp());

    // ── Altar ────────────────────────────────────────────────────
    this.altar = new Altar(this, ALTAR_X, ALTAR_Y, TARGET_C);

    // ── Gate (static physics body) ───────────────────────────────
    this.gateSprite = this.add.sprite(GATE_X+16, GATE_Y+32, 'gate_closed').setDepth(4);
    this.gateBody   = this.physics.add.staticImage(GATE_X+16, GATE_Y+32, 'blank');
    this.gateBody.setSize(GATE_W, GATE_H);
    this.gateBody.setVisible(false);
    this.gateBody.refreshBody();

    // ── Lighting ────────────────────────────────────────────────
    this.raycaster = new RaycastSystem(MAP_DATA, TILE);
    this.lightRT   = this.add.renderTexture(0,0,WORLD_W,WORLD_H).setOrigin(0,0).setDepth(50);
    this.lightGfx  = this.make.graphics({add:false});

    // ── Camera ──────────────────────────────────────────────────
    this.cameras.main.setBounds(0,0,WORLD_W,WORLD_H);

    // ── Atmosphere background ────────────────────────────────────
    this.add.rectangle(WORLD_W/2, WORLD_H/2, WORLD_W, WORLD_H, 0x080508).setDepth(0);

    // ── Gate escape zone (invisible trigger area beyond gate) ────
    this.escapeZone = this.add.zone(GATE_X+60, GATE_Y+32, 60, GATE_H).setDepth(0);
    this.physics.add.existing(this.escapeZone, true);

    // ── Socket events ────────────────────────────────────────────
    this._bindSocket();

    // ── Connect socket ───────────────────────────────────────────
    socketHandler.connect();
    this._setupLobbyUI();
  }

  // ── update ─────────────────────────────────────────────────────────────
  update(time, delta) {
    if (!this.active) return;

    const ptr = this.input.activePointer;

    // Update local player
    if (this.localPlayer) {
      this.localPlayer.update(delta, ptr, this.cursors, this.keys);
      this._updateHUDBattery();
      this._checkInteractions();
    }

    // Update ghost
    if (this.ghostObj) {
      this.ghostObj.update(delta, ptr, this.cursors, this.keys);
    }

    // Update remote players
    for (const [id, p] of Object.entries(this.players)) {
      if (id !== this.localId) p.update(delta, ptr, this.cursors, this.keys);
    }

    // Update altar
    this.altar.update(delta);

    // Lighting pass
    this._updateLighting();

    // Thaw system (hold E)
    if (this._thawHolding && this._thawTarget) this._progressThaw(delta);

    // Ghost escape zone check
    if (!this.isGhostPlayer && this.localPlayer && !this.localPlayer.isEscaped) {
      const lp=this.localPlayer;
      if (this.gateOpen && Math.abs(lp.x-(GATE_X+60))<50 && Math.abs(lp.y-(GATE_Y+32))<40) {
        this._escape();
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  //  LIGHTING
  // ─────────────────────────────────────────────────────────────────────
  _updateLighting() {
    const { lightRT, lightGfx } = this;
    lightRT.clear();
    lightRT.fill(0x000000, 0.96);

    lightGfx.clear();
    lightGfx.fillStyle(0xffffff, 1);

    const altarR = 60 + this.deposited*18;
    this._erasePoly(this.raycaster.computeCirclePoly(ALTAR_X, ALTAR_Y, altarR, 40));

    const lp = this.localPlayer;
    if (lp) {
      // Tiny ambient around player
      this._erasePoly(this.raycaster.computeCirclePoly(lp.x, lp.y, 24, 16));

      if (lp.flashOn && lp.battery > 0) {
        // Minimum 160 px so the light is always usable; scales to 310 px at full
        const dist = 160 + 150 * (lp.battery / 100);
        this._erasePoly(this.raycaster.computeConePoly(lp.x, lp.y, lp.rotation, Math.PI * 0.65, dist));
      }
    }

    if (this.ghostObj && this.isGhostPlayer && this.ghostObj.isLocal) {
      this._erasePoly(this.raycaster.computeCirclePoly(this.ghostObj.x, this.ghostObj.y, 120, 32));
    }

    // Uncollected candles glow slightly in the dark
    for (const cs of Object.values(this.candles)) {
      this._erasePoly(this.raycaster.computeCirclePoly(cs.x, cs.y, 36, 16));
    }

    if (this.gateOpen) {
      this._erasePoly(this.raycaster.computeCirclePoly(GATE_X+16, GATE_Y+32, 110, 32));
    }

    lightRT.erase(lightGfx);
  }

  _erasePoly(poly) {
    const g = this.lightGfx;
    if (poly.length < 2) return;
    g.beginPath();
    g.moveTo(poly[0].x, poly[0].y);
    for (let i=1;i<poly.length;i++) g.lineTo(poly[i].x, poly[i].y);
    g.closePath();
    g.fillPath();
  }

  // ─────────────────────────────────────────────────────────────────────
  //  INTERACTIONS  (E key)
  // ─────────────────────────────────────────────────────────────────────
  _onInteractDown() {
    if (!this.active || !this.localPlayer || this.isGhostPlayer) return;
    const lp = this.localPlayer;
    if (lp.isFrozen) return;

    // 1. Deposit candle at altar
    if (lp.hasCandle && this.altar.inZone(lp.x, lp.y)) {
      lp.depositCandle();
      return;
    }

    // 2. Pick up a candle
    if (!lp.hasCandle) {
      for (const [cid, cs] of Object.entries(this.candles)) {
        if (Math.hypot(cs.x-lp.x, cs.y-lp.y) < 70) {
          cs.destroy();
          delete this.candles[cid];
          lp.pickupCandle(Number(cid));
          logEvent('🕯 You picked up a candle!');
          return;
        }
      }
    }

    // 3. Thaw a frozen teammate
    for (const [id, p] of Object.entries(this.players)) {
      if (id===this.localId || !p.isFrozen) continue;
      if (Math.hypot(p.x-lp.x, p.y-lp.y) < 52) {
        this._thawTarget   = id;
        this._thawTimer    = 0;
        this._thawHolding  = true;
        p.thawing = true;
        showThawBar(true);
        return;
      }
    }
  }

  _onInteractUp() {
    this._thawHolding = false;
    if (this._thawTarget) {
      const p = this.players[this._thawTarget];
      if (p) { p.thawing=false; p.thawProg=0; }
    }
    this._thawTarget = null;
    this._thawTimer  = 0;
    showThawBar(false);
  }

  _progressThaw(delta) {
    this._thawTimer += delta/1000;
    const prog = Math.min(1, this._thawTimer / 3);

    const tp = this.players[this._thawTarget];
    if (tp) { tp.thawProg = prog; updateThawBar(prog); }

    if (prog >= 1) {
      socketHandler.sendThaw(this._thawTarget);
      this._onInteractUp();
    }
  }

  _checkInteractions() {
    const lp = this.localPlayer;
    if (!lp || lp.isFrozen) { setContextHint(''); return; }

    // Nearby candle?
    for (const cs of Object.values(this.candles)) {
      if (Math.hypot(cs.x-lp.x, cs.y-lp.y)<70 && !lp.hasCandle) {
        setContextHint('[E] Pick up candle 🕯'); return;
      }
    }
    // At altar with candle?
    if (lp.hasCandle && this.altar.inZone(lp.x,lp.y)) {
      setContextHint('[E] Deposit candle at Altar'); return;
    }
    // Frozen teammate nearby?
    for (const [id,p] of Object.entries(this.players)) {
      if (id!==this.localId && p.isFrozen && Math.hypot(p.x-lp.x, p.y-lp.y)<52) {
        setContextHint('[Hold E] Thaw teammate ❄'); return;
      }
    }
    // Gate?
    if (this.gateOpen && Math.abs(lp.x-(GATE_X+48))<60 && Math.abs(lp.y-(GATE_Y+32))<40) {
      setContextHint('🚪 Move right to escape!'); return;
    }
    setContextHint('');
  }

  // ─────────────────────────────────────────────────────────────────────
  //  SPAWN HELPERS
  // ─────────────────────────────────────────────────────────────────────
  _spawnLocalPlayer(id, spawnIdx, colorIdx) {
    const sp  = PLAYER_SPAWNS[spawnIdx % PLAYER_SPAWNS.length];
    const x   = sp.col*TILE + TILE/2;
    const y   = sp.row*TILE + TILE/2;
    const lp  = new Player(this, {
      id, x, y,
      name:  socketHandler.playerData?.name || 'You',
      isLocal: true,
      colorIndex: colorIdx,
    });
    this.physics.add.collider(lp.body, this.wallLayer);
    this.physics.add.collider(lp.body, this.gateBody);
    this.players[id] = lp;
    this.localId     = id;
    this.localPlayer = lp;
    this.cameras.main.startFollow(lp.body, true, 0.1, 0.1);
  }

  _spawnRemotePlayer(pdata, colorIdx) {
    const p = new Player(this, {
      id: pdata.id, x: pdata.x, y: pdata.y,
      name: pdata.name, isLocal: false,
      colorIndex: colorIdx,
      isFrozen: pdata.isFrozen, hasCandle: pdata.hasCandle,
    });
    this.players[pdata.id] = p;
  }

  _spawnGhost(x, y, isLocal) {
    this.ghostObj = new Ghost(this, x, y, isLocal);
    if (isLocal) {
      this.physics.add.collider(this.ghostObj.body, this.wallLayer);
    }
    this.cameras.main.startFollow(
      isLocal ? this.ghostObj.body : (this.localPlayer?.body || this.ghostObj.body),
      true, 0.1, 0.1
    );
  }

  _spawnCandles(ids) {
    ids.forEach(id => {
      const sp = ALL_CANDLE_SPAWNS[id];
      if (!sp) return;
      const cx = sp.col*TILE + TILE/2;
      const cy = sp.row*TILE + TILE/2;
      const s  = this.add.sprite(cx, cy, 'candle').setDepth(3);
      s.candleId = id;
      this.tweens.add({ targets:s, y:cy-5, duration:1400, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
      this.candles[id] = s;
    });
  }

  _escape() {
    this.localPlayer.isEscaped = true;
    socketHandler.sendEscaped();
    logEvent('🚪 You escaped!');
    // Camera flies to exit
    this.cameras.main.stopFollow();
    this.cameras.main.pan(GATE_X+100, GATE_Y+32, 800, 'Power2');
  }

  _openGate() {
    this.gateOpen = true;
    this.gateSprite.setTexture('gate_open');
    // Disable physics body so players can pass through
    this.gateBody.body.enable = false;
    // CSS banner
    document.getElementById('gate-banner').classList.remove('hidden');
    setTimeout(()=>document.getElementById('gate-banner').classList.add('hidden'), 8000);
    logEvent('🚪 The gate is open! Escape now!');
    // Flash effect
    this.cameras.main.flash(400, 68, 255, 136);
  }

  // ─────────────────────────────────────────────────────────────────────
  //  SOCKET EVENTS
  // ─────────────────────────────────────────────────────────────────────
  _bindSocket() {
    const sh = socketHandler;

    sh.on('gameStarted', data => {
      this.active = true;
      hideOverlay('overlay-room');
      document.getElementById('hud').classList.remove('hidden');

      const pids  = Object.keys(data.players);
      const myIdx = pids.indexOf(sh.playerId);

      // Spawn players
      pids.forEach((pid, i) => {
        const pd = data.players[pid];
        if (pid === sh.playerId) {
          if (!data.ghostPlayerId || pid !== data.ghostPlayerId) {
            this._spawnLocalPlayer(pid, i, i);
          }
        } else {
          this._spawnRemotePlayer(pd, i);
        }
      });

      // Ghost
      const gs = GHOST_SPAWN;
      const gx = gs.col*TILE + TILE/2;
      const gy = gs.row*TILE + TILE/2;

      if (data.ghostPlayerId === sh.playerId) {
        this.isGhostPlayer = true;
        this._spawnGhost(gx, gy, true);
      } else {
        this._spawnGhost(gx, gy, false);
      }

      // Candles
      this._spawnCandles(data.candleSpawnIds);

      // HUD player list
      updatePlayerList(data.players, sh.playerId);

      logEvent('⚡ The hunt begins...');
    });

    sh.on('playerMoved', d => {
      const p = this.players[d.id];
      if (!p) return;
      p.setRemotePos(d.x, d.y, d.angle);
      p.hasCandle = d.hasCandle;
      p.isFrozen  = d.isFrozen;
    });

    sh.on('ghostMoved', d => {
      if (this.ghostObj && !this.ghostObj.isLocal)
        this.ghostObj.setRemoteState(d);
    });

    sh.on('playerFrozen', id => {
      const p = this.players[id];
      if (p) p.freeze();
      if (id === this.localId) {
        document.getElementById('freeze-overlay').classList.remove('hidden');
        logEvent('❄ You are FROZEN!');
        this.cameras.main.shake(400, 0.015);
      } else {
        logEvent(`❄ ${p?.name||'A player'} was frozen!`);
      }
      refreshPlayerStatus(this.players, this.localId);
    });

    sh.on('playerThawed', id => {
      const p = this.players[id];
      if (p) p.thaw();
      if (id === this.localId) {
        document.getElementById('freeze-overlay').classList.add('hidden');
        logEvent('✅ You have been thawed!');
      } else {
        logEvent(`✅ ${p?.name||'A player'} was thawed!`);
      }
      refreshPlayerStatus(this.players, this.localId);
    });

    sh.on('candlePickedUp', d => {
      const cs = this.candles[d.candleId];
      if (cs) { cs.destroy(); delete this.candles[d.candleId]; }
      const p = this.players[d.playerId];
      if (p && d.playerId !== this.localId) p.hasCandle = true;
      if (d.playerId !== this.localId)
        logEvent(`🕯 ${p?.name||'Someone'} picked up a candle!`);
    });

    sh.on('candleDropped', d => {
      // Re-spawn dropped candle
      const s = this.add.sprite(d.x, d.y, 'candle').setDepth(3);
      s.candleId = d.candleId;
      this.tweens.add({targets:s,y:d.y-5,duration:1400,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
      this.candles[d.candleId] = s;
      const p = this.players[d.playerId];
      if (p) p.hasCandle = false;
      logEvent(`💀 ${p?.name||'Someone'} dropped a candle!`);
    });

    sh.on('candleDeposited', d => {
      this.deposited = d.count;
      this.altar.deposit();
      updateAltarSlots(d.count);
      const p = this.players[d.playerId];
      if (d.playerId !== this.localId)
        logEvent(`🏛 ${p?.name||'Someone'} deposited a candle! (${d.count}/${d.target})`);
      else
        logEvent(`🏛 You deposited a candle! (${d.count}/${d.target})`);
      if (d.playerId === this.localId && this.localPlayer)
        this.localPlayer.hasCandle = false;
    });

    sh.on('gateOpened', () => this._openGate());

    sh.on('playerEscaped', id => {
      const p = this.players[id];
      if (p) p.isEscaped = true;
      logEvent(`🚪 ${id===this.localId?'You escaped!':((p?.name||'A player')+' escaped!')}`);
      refreshPlayerStatus(this.players, this.localId);
    });

    sh.on('gameOver', d => {
      this.active = false;
      const win = d.result === 'humansWin';
      setTimeout(()=>showResult(win), 600);
    });

    sh.on('playerLeft', id => {
      const p = this.players[id];
      if (p) { p.destroy(); delete this.players[id]; }
      logEvent(`👤 A player left.`);
    });

    sh.on('noiseEvent', d => {
      // Visual ping at noise location
      const g = this.add.graphics().setDepth(60);
      g.lineStyle(2,0xffaa00,0.7);
      g.strokeCircle(d.x, d.y, 20);
      this.tweens.add({ targets:g, alpha:0, scaleX:2.5, scaleY:2.5, duration:700,
        onComplete:()=>g.destroy() });
    });
  }

  // ─────────────────────────────────────────────────────────────────────
  //  HUD helpers
  // ─────────────────────────────────────────────────────────────────────
  _updateHUDBattery() {
    const lp = this.localPlayer;
    if (!lp) return;
    const pct   = Math.round(lp.battery);
    const fill  = document.getElementById('battery-fill');
    const val   = document.getElementById('battery-val');
    const carry = document.getElementById('carry-status');
    if (fill) {
      fill.style.width = pct+'%';
      fill.style.background = pct>50?'#44ee44':pct>20?'#ffaa00':'#ff3333';
    }
    if (val)   val.textContent  = pct+'%';
    if (carry) carry.textContent = lp.hasCandle ? '🕯 Carrying' : '—';
  }

  // ─────────────────────────────────────────────────────────────────────
  //  LOBBY UI wiring
  // ─────────────────────────────────────────────────────────────────────
  _setupLobbyUI() {
    const nameEl  = document.getElementById('player-name');
    const codeEl  = document.getElementById('room-code-input');
    const errEl   = document.getElementById('lobby-error');

    document.getElementById('btn-create').addEventListener('click', () => {
      const n = nameEl.value.trim() || 'Survivor';
      socketHandler.createRoom(n);
    });

    document.getElementById('btn-join').addEventListener('click', () => {
      const code = codeEl.value.trim();
      const n    = nameEl.value.trim() || 'Survivor';
      if (!code) { errEl.textContent='Enter a room code'; return; }
      socketHandler.joinRoom(code, n);
    });

    document.getElementById('btn-ghost').addEventListener('click', () => {
      socketHandler.takeGhostRole();
    });

    document.getElementById('btn-start').addEventListener('click', () => {
      // Pick ACTIVE_C random candle spawn IDs
      const all  = ALL_CANDLE_SPAWNS.map(s=>s.id);
      const ids  = Phaser.Utils.Array.Shuffle(all).slice(0, ACTIVE_C);
      socketHandler.startGame(ids);
    });

    document.getElementById('btn-copy').addEventListener('click', () => {
      const code = document.getElementById('display-code').textContent;
      navigator.clipboard?.writeText(code);
    });

    document.getElementById('btn-again').addEventListener('click', () => {
      location.reload();
    });

    // Socket room events → update lobby UI
    socketHandler.on('roomCreated', d => {
      errEl.textContent = '';
      document.getElementById('display-code').textContent = d.roomCode;
      document.getElementById('btn-start').style.display = 'inline-block';
      populateLobbyList(d.players, d.player.id);
      showOverlay('overlay-room');
      hideOverlay('overlay-lobby');
    });

    socketHandler.on('roomJoined', d => {
      errEl.textContent = '';
      document.getElementById('display-code').textContent = d.roomCode;
      document.getElementById('btn-start').style.display = 'none';
      populateLobbyList(d.players, d.player.id);
      showOverlay('overlay-room');
      hideOverlay('overlay-lobby');
    });

    socketHandler.on('joinError', m  => { errEl.textContent = m; });
    socketHandler.on('ghostError',m  => { errEl.textContent = m; });

    socketHandler.on('playerJoined', p => {
      addLobbyPlayer(p);
      logEvent(`👤 ${p.name} joined.`);
    });
    socketHandler.on('playerLeft', id => removeLobbyPlayer(id));

    socketHandler.on('ghostRoleAssigned', id => {
      const me = socketHandler.playerId === id;
      logEvent(me ? '👻 You are the Ghost!' : '👻 A player became the Ghost.');
    });

    socketHandler.on('hostChanged', id => {
      if (id === socketHandler.playerId)
        document.getElementById('btn-start').style.display = 'inline-block';
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  DOM helpers (run outside Phaser context)
// ═══════════════════════════════════════════════════════════════════════════
function showOverlay(id) { document.getElementById(id).classList.add('active'); }
function hideOverlay(id) { document.getElementById(id).classList.remove('active'); }

function populateLobbyList(players, myId) {
  const el = document.getElementById('player-list');
  el.innerHTML = '';
  Object.values(players).forEach((p,i)=>_addLobbyEntry(el,p,i,myId));
}
function addLobbyPlayer(p) {
  const el  = document.getElementById('player-list');
  const idx = el.children.length;
  _addLobbyEntry(el, p, idx, socketHandler.playerId);
}
function removeLobbyPlayer(id) {
  document.getElementById(`lp-${id}`)?.remove();
}
function _addLobbyEntry(el, p, i, myId) {
  const div  = document.createElement('div');
  div.className = 'player-entry';
  div.id = `lp-${p.id}`;
  div.innerHTML = `<span class="player-dot" style="background:${HUD_COLORS[i%HUD_COLORS.length]}"></span>
    <span>${p.name}</span>
    <span class="player-tag">${p.id===myId?'YOU':''} ${p.isHost?'HOST':''}</span>`;
  el.appendChild(div);
}

function updatePlayerList(players, myId) {
  const el = document.getElementById('player-status-list');
  if (!el) return;
  el.innerHTML = '';
  Object.values(players).forEach((p,i)=>{
    const d=document.createElement('div');
    d.className='ps-entry';
    d.id=`ps-${p.id}`;
    d.innerHTML=`<span class="ps-dot" style="background:${HUD_COLORS[i%HUD_COLORS.length]}"></span>
      <span>${p.name}${p.id===myId?' (you)':''}</span>`;
    el.appendChild(d);
  });
}
function refreshPlayerStatus(players, myId) {
  for (const [id,p] of Object.entries(players)) {
    const el=document.getElementById(`ps-${id}`);
    if (!el) continue;
    el.className='ps-entry'+(p.isFrozen?' ps-frozen':p.isEscaped?' ps-escaped':'');
  }
}

function updateAltarSlots(count) {
  for(let i=0;i<TARGET_C;i++){
    const s=document.getElementById(`cs${i}`);
    if(!s) continue;
    s.textContent = i<count?'🕯':'○';
    s.classList.toggle('lit',i<count);
  }
}

function logEvent(msg) {
  const log=document.getElementById('event-log');
  if(!log) return;
  const d=document.createElement('div');
  d.className='log-entry';
  d.textContent=msg;
  log.appendChild(d);
  setTimeout(()=>d.remove(),4000);
  while(log.children.length>5) log.firstChild.remove();
}

function setContextHint(msg) {
  const el=document.getElementById('ctx-hint');
  if(!el) return;
  if(msg){ el.textContent=msg; el.classList.remove('hidden'); }
  else    el.classList.add('hidden');
}

function showThawBar(visible) {
  document.getElementById('thaw-bar-wrap')?.classList.toggle('hidden',!visible);
}
function updateThawBar(prog) {
  const b=document.getElementById('thaw-bar');
  if(b) b.style.width=(prog*100)+'%';
}

function showResult(humansWin) {
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('result-icon').textContent  = humansWin?'🎉':'💀';
  document.getElementById('result-title').textContent = humansWin?'You Escaped!':'The Ghost Wins';
  document.getElementById('result-sub').textContent   = humansWin
    ? 'The survivors escaped into the night…'
    : 'Darkness consumes all who wander here.';
  showOverlay('overlay-result');
}

// ═══════════════════════════════════════════════════════════════════════════
//  PHASER INIT
// ═══════════════════════════════════════════════════════════════════════════
const config = {
  type:   Phaser.AUTO,
  width:  window.innerWidth,
  height: window.innerHeight,
  parent: 'game-container',
  backgroundColor: '#08050f',
  physics: {
    default: 'arcade',
    arcade:  { gravity:{ y:0 }, debug: false },
  },
  scene: [BootScene, GameScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

const game = new Phaser.Game(config);
