const STORAGE_KEY = "flowmap.checkins.v1";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function loadCheckins() {
  if (typeof window === "undefined" || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCheckins(map) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const safeMap = isPlainObject(map) ? map : {};
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeMap));
  } catch {
    // ignore storage write failures
  }
}

export function upsertCheckin(regionId, patch) {
  if (!regionId) return loadCheckins();
  const current = loadCheckins();
  const previous = isPlainObject(current[regionId]) ? current[regionId] : {};
  const next = {
    ...current,
    [regionId]: {
      ...previous,
      ...(isPlainObject(patch) ? patch : {}),
      updatedAt: new Date().toISOString(),
    },
  };
  saveCheckins(next);
  return next;
}
