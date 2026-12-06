import { useEffect, useRef } from "react";

interface CursorSwarmCanvasProps {
  reducedMotion: boolean;
}

interface SwarmParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  role: 0 | 1 | 2; // 0 = HOLOFORGE, 1 = Made by Arnav, 2 = scattered monochrome HUD
  birthSec: number;
  lockSec: number;
  scale: number;
  spriteIdx: number;
  angle: number;
  orbitPhase: number;
  orbitSpeed: number;
  rectIdx: number;
  perimeterT: number;
}

interface Shockwave {
  x: number;
  y: number;
  startSec: number;
  durationSec: number;
  maxRadius: number;
  opacity: number;
}

export interface ScatteredRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const TOTAL_CURSORS = 3600;
const TITLE_COUNT = 2000;
const SCRIPT_COUNT = 850;
const RIBBON_TRAIL_COUNT = 480;
const TRAIL_POINTS = 16;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pure achromatic white / pearl / platinum / zinc pointer sprites (Zero AI colors). */
function buildCursorSprites(dpr: number): HTMLCanvasElement[] {
  const strokes = ["#ffffff", "#f4f4f5", "#d4d4d8", "#a1a1aa"];
  const logicalW = 13;
  const logicalH = 16;

  return strokes.map((stroke) => {
    const off = document.createElement("canvas");
    off.width = Math.round(logicalW * dpr);
    off.height = Math.round(logicalH * dpr);
    const c = off.getContext("2d");
    if (!c) return off;

    c.scale(dpr, dpr);
    c.beginPath();
    c.moveTo(1.6, 1.2);
    c.lineTo(10.8, 7.0);
    c.lineTo(6.5, 8.2);
    c.lineTo(4.4, 13.0);
    c.closePath();

    c.fillStyle = "#000000";
    c.fill();
    c.lineWidth = 1.15;
    c.lineJoin = "round";
    c.strokeStyle = stroke;
    c.stroke();
    return off;
  });
}

function sampleFontPoints(
  vw: number,
  vh: number,
  text: string,
  fontCss: string,
  centerX: number,
  centerY: number,
  targetCount: number,
  rand: () => number,
): Array<{ x: number; y: number; xNorm: number }> {
  const off = document.createElement("canvas");
  off.width = Math.max(320, Math.round(vw));
  off.height = Math.max(240, Math.round(vh));
  const ctx = off.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];

  ctx.clearRect(0, 0, off.width, off.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = fontCss;
  ctx.fillText(text, centerX, centerY);

  const metrics = ctx.measureText(text);
  const textWidth = Math.max(120, metrics.width);
  const minX = Math.max(0, Math.floor(centerX - textWidth * 0.56));
  const maxX = Math.min(off.width - 1, Math.ceil(centerX + textWidth * 0.56));
  const minY = Math.max(0, Math.floor(centerY - 115));
  const maxY = Math.min(off.height - 1, Math.ceil(centerY + 115));

  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const edgePts: Array<{ x: number; y: number; xNorm: number }> = [];
  const innerPts: Array<{ x: number; y: number; xNorm: number }> = [];

  const step = 2;
  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      const idx = (y * off.width + x) * 4 + 3;
      if (img[idx] > 102) {
        const leftA = x > 1 ? img[(y * off.width + (x - step)) * 4 + 3] : 0;
        const rightA =
          x + step < off.width ? img[(y * off.width + (x + step)) * 4 + 3] : 0;
        const upA = y > 1 ? img[((y - step) * off.width + x) * 4 + 3] : 0;
        const downA =
          y + step < off.height
            ? img[((y + step) * off.width + x) * 4 + 3]
            : 0;
        const isEdge = leftA < 85 || rightA < 85 || upA < 85 || downA < 85;
        const xNorm = Math.min(
          1,
          Math.max(0, (x - (centerX - textWidth * 0.5)) / textWidth),
        );

        if (isEdge) {
          edgePts.push({ x, y, xNorm });
        } else {
          innerPts.push({ x, y, xNorm });
        }
      }
    }
  }

  const shuffle = <T,>(arr: T[]): T[] => {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  shuffle(edgePts);
  shuffle(innerPts);

  const combined = [
    ...edgePts.slice(0, Math.floor(targetCount * 0.82)),
    ...innerPts,
  ];
  if (combined.length === 0) {
    return Array.from({ length: targetCount }, (_, i) => ({
      x: centerX + (i / targetCount - 0.5) * vw * 0.5,
      y: centerY,
      xNorm: i / targetCount,
    }));
  }

  const out: Array<{ x: number; y: number; xNorm: number }> = [];
  for (let i = 0; i < targetCount; i += 1) {
    const src = combined[i % combined.length];
    out.push({
      x: src.x + (rand() - 0.5) * 0.9,
      y: src.y + (rand() - 0.5) * 0.9,
      xNorm: src.xNorm,
    });
  }
  return out;
}

