// Build-time size of a WebP in public/, so each <img> declares its real width and height (no layout shift, and
// Lighthouse's aspect-ratio check passes): reads the VP8X, VP8 (lossy) or VP8L (lossless) header.
import { readFileSync } from 'node:fs';

export function webpSize(publicPath: string): { width: number; height: number } {
  const b = readFileSync(`${process.cwd()}/public${publicPath}`);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { width: 1 + (n & 0x3fff), height: 1 + ((n >> 14) & 0x3fff) }; }
  throw new Error(`webpSize: not a WebP: ${publicPath}`);
}
