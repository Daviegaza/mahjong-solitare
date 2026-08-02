/** Small helpers used across engine modules. */

let counter = 0;

/** Generate a unique id with an optional prefix. */
export function createId(prefix = 'id'): string {
  counter++;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${rand}-${counter}`;
}