/**
 * Staggered asymmetric layout slots framing center typography in open black space.
 */
export function getScatteredSurroundingRects(
  vw: number,
  vh: number,
): ScatteredRect[] {
  const wide = vw >= 1280;
  return [
    // 0: Upper-left offset SHADER // SOURCE block
    {
      x: Math.round(wide ? vw * 0.04 : 16),
      y: Math.round(vh * 0.062),
      w: wide ? 252 : 210,
      h: wide ? 140 : 120,
    },
    // 1: Upper-center-right GPU spec chip
    {
      x: Math.round(vw - (wide ? 216 : 190) - (wide ? vw * 0.19 : 24)),
      y: Math.round(vh * 0.048),
      w: wide ? 216 : 190,
      h: 64,
    },
    // 2: Mid-left monochrome sine & trajectory counter
    {
      x: Math.round(wide ? vw * 0.025 : 14),
      y: Math.round(vh * 0.365),
      w: wide ? 154 : 128,
      h: 90,
    },
    // 3: Mid-right tall monochrome spectrum bars
    {
      x: Math.round(vw - (wide ? 168 : 134) - (wide ? vw * 0.025 : 14)),
      y: Math.round(vh * 0.305),
      w: wide ? 168 : 134,
      h: wide ? 202 : 176,
    },
    // 4: Lower-left staggered kernel log
    {
      x: Math.round(wide ? vw * 0.065 : 18),
      y: Math.round(vh - 126 - (wide ? vh * 0.125 : vh * 0.105)),
      w: wide ? 250 : 210,
      h: 126,
    },
    // 5: Bottom-left-center loose hex register chip
    {
      x: Math.round(wide ? vw * 0.28 : vw * 0.275),
      y: Math.round(vh - 42 - vh * 0.044),
      w: wide ? 228 : 196,
      h: 42,
    },
    // 6: Lower-right diagonal azimuth compass & NACA curve
    {
      x: Math.round(vw - (wide ? 254 : 208) - (wide ? vw * 0.052 : 18)),
      y: Math.round(vh - 134 - vh * 0.084),
      w: wide ? 254 : 208,
      h: 134,
    },
  ];
}

function pointOnRectPerimeter(
  rect: ScatteredRect,
  t: number,
): { x: number; y: number } {
  const norm = ((t % 1) + 1) % 1;
  const p = 2 * (rect.w + rect.h);
  let d = norm * p;
  if (d <= rect.w) return { x: rect.x + d, y: rect.y };
  d -= rect.w;
  if (d <= rect.h) return { x: rect.x + rect.w, y: rect.y + d };
  d -= rect.h;
  if (d <= rect.w) return { x: rect.x + rect.w - d, y: rect.y + rect.h };
  d -= rect.w;
  return { x: rect.x, y: rect.y + rect.h - d };
}

function samplePioneerCurve(
  u: number,
  vw: number,
  vh: number,
): { x: number; y: number } {
  const cx = vw * 0.5;
  const cy = vh * 0.47;
  const p0x = vw * 0.89;
  const p0y = vh * 0.85;
  const p1x = vw * 0.14;
  const p1y = vh * 0.22;
  const p2x = vw * 0.82;
  const p2y = vh * 0.69;

  const inv = 1 - u;
  const inv2 = inv * inv;
  const u2 = u * u;
  return {
    x:
      inv2 * inv * p0x +
      3 * inv2 * u * p1x +
      3 * inv * u2 * p2x +
      u2 * u * cx,
    y:
      inv2 * inv * p0y +
      3 * inv2 * u * p1y +
      3 * inv * u2 * p2y +
      u2 * u * cy,
  };
}

