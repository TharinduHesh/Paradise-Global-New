export type FlatText = Record<string, string>;
export interface TextOverrides { en?: FlatText; he?: FlatText; images?: Record<string, string> }

const reserved = new Set(['__proto__', 'constructor', 'prototype']);

/** Expand the catalogue's dotted paths without traversing inherited properties. */
export function unflatten(flat: FlatText) {
  const root: Record<string, unknown> = {};
  for (const [path, text] of Object.entries(flat)) {
    const parts = path.split('.');
    if (parts.some((part) => !part || reserved.has(part))) continue;
    let node: Record<string, unknown> = root;
    for (const [index, part] of parts.entries()) {
      if (Array.isArray(node) && !/^\d+$/.test(part)) break;
      if (index === parts.length - 1) {
        node[part] = text;
        break;
      }
      if (!Object.hasOwn(node, part)) {
        node[part] = /^\d+$/.test(parts[index + 1]) ? [] : {};
      }
      const child = node[part];
      if (!child || typeof child !== 'object') break;
      node = child as Record<string, unknown>;
    }
  }
  return root;
}
