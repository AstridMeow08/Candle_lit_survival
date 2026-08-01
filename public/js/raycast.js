/**
 * raycast.js
 * 2-D visibility polygon raycaster for tile-based maps.
 * Pre-computes wall segments from MAP_DATA; exposes:
 *   computeConePoly(ox,oy, dir, coneAngle, maxDist) → [{x,y}…]
 *   computeCirclePoly(ox,oy, maxDist, rays)         → [{x,y}…]
 *   hasLOS(ox,oy, tx,ty)                            → boolean
 */
class RaycastSystem {
  constructor(mapData, tileSize) {
    this.mapData  = mapData;
    this.tileSize = tileSize;
    this.rows     = mapData.length;
    this.cols     = mapData[0].length;
    this.segments = this._buildSegments();
    this.endpoints= this._uniqueEndpoints();
  }

  // ── Segment builder ────────────────────────────────────────────────
  _buildSegments() {
    const T = this.tileSize, segs = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.mapData[r][c] !== 2) continue;
        const x1=c*T, y1=r*T, x2=x1+T, y2=y1+T;
        const adj = (dr,dc) => {
          const nr=r+dr, nc=c+dc;
          return nr<0||nc<0||nr>=this.rows||nc>=this.cols || this.mapData[nr][nc]!==2;
        };
        if (adj(-1,0)) segs.push([x1,y1,x2,y1]); // top
        if (adj( 1,0)) segs.push([x1,y2,x2,y2]); // bottom
        if (adj(0,-1)) segs.push([x1,y1,x1,y2]); // left
        if (adj(0, 1)) segs.push([x2,y1,x2,y2]); // right
      }
    }
    return segs;
  }

  _uniqueEndpoints() {
    const m = new Map();
    for (const [x1,y1,x2,y2] of this.segments) {
      m.set(`${x1},${y1}`, {x:x1,y:y1});
      m.set(`${x2},${y2}`, {x:x2,y:y2});
    }
    return [...m.values()];
  }

  // ── Ray-segment intersection (returns t≥0 along ray, or -1) ───────
  _hit(ox, oy, dx, dy, x1, y1, x2, y2) {
    const ex=x2-x1, ey=y2-y1;
    const D = dx*ey - dy*ex;
    if (Math.abs(D)<1e-10) return -1;
    const fx=x1-ox, fy=y1-oy;
    const t = (fx*ey - fy*ex) / D;
    const u = (fx*dy - fy*dx) / D;
    return (t>=0 && u>=0 && u<=1) ? t : -1;
  }

  // ── Cast single ray, return distance ──────────────────────────────
  _cast(ox, oy, angle, maxDist) {
    const dx=Math.cos(angle), dy=Math.sin(angle);
    let min=maxDist;
    for (const s of this.segments) {
      const t = this._hit(ox,oy,dx,dy,s[0],s[1],s[2],s[3]);
      if (t>=0 && t<min) min=t;
    }
    return { x: ox+dx*min, y: oy+dy*min, dist: min };
  }

  // ── Visibility cone polygon ────────────────────────────────────────
  computeConePoly(ox, oy, dir, coneAngle, maxDist) {
    const half = coneAngle/2;
    const angles = [];

    // Rays toward visible endpoints
    for (const pt of this.endpoints) {
      const a = Math.atan2(pt.y-oy, pt.x-ox);
      let d = a-dir;
      while(d> Math.PI) d-=2*Math.PI;
      while(d<-Math.PI) d+=2*Math.PI;
      if (Math.abs(d) <= half+0.06) {
        angles.push(a-0.0001, a, a+0.0001);
      }
    }
    // Cone boundaries
    angles.push(dir-half, dir+half);
    // Uniform fill (60 rays)
    for (let i=0;i<=60;i++) angles.push(dir-half+(i/60)*coneAngle);

    // Filter & sort relative to the cone direction to avoid wrap-around artifacts
    const filtered = angles.filter(a=>{
      let d=a-dir;
      while(d> Math.PI) d-=2*Math.PI;
      while(d<-Math.PI) d+=2*Math.PI;
      return Math.abs(d)<=half+0.01;
    }).sort((a,b)=>{
      let da = a - dir;
      while(da > Math.PI) da -= 2*Math.PI;
      while(da < -Math.PI) da += 2*Math.PI;
      let db = b - dir;
      while(db > Math.PI) db -= 2*Math.PI;
      while(db < -Math.PI) db += 2*Math.PI;
      return da - db;
    });

    // Build polygon: origin + arc
    const poly = [{x:ox,y:oy}];
    for (const a of filtered) poly.push(this._cast(ox,oy,a,maxDist));
    return poly;
  }

  // ── Full-circle polygon ────────────────────────────────────────────
  computeCirclePoly(ox, oy, maxDist, rays=48) {
    const poly = [{x:ox,y:oy}];
    for (let i=0;i<=rays;i++) {
      const a=(i/rays)*Math.PI*2;
      poly.push(this._cast(ox,oy,a,maxDist));
    }
    return poly;
  }

  // ── Line-of-sight check ────────────────────────────────────────────
  hasLOS(ox, oy, tx, ty) {
    const dist=Math.hypot(tx-ox,ty-oy);
    if (dist<1) return true;
    const r = this._cast(ox,oy,Math.atan2(ty-oy,tx-ox),dist+2);
    return r.dist >= dist-2;
  }
}
