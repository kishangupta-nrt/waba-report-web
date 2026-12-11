import fs from "node:fs";
import path from "node:path";

/**
 * Builds a multi-size favicon.ico from the same geometry as app/icon.svg.
 *
 * Browsers still probe /favicon.ico even when an SVG icon is declared, and
 * some clients only support ICO, so the site ships both. Run with:
 *   node scripts/make-favicon.mjs
 */
const BG = [15, 157, 118];
const FG = [255, 255, 255];
const SIZES = [16, 32, 48];

// Same path as icon.svg: a rounded square with a white "N".
const N_POLY = [
  [20, 46], [20, 18], [26, 18], [38, 36], [38, 18],
  [44, 18], [44, 46], [38, 46], [26, 28], [26, 46],
];

function inPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function inRoundedRect(px, py, size, radius) {
  if (px < 0 || py < 0 || px > size || py > size) return false;
  const cx = Math.min(Math.max(px, radius), size - radius);
  const cy = Math.min(Math.max(py, radius), size - radius);
  return (px - cx) ** 2 + (py - cy) ** 2 <= radius * radius;
}

function render(size) {
  const scale = size / 64;
  const samples = 4;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bgHits = 0;
      let fgHits = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = (x + (sx + 0.5) / samples) / scale;
          const py = (y + (sy + 0.5) / samples) / scale;
          if (!inRoundedRect(px, py, 64, 14)) continue;
          bgHits += 1;
          if (inPolygon(px, py, N_POLY)) fgHits += 1;
        }
      }
      const total = samples * samples;
      const bgAlpha = bgHits / total;
      const fgAlpha = fgHits / total;
      const alpha = bgAlpha;
      const mix = bgAlpha > 0 ? fgAlpha / bgAlpha : 0;
      const color = BG.map((channel, index) => Math.round(channel + (FG[index] - channel) * mix));
      const offset = (y * size + x) * 4;
      pixels[offset] = color[2]; // B
      pixels[offset + 1] = color[1]; // G
      pixels[offset + 2] = color[0]; // R
      pixels[offset + 3] = Math.round(alpha * 255);
    }
  }
  return pixels;
}

function icoImage(size) {
  const pixels = render(size);
  const xor = Buffer.alloc(size * size * 4);
  // BMP rows are bottom-up.
  for (let y = 0; y < size; y++) {
    pixels.copy(xor, y * size * 4, (size - 1 - y) * size * 4, (size - y) * size * 4);
  }
  const maskRowBytes = Math.ceil(size / 32) * 4;
  const and = Buffer.alloc(maskRowBytes * size, 0);

  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(size, 4);
  header.writeInt32LE(size * 2, 8); // height includes the AND mask
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  header.writeUInt32LE(xor.length + and.length, 20);

  return Buffer.concat([header, xor, and]);
}

function icoFile(sizes) {
  const images = sizes.map(icoImage);
  const directory = Buffer.alloc(6 + sizes.length * 16);
  directory.writeUInt16LE(0, 0);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  sizes.forEach((size, index) => {
    const entry = 6 + index * 16;
    directory.writeUInt8(size >= 256 ? 0 : size, entry);
    directory.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    directory.writeUInt8(0, entry + 2);
    directory.writeUInt8(0, entry + 3);
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(images[index].length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += images[index].length;
  });
  return Buffer.concat([directory, ...images]);
}

const ico = icoFile(SIZES);
const targets = [
  path.join(process.cwd(), "app", "favicon.ico"),
  path.join(process.cwd(), "report-app", "app", "favicon.ico"),
];
for (const target of targets) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, ico);
  console.log(`Wrote ${path.relative(process.cwd(), target)} · ${ico.length} bytes · ${SIZES.join("/")}px`);
}
