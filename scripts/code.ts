/** The code that Analytics gives in place of an address that can hold a name (flisk-sh/analytics src/trends.js, `codeOf`). Both tests have the same value. */
export function codeOf(site: string, id: string): string {
  const sum = (start: number, text: string) => {
    let h = start;
    for (const c of new TextEncoder().encode(text)) h = Math.imul(h ^ c, 0x01000193) >>> 0;
    return h.toString(16).padStart(8, '0');
  };
  const text = `${site}|${id.toLowerCase()}`;
  return sum(0x811c9dc5, text) + sum(0x9747b28c, text);
}
