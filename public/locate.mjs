// Live location (added 5 Dec): a fast coarse fix first, then keep refining with watchPosition
// until the fix is good enough or the time limit passes. Replaces one-shot getCurrentPosition calls
// that timed out after 7–8 s indoors and on moving trains.
//
// locate({ onFix(fix), onDone(bestFixOrNull, reason), good = 40, maxMs = 20000 }) → cancel()
// reason: 'good' | 'timeout' | 'denied' | 'unavailable' | 'unsupported' | 'cancel'
// 'unavailable' = the device itself reported no position (code 2/3), e.g. a laptop without Wi-Fi location.
export function locate({ onFix, onDone, good = 40, maxMs = 20000 }) {
  const geo = navigator.geolocation;
  if (!geo) {
    onDone?.(null, 'unsupported');
    return () => {};
  }
  let best = null;
  let finished = false;
  let watchId;
  let timer;
  let lastError = 0;
  const finish = reason => {
    if (finished) return;
    finished = true;
    if (watchId !== undefined) geo.clearWatch(watchId);
    clearTimeout(timer);
    if (!best && reason === 'timeout' && lastError) reason = 'unavailable';
    onDone?.(best, best ? reason : reason === 'good' ? 'timeout' : reason);
  };
  const take = ({ coords }) => {
    if (finished) return;
    const fix = { latitude: coords.latitude, longitude: coords.longitude, accuracy: Math.round(coords.accuracy) };
    if (!best || fix.accuracy < best.accuracy) {
      best = fix;
      onFix?.(best);
    }
    if (best.accuracy <= good) finish('good');
  };
  const fail = err => {
    if (err?.code === 1) finish('denied'); // permission denied: stop at once
    lastError = err?.code || 2;
    // POSITION_UNAVAILABLE / TIMEOUT: keep waiting for the watch until maxMs
  };
  // 1) quick coarse fix (Wi-Fi / cell, may be cached up to a minute) so the rider sees something fast
  geo.getCurrentPosition(take, fail, { enableHighAccuracy: false, maximumAge: 60000, timeout: 6000 });
  // 2) live GPS refinement
  watchId = geo.watchPosition(take, fail, { enableHighAccuracy: true, maximumAge: 5000, timeout: maxMs });
  timer = setTimeout(() => finish('timeout'), maxMs);
  return () => finish('cancel');
}
