import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const outDir = path.resolve(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function distToPolygonEdge(px, py, poly) {
  let minD = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distToSegment(px, py, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
    if (d < minD) minD = d;
  }
  return minD;
}

function generateGalaxyIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.72 : 0.88;
  const mapX = (nx) => 0.5 + (nx - 0.5) * scale;
  const mapY = (ny) => 0.5 + (ny - 0.5) * scale;

  // Brand emblem geometry in normalized [0..1] space (matching Navbar SVG)
  const shieldPoly = [
    [0.5, 0.14],
    [0.82, 0.27],
    [0.82, 0.52],
    [0.77, 0.68],
    [0.67, 0.80],
    [0.5, 0.88],
    [0.33, 0.80],
    [0.23, 0.68],
    [0.18, 0.52],
    [0.18, 0.27],
  ].map(([x, y]) => [mapX(x), mapY(y)]);

  const starPoly = [];
  const cx = 0.5;
  const cy = 0.5;
  const outerR = 0.2 * scale;
  const innerR = 0.082 * scale;
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    starPoly.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }

  const samples = 3;
  const radius = maskable ? 0 : size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rAcc = 0, gAcc = 0, bAcc = 0, aAcc = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;

          // Rounded square clip when not maskable
          let inBg = true;
          if (!maskable && radius > 0) {
            const dx = Math.max(radius - px, 0, px - (size - radius));
            const dy = Math.max(radius - py, 0, py - (size - radius));
            if (Math.hypot(dx, dy) > radius) inBg = false;
          }
          if (!inBg) continue;

          // Subtle diagonal Navy gradient (#09152B -> #142D55)
          const grad = (px + py) / (2 * size);
          let r = 11 + grad * 10;
          let g = 25 + grad * 22;
          let b = 52 + grad * 36;

          const nx = px / size;
          const ny = py / size;
          const inShield = pointInPolygon(nx, ny, shieldPoly);
          const shieldEdge = distToPolygonEdge(nx, ny, shieldPoly);
          const inStar = pointInPolygon(nx, ny, starPoly);

          if (inShield) {
            // Subtle warm gold fill tint inside shield
            r = r * 0.88 + 212 * 0.12;
            g = g * 0.88 + 175 * 0.12;
            b = b * 0.88 + 55 * 0.12;
          }
          if (shieldEdge < 0.028 * scale) {
            r = 212;
            g = 175;
            b = 55;
          }
          if (inStar) {
            r = 212;
            g = 175;
            b = 55;
          }

          rAcc += r;
          gAcc += g;
          bAcc += b;
          aAcc += 255;
        }
      }
      const nSamples = samples * samples;
      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(rAcc / nSamples);
      rgba[idx + 1] = Math.round(gAcc / nSamples);
      rgba[idx + 2] = Math.round(bAcc / nSamples);
      rgba[idx + 3] = Math.round(aAcc / nSamples);
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  { file: "icon-192.png", size: 192, maskable: false },
  { file: "icon-512.png", size: 512, maskable: false },
  { file: "icon-maskable-512.png", size: 512, maskable: true },
  { file: "apple-touch-icon.png", size: 180, maskable: true },
];

for (const t of targets) {
  const png = generateGalaxyIcon(t.size, t.maskable);
  const outPath = path.join(outDir, t.file);
  fs.writeFileSync(outPath, png);
  console.log(`[icons] Generated ${t.file} (${t.size}x${t.size}, ${png.length} bytes)`);
}
