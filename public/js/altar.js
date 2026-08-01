/**
 * altar.js  —  Altar deposit zone + candle-slot visualisation.
 */
class Altar {
  constructor(scene, x, y, targetCount) {
    this.scene   = scene;
    this.cx      = x;
    this.cy      = y;
    this.target  = targetCount;
    this.count   = 0;           // deposited candles
    this.radius  = 72;          // deposit trigger radius
    this._t      = 0;           // time accumulator for animation

    // Base sprite
    this.sprite  = scene.add.sprite(x, y, 'altar').setDepth(2).setAlpha(0.95);

    // Per-slot candle sprites (up to 3)
    this._flames = [];
    const angles = [-Math.PI/3, 0, Math.PI/3];   // 3 positions around centre
    for (let i=0; i<targetCount; i++) {
      const a  = angles[i];
      const r  = 32;
      const fx = x + Math.cos(a)*r;
      const fy = y + Math.sin(a)*r - 10;
      const c  = scene.add.sprite(fx, fy, 'candle').setDepth(3).setAlpha(0.25).setScale(0.7);
      this._flames.push(c);
    }

    // Zone ring gfx (drawn once)
    this.zoneGfx = scene.add.graphics().setDepth(2);
    this._drawZone();

    // Particle-style glow (tween on each lit candle)
    this.glowGfx = scene.add.graphics().setDepth(3);
  }

  _drawZone() {
    const g = this.zoneGfx;
    g.lineStyle(1, 0xaa7722, 0.35);
    g.strokeCircle(this.cx, this.cy, this.radius);
    // Dashed feel with dots
    for (let i=0; i<24; i++) {
      const a = (i/24)*Math.PI*2;
      g.fillStyle(0xaa7722, 0.3);
      g.fillCircle(this.cx+Math.cos(a)*this.radius, this.cy+Math.sin(a)*this.radius, 2);
    }
  }

  deposit() {
    if (this.count >= this.target) return;
    const f = this._flames[this.count];
    if (f) {
      f.setAlpha(1);
      this.scene.tweens.add({ targets:f, scaleX:0.8, scaleY:0.8,
        yoyo:true, repeat:-1, duration:700, ease:'Sine.easeInOut' });
    }
    this.count++;
    return this.count;
  }

  inZone(px, py) {
    return Math.hypot(px - this.cx, py - this.cy) < this.radius;
  }

  update(delta) {
    this._t += delta/1000;
    // Gentle pulsing aura grows with each candle
    const g = this.glowGfx;
    g.clear();
    if (this.count > 0) {
      const r  = 38 + this.count*14;
      const a  = 0.04 + this.count*0.025 + 0.02*Math.sin(this._t*2);
      g.fillStyle(0xff8800, a);
      g.fillCircle(this.cx, this.cy, r);
    }
    // Altar sprite gentle rotation
    this.sprite.setAngle(this._t * 3);
  }

  destroy() {
    this.sprite.destroy();
    this._flames.forEach(f => f.destroy());
    this.zoneGfx.destroy();
    this.glowGfx.destroy();
  }
}
