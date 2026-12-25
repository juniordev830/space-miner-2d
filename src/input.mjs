/** Independently track keyboard and each pointer; releasing one never cancels another. */
export function createInput() {
  const keys = new Set();
  const pointers = new Map();
  return {
    pressKey: key => keys.add(key),
    releaseKey: key => keys.delete(key),
    pressPointer: (id, key) => pointers.set(id, key),
    releasePointer: id => pointers.delete(id),
    active(key) {
      return keys.has(key) || [...pointers.values()].includes(key);
    },
    clear() {
      keys.clear();
      pointers.clear();
    },
  };
}
