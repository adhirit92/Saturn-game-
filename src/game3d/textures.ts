import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Fast deterministic hash for seamless procedural texture generation
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * High-res procedural banded Saturn globe map (SRGBColorSpace) with turbulent zonal jets,
 * storm ovals, polar darkening, and subtle golden-amber haze contrast.
 */
export function createSaturnGlobeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, '#4f565c'); // Cool polar twilight cap (hexagon region)
  grad.addColorStop(0.08, '#8d826e');
  grad.addColorStop(0.16, '#c8ad82');
  grad.addColorStop(0.26, '#e7d2a8');
  grad.addColorStop(0.35, '#c49359');
  grad.addColorStop(0.42, '#dca96d');
  grad.addColorStop(0.5, '#f2e0ba');
  grad.addColorStop(0.59, '#d6a56a');
  grad.addColorStop(0.68, '#a67443');
  grad.addColorStop(0.77, '#c79f72');
  grad.addColorStop(0.87, '#b99f79');
  grad.addColorStop(0.95, '#736c62');
  grad.addColorStop(1.0, '#4b4946');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Fine layered zonal jet bands
  for (let i = 0; i < 96; i++) {
    const y = (i / 96) * H;
    const h = 1.5 + (hash2(i, 3) * 6.5);
    const bright = hash2(i, 7) > 0.48;
    const alpha = 0.05 + hash2(i, 11) * 0.14;
    ctx.fillStyle = bright
      ? `rgba(255, 245, 222, ${alpha})`
      : `rgba(82, 48, 22, ${alpha})`;
    ctx.fillRect(0, y, W, h);
  }

  // Turbulent sinusoidal atmospheric shear waves (wrapping seamlessly horizontally)
  for (let i = 0; i < 36; i++) {
    const baseY = 38 + (i / 36) * (H - 76);
    const amp = 2 + hash2(i, 21) * 7;
    const freq = 2 + Math.floor(hash2(i, 29) * 5);
    const phase = hash2(i, 37) * Math.PI * 2;
    ctx.strokeStyle =
      i % 2 === 0
        ? `rgba(255, 246, 226, ${0.08 + hash2(i, 41) * 0.1})`
        : `rgba(110, 68, 34, ${0.08 + hash2(i, 43) * 0.1})`;
    ctx.lineWidth = 1.5 + hash2(i, 47) * 3.5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const t = (x / W) * Math.PI * 2;
      const yy = baseY + Math.sin(t * freq + phase) * amp + Math.cos(t * (freq * 2) - phase) * (amp * 0.35);
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Subtle cream storm ovals & wake eddies
  const ovals = [
    { x: 260, y: 175, rx: 38, ry: 12, color: 'rgba(252, 242, 220, 0.24)' },
    { x: 640, y: 265, rx: 48, ry: 14, color: 'rgba(246, 228, 192, 0.2)' },
    { x: 820, y: 315, rx: 28, ry: 9, color: 'rgba(148, 92, 48, 0.22)' },
    { x: 430, y: 350, rx: 34, ry: 10, color: 'rgba(255, 242, 212, 0.18)' },
  ];
  for (const ov of ovals) {
    const g = ctx.createRadialGradient(ov.x, ov.y, 2, ov.x, ov.y, ov.rx);
    g.addColorStop(0, ov.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(ov.x, ov.y);
    ctx.scale(1, ov.ry / ov.rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, ov.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Faint shadow cast onto lower-equator latitudes by Saturn's own rings
  const shadowGrad = ctx.createLinearGradient(0, H * 0.56, 0, H * 0.69);
  shadowGrad.addColorStop(0, 'rgba(18, 14, 12, 0)');
  shadowGrad.addColorStop(0.35, 'rgba(18, 14, 12, 0.22)');
  shadowGrad.addColorStop(0.65, 'rgba(18, 14, 12, 0.18)');
  shadowGrad.addColorStop(1, 'rgba(18, 14, 12, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, H * 0.56, W, H * 0.13);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * High-res radial Saturn Ring texture with realistic icy ringlets, Cassini Division,
 * Encke gap, and narrow outer F-ring.
 */
export function createSaturnRingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const [canvas, ctx] = makeCanvas(W, 32);
  ctx.clearRect(0, 0, W, 32);

  for (let x = 0; x < W; x++) {
    const t = x / W; // 0 = inner edge, 1 = outer edge
    let alpha = 0;
    let r = 225;
    let g = 205;
    let b = 172;

    if (t > 0.03 && t < 0.21) {
      // Inner dusty C ring (crepe veil)
      alpha = 0.2 + 0.14 * Math.sin(t * 210) + 0.06 * Math.cos(t * 90);
      r = 158;
      g = 148;
      b = 136;
    } else if (t >= 0.21 && t < 0.595) {
      // Dense luminous B ring with fine icy ringlets
      const ripple = 0.14 * Math.sin(t * 290) + 0.09 * Math.cos(t * 640);
      alpha = 0.72 + ripple;
      const warm = 0.5 + 0.5 * Math.sin(t * 85);
      r = Math.round(224 + warm * 24);
      g = Math.round(198 + warm * 24);
      b = Math.round(160 + warm * 22);
    } else if (t >= 0.595 && t < 0.665) {
      // Crisp Cassini Division gap
      alpha = 0.03;
    } else if (t >= 0.665 && t < 0.91) {
      // Outer A ring with Encke & Keeler gaps
      const ripple = 0.12 * Math.sin(t * 360) + 0.07 * Math.cos(t * 720);
      alpha = 0.54 + ripple;
      r = 212;
      g = 198;
      b = 178;
      if (t > 0.845 && t < 0.865) alpha = 0.05; // Encke gap
      if (t > 0.902 && t < 0.908) alpha = 0.09; // Keeler gap
    } else if (t > 0.94 && t < 0.958) {
      // Thin luminous F ring
      alpha = 0.42;
      r = 240;
      g = 226;
      b = 200;
    }

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
    ctx.fillRect(x, 0, 1, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Tileable swirling organic cloud / fluid albedo, bump, and roughness maps (zero harsh straight stripes).
 */
export function createSurfaceTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const S = 512;
  const [albedoCanvas, aCtx] = makeCanvas(S, S);
  const [bumpCanvas, bCtx] = makeCanvas(S, S);
  const [roughCanvas, rCtx] = makeCanvas(S, S);

  aCtx.fillStyle = '#c8c4bc';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#d2d2d2';
  rCtx.fillRect(0, 0, S, S);

  // Seamless wrapping soft billowing cloud puffs / fluid cells
  for (let i = 0; i < 190; i++) {
    const cx = hash2(i, 1.3) * S;
    const cy = hash2(i, 2.7) * S;
    const rx = 28 + hash2(i, 4.1) * 76;
    const ry = 18 + hash2(i, 5.9) * 52;
    const isLight = hash2(i, 7.7) > 0.44;
    const alpha = 0.08 + hash2(i, 9.3) * 0.14;

    // Tile across edges so wrapping is seamless
    for (let ox = -S; ox <= S; ox += S) {
      for (let oy = -S; oy <= S; oy += S) {
        const px = cx + ox;
        const py = cy + oy;
        if (px + rx < 0 || px - rx > S || py + ry < 0 || py - ry > S) continue;

        aCtx.save();
        aCtx.translate(px, py);
        aCtx.scale(1, ry / rx);
        const ag = aCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
        if (isLight) {
          ag.addColorStop(0, `rgba(255, 250, 240, ${alpha})`);
          ag.addColorStop(1, 'rgba(255, 250, 240, 0)');
        } else {
          ag.addColorStop(0, `rgba(68, 64, 58, ${alpha * 1.15})`);
          ag.addColorStop(1, 'rgba(68, 64, 58, 0)');
        }
        aCtx.fillStyle = ag;
        aCtx.beginPath();
        aCtx.arc(0, 0, rx, 0, Math.PI * 2);
        aCtx.fill();
        aCtx.restore();

        bCtx.save();
        bCtx.translate(px, py);
        bCtx.scale(1, ry / rx);
        const bg = bCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
        bg.addColorStop(0, isLight ? `rgba(235, 235, 235, ${alpha * 1.4})` : `rgba(38, 38, 38, ${alpha * 1.3})`);
        bg.addColorStop(1, 'rgba(128, 128, 128, 0)');
        bCtx.fillStyle = bg;
        bCtx.beginPath();
        bCtx.arc(0, 0, rx, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();

        rCtx.save();
        rCtx.translate(px, py);
        rCtx.scale(1, ry / rx);
        const rg = rCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
        rg.addColorStop(0, isLight ? `rgba(180, 180, 180, ${alpha})` : `rgba(245, 245, 245, ${alpha})`);
        rg.addColorStop(1, 'rgba(210, 210, 210, 0)');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(0, 0, rx, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.restore();
      }
    }
  }

  // Soft broad atmospheric mist currents (zero hard ribbon edges)
  for (let i = 0; i < 24; i++) {
    const baseX = (i / 24) * S;
    const amp = 18 + hash2(i, 12.1) * 34;
    const freq = 1 + Math.floor(hash2(i, 15.7) * 2);
    const phase = hash2(i, 19.3) * Math.PI * 2;
    const strokeCol = i % 2 === 0 ? 'rgba(255,248,236,0.045)' : 'rgba(62,56,48,0.04)';
    aCtx.strokeStyle = strokeCol;
    aCtx.lineWidth = 22 + hash2(i, 22.9) * 28;
    aCtx.lineCap = 'round';
    aCtx.beginPath();
    for (let y = 0; y <= S; y += 24) {
      const t = (y / S) * Math.PI * 2;
      const xx = baseX + Math.sin(t * freq + phase) * amp;
      if (y === 0) aCtx.moveTo(xx, y);
      else aCtx.lineTo(xx, y);
    }
    aCtx.stroke();
  }

  const setup = (canvas: HTMLCanvasElement, isSrgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 5);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  return {
    map: setup(albedoCanvas, true),
    bumpMap: setup(bumpCanvas, false),
    roughnessMap: setup(roughCanvas, false),
  };
}

/**
 * Aerospace hull brushed titanium panel albedo + bump textures for Aurelia-7.
 */
export function createBrushedMetalTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 256;
  const [aCanvas, aCtx] = makeCanvas(S, S);
  const [bCanvas, bCtx] = makeCanvas(S, S);

  aCtx.fillStyle = '#e5dfd1';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, S, S);

  // Subtle brushed metal micro-grain
  for (let y = 0; y < S; y++) {
    const v = 108 + Math.round(Math.sin(y * 1.9) * 14 + hash2(y, 5) * 20);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(0, y, S, 1);

    const tone = 216 + Math.round(hash2(y, 9) * 22);
    aCtx.fillStyle = `rgba(${tone},${tone - 4},${tone - 12},0.28)`;
    aCtx.fillRect(0, y, S, 1);
  }

  // Engineered hull seam lines & tiny rivets
  aCtx.strokeStyle = 'rgba(72, 74, 82, 0.35)';
  aCtx.lineWidth = 1.5;
  bCtx.strokeStyle = 'rgba(28, 28, 28, 0.7)';
  bCtx.lineWidth = 2;

  for (let y = 32; y < S; y += 64) {
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(S, y);
    aCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(S, y);
    bCtx.stroke();
  }
  for (let x = 64; x < S; x += 64) {
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    aCtx.lineTo(x, S);
    aCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, S);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Soft radial gradient texture for contact shadows, thruster glow halos, beacons & particles.
 */
export function createRadialGlowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,250,238,0.8)');
  grad.addColorStop(0.55, 'rgba(255,236,195,0.22)');
  grad.addColorStop(1.0, 'rgba(255,220,160,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
