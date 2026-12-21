#!/usr/bin/env node
// WCAG 2.x contrast ratios for DPA brand colors.
//
// Usage:
//   node contrast.mjs                  check every pairing of brand colors
//   node contrast.mjs FG BG [FG BG]    check specific pairs, e.g. "#377421" "#243247"

const BRAND = {
  "DPA Green": "#377421",
  "Pioneer Gold": "#FFD966",
  "Pioneer Navy": "#243247",
  "Slide Grey": "#D9D9D9",
  "White": "#FFFFFF",
  "Light page": "#F4F4F4",
  "Dark panel": "#2E3E57",
};

function normalize(hex) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) throw new Error(`Not a hex color: ${hex}`);
  let digits = match[1];
  if (digits.length === 3) digits = [...digits].map((d) => d + d).join("");
  return `#${digits.toUpperCase()}`;
}

function channels(hex) {
  const digits = normalize(hex).slice(1);
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16) / 255);
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function verdict(r) {
  if (r >= 4.5) return "AA for text";
  if (r >= 3) return "AA for large text and control edges only";
  return "below AA, decoration only";
}

function nameOf(hex) {
  const full = normalize(hex);
  const found = Object.entries(BRAND).find(([, value]) => value === full);
  return found ? `${found[0]} ${full}` : full;
}

function printRows(pairs) {
  const rows = pairs
    .map(([a, b]) => ({ a: nameOf(a), b: nameOf(b), r: ratio(a, b) }))
    .sort((x, y) => y.r - x.r);
  const width = Math.max(...rows.map((row) => `${row.a} / ${row.b}`.length));
  for (const row of rows) {
    const label = `${row.a} / ${row.b}`.padEnd(width);
    console.log(`${label}  ${row.r.toFixed(2).padStart(5)}:1  ${verdict(row.r)}`);
  }
}

const args = process.argv.slice(2);

try {
  if (args.length === 0) {
    const colors = Object.values(BRAND);
    const pairs = [];
    for (let i = 0; i < colors.length; i++) {
      for (let j = i + 1; j < colors.length; j++) pairs.push([colors[i], colors[j]]);
    }
    printRows(pairs);
  } else if (args.length % 2 === 0) {
    const pairs = [];
    for (let i = 0; i < args.length; i += 2) pairs.push([args[i], args[i + 1]]);
    printRows(pairs);
  } else {
    console.error("Give colors in pairs: FG BG [FG BG ...]");
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
