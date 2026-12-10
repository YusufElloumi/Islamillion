// Renders the pixel-art background to preview.png without a browser: node preview.mjs [scale]
import fs from "node:fs"; import zlib from "node:zlib"; import vm from "node:vm";
const scale = +(process.argv[2] || 3);
const ctxBox = {}; vm.runInNewContext(fs.readFileSync(new URL("./desert-art.js", import.meta.url), "utf8"), ctxBox);
const { DESERT, paintDesert, paintSkyLife } = ctxBox;
const { W, H } = DESERT, buf = new Uint8Array(W * H * 3);
const ctx = { fillStyle: "#000", fillRect(x, y, w, h) {
  const c = this.fillStyle, r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  for (let yy = Math.max(0, y | 0); yy < Math.min(H, (y + h) | 0); yy++) for (let xx = Math.max(0, x | 0); xx < Math.min(W, (x + w) | 0); xx++) { const i = (yy * W + xx) * 3; buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; }
} };
paintDesert(ctx); paintSkyLife(ctx, 1200);
const SW = W * scale, SH = H * scale, raw = Buffer.alloc((SW * 3 + 1) * SH);
for (let y = 0; y < SH; y++) { raw[y * (SW * 3 + 1)] = 0; for (let x = 0; x < SW; x++) { const s = ((y / scale | 0) * W + (x / scale | 0)) * 3, d = y * (SW * 3 + 1) + 1 + x * 3; raw[d] = buf[s]; raw[d + 1] = buf[s + 1]; raw[d + 2] = buf[s + 2]; } }
const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(SW, 0); ihdr.writeUInt32BE(SH, 4); ihdr[8] = 8; ihdr[9] = 2;
const out = process.argv[3] || "preview.png";
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log("wrote", out, SW + "x" + SH);
