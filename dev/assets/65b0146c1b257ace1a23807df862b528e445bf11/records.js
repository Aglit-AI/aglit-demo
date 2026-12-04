export function readRecord(key) {
  try {
    const value = Number(localStorage.getItem(key));
    if (Number.isSafeInteger(value) && value >= 0) return value;
  } catch {
    // Start at zero when browser storage is unavailable.
  }
  return 0;
}

export function writeRecord(key, routes) {
  try {
    localStorage.setItem(key, String(routes));
  } catch {
    // The in-memory record remains visible for this session.
  }
}
