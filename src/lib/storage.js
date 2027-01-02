// The browser's storage can be blocked, full, or hold something unreadable. What could not be saved is
// kept here instead, so the page works until it is closed.
const kept = {};

export function read(store, key) {
  if (key in kept) return kept[key];
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

export function readJson(store, key) {
  try {
    return JSON.parse(read(store, key));
  } catch {
    return null;
  }
}

export function write(store, key, value) {
  try {
    window[store].setItem(key, value);
    delete kept[key];
  } catch {
    kept[key] = value;
  }
}

export function remove(store, key) {
  delete kept[key];
  try {
    window[store].removeItem(key);
  } catch {
    // Nothing was saved.
  }
}
