// The server decides when a timed question closes, so countdowns run on its
// clock, not the device's, which may be minutes out. Each server response
// that carries `serverTime` gives a sample of the difference.

// Samples arrive late by the trip's length, so each one is at most the true
// difference: the largest recent one is the closest.
const MAX_SAMPLES = 5;
const samples: number[] = [];
let offset = 0;

/** Notes the server's clock from a response or event that carried it. */
export function noteServerTime(serverTime: unknown) {
  if (typeof serverTime !== "number" || !Number.isFinite(serverTime)) return;
  samples.push(serverTime - Date.now());
  if (samples.length > MAX_SAMPLES) samples.shift();
  offset = Math.max(...samples);
}

/** The time now by the server's clock, in milliseconds. */
export function serverNow() {
  return Date.now() + offset;
}
