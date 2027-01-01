export function mustLock(minutes, lastTouch, now, background = false) {
  return minutes != null && (background || now - lastTouch >= minutes * 60000);
}
export function readTimeout(value) {
  if (value === null) return null;
  if (!['1', '5', '15'].includes(value))
    throw Error('Check the secure storage on your device.');
  return Number(value);
}