/**
 * 50-second glacial high-DPI canvas swarm:
 * 3,600 ultra-small pure-white pointers + monochrome silver trajectory paths.
 */
export function CursorSwarmCanvas({ reducedMotion }: CursorSwarmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) {
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const initAndRun = async (): Promise<void> => {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise<void>((r) => window.setTimeout(r, 600)),
        ]);
      } catch {
        // Fallback smoothly if fonts timeout
      }
      if (cancelled) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);

      const sprites = buildCursorSprites(dpr);
      const rand = mulberry32(0x50000001);

      const titleSize = Math.round(Math.min(vw * 0.084, 92));
      const scriptSize = Math.round(Math.min(vw * 0.072, 80));

      const titlePoints = sampleFontPoints(
        vw,
        vh,
        "HOLOFORGE",
        `800 ${titleSize}px "Syne", "Space Grotesk", sans-serif`,
        vw * 0.5,
        vh * 0.405,
        TITLE_COUNT,
        rand,
      );

      const scriptPoints = sampleFontPoints(
        vw,
        vh,
        "Made by Arnav",
        `400 ${scriptSize}px "Great Vibes", "Pinyon Script", cursive`,
        vw * 0.5,
        vh * 0.585,
        SCRIPT_COUNT,
        rand,
      );

      const scatteredRects = getScatteredSurroundingRects(vw, vh);
      const cx = vw * 0.5;
      const cy = vh * 0.47;

      const particles: SwarmParticle[] = [];
      const outerCount = TOTAL_CURSORS - TITLE_COUNT - SCRIPT_COUNT;

      // 50-second glacial cascade birth timeline (`1.8s` pioneer -> `8.0s..17.4s` cascade)
      const makeWaveBirth = (idx: number, total: number): number => {
        if (idx === 0) return 1.8;
        if (idx <= 3) return 8.0 + rand() * 0.6;
        if (idx <= 16) return 9.2 + rand() * 0.9;
        if (idx <= 64) return 10.7 + rand() * 1.1;
        if (idx <= 256) return 12.2 + rand() * 1.4;
        if (idx <= 1024) return 14.0 + rand() * 1.6;
        return 15.6 + (idx / total) * 2.0;
      };

      for (let i = 0; i < TOTAL_CURSORS; i += 1) {
        const isTitle = i < TITLE_COUNT;
        const isScript = !isTitle && i < TITLE_COUNT + SCRIPT_COUNT;
        const role: 0 | 1 | 2 = isTitle ? 0 : isScript ? 1 : 2;

        let tx = cx;
        let ty = cy;
        let lockSec = 25.0;
        let rectIdx = 0;
        let pT = 0;

        if (role === 0) {
          const pt = titlePoints[i % titlePoints.length];
          tx = pt.x;
          ty = pt.y;
          // Movement IV: Glacial H -> E forge from 24.5s -> 38.8s
          lockSec = 24.5 + pt.xNorm * 12.8 + rand() * 1.4;
        } else if (role === 1) {
          const si = (i - TITLE_COUNT) % scriptPoints.length;
          const pt = scriptPoints[si];
          tx = pt.x;
          ty = pt.y;
          // Movement V: Sweeping cursive Made by Arnav from 33.5s -> 44.6s
          lockSec = 33.5 + pt.xNorm * 10.2 + rand() * 0.9;
        } else {
          const ci = i - TITLE_COUNT - SCRIPT_COUNT;
          rectIdx = ci % scatteredRects.length;
          pT = ci / outerCount + rand() * 0.14;
          const onRect = pointOnRectPerimeter(scatteredRects[rectIdx], pT);
          tx = onRect.x;
          ty = onRect.y;
          // Movement III: Scattered modules drawn 15.6s -> 24.5s
          lockSec = 15.6 + rectIdx * 0.9 + rand() * 2.2;
        }

        const birthSec = makeWaveBirth(i, TOTAL_CURSORS);
        const startTheta = rand() * Math.PI * 2;
        const startDist = birthSec < 9.0 ? 5 : 22 + rand() * 130;

        const microScale =
          i === 0
            ? 0.86
            : role === 2
              ? 0.25 + rand() * 0.1
              : 0.18 + rand() * 0.11;

        particles.push({
          x: i === 0 ? vw * 0.89 : cx + Math.cos(startTheta) * startDist,
          y: i === 0 ? vh * 0.85 : cy + Math.sin(startTheta) * startDist,
          vx: Math.cos(startTheta) * (65 + rand() * 145),
          vy: Math.sin(startTheta) * (65 + rand() * 145),
          tx,
          ty,
          role,
          birthSec,
          lockSec,
          scale: microScale,
          spriteIdx: i === 0 ? 0 : Math.floor(rand() * sprites.length),
          angle: 0,
          orbitPhase: rand() * Math.PI * 2,
          orbitSpeed: (rand() > 0.5 ? 1 : -1) * (0.28 + rand() * 0.36),
          rectIdx,
          perimeterT: pT,
        });
      }

      const ribbonHistory = new Float32Array(
        RIBBON_TRAIL_COUNT * TRAIL_POINTS * 2,
      );
      const ribbonFilled = new Uint8Array(RIBBON_TRAIL_COUNT);
      const pioneerBreadcrumb: Array<{ x: number; y: number }> = [];

      const waves: Shockwave[] = [
        {
          x: cx,
          y: cy,
          startSec: 7.45,
          durationSec: 4.0,
          maxRadius: Math.min(vw, vh) * 0.48,
          opacity: 0.65,
        },
        {
          x: cx,
          y: cy,
          startSec: 9.2,
          durationSec: 4.4,
          maxRadius: Math.min(vw, vh) * 0.66,
          opacity: 0.42,
        },
        {
          x: cx,
          y: cy,
          startSec: 11.4,
          durationSec: 4.8,
          maxRadius: Math.min(vw, vh) * 0.84,
          opacity: 0.26,
        },
      ];

      let lastTs = performance.now();
      const startTs = lastTs;
      let trailTick = 0;

      const frame = (now: number): void => {
        if (cancelled) return;
        const dt = Math.min(0.04, Math.max(0.004, (now - lastTs) / 1000));
        lastTs = now;
        const tSec = (now - startTs) / 1000;
        trailTick += 1;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);

        // Movement I: Persistent hairline pure-white Pioneer trail (`1.8s -> 28.0s`)
        if (tSec >= 1.8 && tSec < 28.0 && pioneerBreadcrumb.length > 1) {
          const pathAlpha =
            tSec < 18.0 ? 0.38 : Math.max(0, 0.38 * (1 - (tSec - 18.0) / 10.0));
          if (pathAlpha > 0.01) {
            ctx.beginPath();
            ctx.moveTo(pioneerBreadcrumb[0].x, pioneerBreadcrumb[0].y);
            for (let k = 1; k < pioneerBreadcrumb.length; k += 1) {
              ctx.lineTo(pioneerBreadcrumb[k].x, pioneerBreadcrumb[k].y);
            }
            ctx.strokeStyle = `rgba(255, 255, 255, ${pathAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        // Movement III: Monochrome architectural dashed routing lines connecting Center -> Scattered Nodes
        if (vw >= 768 && tSec >= 14.5) {
          const webIn = Math.min(1, (tSec - 14.5) / 3.8);
          const webOut = tSec > 48.0 ? Math.max(0, 1 - (tSec - 48.0) / 1.8) : 1;
          const webAlpha = webIn * webOut;
          if (webAlpha > 0.01) {
            ctx.save();
            ctx.strokeStyle = `rgba(255, 255, 255, ${(webAlpha * 0.14).toFixed(3)})`;
            ctx.lineWidth = 0.75;
            ctx.setLineDash([3, 7]);
            ctx.lineDashOffset = -tSec * 14;

            for (let rIdx = 0; rIdx < scatteredRects.length; rIdx += 1) {
              const r = scatteredRects[rIdx];
              const rx = r.x + r.w * 0.5;
              const ry = r.y + r.h * 0.5;
              const midX = (cx + rx) * 0.5 + (rIdx % 2 === 0 ? -54 : 54);
              const midY = (cy + ry) * 0.5 + (rIdx % 2 === 0 ? 34 : -34);
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.quadraticCurveTo(midX, midY, rx, ry);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Monochrome optical click ripples
        for (let w = 0; w < waves.length; w += 1) {
          const wave = waves[w];
          if (tSec < wave.startSec || tSec > wave.startSec + wave.durationSec)
            continue;
          const p = (tSec - wave.startSec) / wave.durationSec;
          const eased = 1 - Math.pow(1 - p, 2.2);
          const radius = Math.max(2, eased * wave.maxRadius);
          ctx.beginPath();
          ctx.arc(wave.x, wave.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
          ctx.lineWidth = Math.max(0.45, (1 - p) * 1.4);
          ctx.globalAlpha = (1 - p) * wave.opacity;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        const isReleasing = tSec > 48.4;

        // Faint monochrome constellation mesh linking wave leaders (`8.2s -> 25.0s`)
        if (tSec >= 8.2 && tSec <= 25.0) {
          const linkAlpha =
            tSec < 12.0
              ? (tSec - 8.2) / 3.8
              : Math.max(0, 1 - (tSec - 20.0) / 5.0);
          if (linkAlpha > 0.01) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${(linkAlpha * 0.1).toFixed(3)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            for (let a = 0; a < 48; a += 1) {
              const pA = particles[a];
              const pB = particles[(a + 9) % 48];
              if (tSec < pA.birthSec || tSec < pB.birthSec) continue;
              ctx.moveTo(pA.x, pA.y);
              ctx.lineTo(pB.x, pB.y);
            }
            ctx.stroke();
          }
        }

        // 3,600 Micro White Cursors + Monochrome Ribbon & Velocity Trails
        for (let i = 0; i < TOTAL_CURSORS; i += 1) {
          const p = particles[i];
          if (tSec < p.birthSec) continue;

          const prevX = p.x;
          const prevY = p.y;

          if (i === 0 && tSec < 7.45) {
            // Movement I: Glacial 5.3s solo S-curve across pitch black void
            const u = Math.min(1, Math.max(0, (tSec - 1.8) / 5.35));
            const ease =
              u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
            const pos = samplePioneerCurve(ease, vw, vh);
            p.x = pos.x;
            p.y = pos.y;
            p.angle = Math.atan2(p.y - prevY, p.x - prevX) + 0.45;
            if (trailTick % 2 === 0 && pioneerBreadcrumb.length < 320) {
              pioneerBreadcrumb.push({ x: p.x, y: p.y });
            }
          } else if (isReleasing) {
            const dx = p.x - cx;
            const dy = p.y - cy;
            const dist = Math.max(10, Math.hypot(dx, dy));
            p.vx += (dx / dist) * 520 * dt;
            p.vy += (dy / dist) * 520 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          } else if (tSec < p.lockSec) {
            // Slow gravitational orbital flow carving silvery trajectory paths
            const orbitTheta = p.orbitPhase + tSec * p.orbitSpeed;
            const swirlRadius =
              p.role === 2
                ? Math.min(vw, vh) * 0.46
                : Math.min(vw, vh) * (0.14 + (i % 27) * 0.012);
            const goalX = cx + Math.cos(orbitTheta) * swirlRadius;
            const goalY = cy + Math.sin(orbitTheta) * swirlRadius * 0.56;
            p.vx += (goalX - p.x) * 1.45 * dt;
            p.vy += (goalY - p.y) * 1.45 * dt;
            p.vx *= 0.945;
            p.vy *= 0.945;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.angle = Math.atan2(p.vy, p.vx) * 0.2;
          } else if (p.role === 2 && vw >= 768) {
            // Outer white pointers slowly ride around scattered node hairlines
            p.perimeterT += dt * 0.035;
            const targetPt = pointOnRectPerimeter(
              scatteredRects[p.rectIdx],
              p.perimeterT,
            );
            p.vx += (targetPt.x - p.x) * 6.5 * dt;
            p.vy += (targetPt.y - p.y) * 6.5 * dt;
            p.vx *= 0.82;
            p.vy *= 0.82;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.angle *= 0.85;
          } else {
            // Movements IV & V: Unhurried critically damped lock onto typography pixels
            const lockElapsed = tSec - p.lockSec;
            const springStiff = Math.min(18, 3.2 + lockElapsed * 4.5);
            const microDriftX = Math.sin(tSec * 1.1 + i * 0.7) * 0.55;
            const microDriftY = Math.cos(tSec * 1.0 + i * 0.9) * 0.55;
            p.vx += (p.tx + microDriftX - p.x) * springStiff * dt;
            p.vy += (p.ty + microDriftY - p.y) * springStiff * dt;
            p.vx *= 0.8;
            p.vy *= 0.8;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.angle *= 0.84;
          }

          if (p.role === 2 && vw < 768) continue;

          if (i < RIBBON_TRAIL_COUNT && trailTick % 2 === 0) {
            const base = i * TRAIL_POINTS * 2;
            const filled = ribbonFilled[i];
            if (filled < TRAIL_POINTS) {
              ribbonHistory[base + filled * 2] = p.x;
              ribbonHistory[base + filled * 2 + 1] = p.y;
              ribbonFilled[i] = filled + 1;
            } else {
              ribbonHistory.copyWithin(base, base + 2, base + TRAIL_POINTS * 2);
              ribbonHistory[base + (TRAIL_POINTS - 1) * 2] = p.x;
              ribbonHistory[base + (TRAIL_POINTS - 1) * 2 + 1] = p.y;
            }
          }

          const alphaFadeIn = Math.min(1, (tSec - p.birthSec) / 0.55);
          const alphaRelease = isReleasing
            ? Math.max(0, 1 - (tSec - 48.4) / 1.45)
            : 1;
          const alpha = alphaFadeIn * alphaRelease;
          if (alpha <= 0.02) continue;

          // Silver-white multi-point trajectory ribbons on stream leaders
          if (i < RIBBON_TRAIL_COUNT && ribbonFilled[i] > 2) {
            const base = i * TRAIL_POINTS * 2;
            const len = ribbonFilled[i];
            const firstX = ribbonHistory[base];
            const firstY = ribbonHistory[base + 1];
            const spanDist = Math.hypot(p.x - firstX, p.y - firstY);

            if (spanDist > 5) {
              ctx.beginPath();
              ctx.moveTo(firstX, firstY);
              for (let k = 1; k < len; k += 1) {
                ctx.lineTo(
                  ribbonHistory[base + k * 2],
                  ribbonHistory[base + k * 2 + 1],
                );
              }
              ctx.strokeStyle = `rgba(255, 255, 255, ${(0.18 * alpha).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.4, p.scale * 1.4);
              ctx.stroke();
            }
          } else {
            // Directional pure-white velocity streak behind every flying micro-cursor
            const speed = Math.hypot(p.vx, p.vy);
            if (speed > 35) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x - p.vx * 0.065, p.y - p.vy * 0.065);
              ctx.strokeStyle = `rgba(255, 255, 255, ${(
                Math.min(0.24, speed / 780) * alpha
              ).toFixed(3)})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }

          const activeScale =
            i === 0 && tSec > 8.0
              ? Math.max(0.28, 0.86 - (tSec - 8.0) * 0.25)
              : p.scale;

          const sprite = sprites[p.spriteIdx];
          const w = 13 * activeScale;
          const h = 16 * activeScale;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          if (Math.abs(p.angle) > 0.01) {
            ctx.rotate(p.angle);
          }
          ctx.drawImage(sprite, -1.6 * activeScale, -1.2 * activeScale, w, h);
          ctx.restore();
        }

        rafId = requestAnimationFrame(frame);
      };

      rafId = requestAnimationFrame(frame);
    };

    void initAndRun();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-swarm-count={TOTAL_CURSORS}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
