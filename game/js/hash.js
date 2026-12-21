// FNV-1a, 32-bit, over the UTF-8 bytes of a string, as 8 hex characters.
// Shared by progress.js (repeat Checks) and savecode.js (the checksum).
// It catches changes and cut-off text. It is not a security measure.

export function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
