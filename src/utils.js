export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function formatMMSS(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const todayKey = () => new Date().toISOString().slice(0, 10);

