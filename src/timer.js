import { formatMMSS } from './utils.js'

// Durumlar: idle, focus_running, focus_paused, break_running, break_paused, long_break_running
export function createTimer({ getSettings, onTick, onPhaseChange, onComplete }) {
  let phase = 'idle';
  let tEnd = 0; // performance.now() referanslı hedef
  let remaining = 0; // ms
  let interval = null;
  let cycleIndex = 0; // 0..cycles-1

  const clear = () => { if (interval) { clearInterval(interval); interval = null; } };

  function startPhase(nextPhase) {
    const s = getSettings();
    phase = nextPhase;
    const minutes = nextPhase === 'focus_running' ? s.focusMin
      : nextPhase === 'break_running' ? s.breakMin
      : s.longBreakMin;
    remaining = minutes * 60 * 1000;
    tEnd = performance.now() + remaining;
    tick(true);
    clear();
    interval = setInterval(() => tick(false), 250);
    onPhaseChange?.(phase, cycleIndex, s.cycles);
  }

  function tick(force) {
    const now = performance.now();
    remaining = Math.max(0, tEnd - now);
    onTick?.(remaining, formatMMSS(remaining), phase, cycleIndex);
    if (remaining <= 0) {
      clear();
      completePhase();
    }
  }

  function completePhase() {
    const s = getSettings();
    const prevPhase = phase;
    if (prevPhase === 'focus_running') {
      cycleIndex += 1;
      const reachedLong = cycleIndex % s.cycles === 0;
      phase = reachedLong ? 'long_break_running' : 'break_running';
    } else {
      phase = 'focus_running';
    }
    onComplete?.(prevPhase);
    if (s.autoStart) startPhase(phase); else onPhaseChange?.(phase, cycleIndex, s.cycles);
  }

  function start() {
    cycleIndex = cycleIndex || 0;
    startPhase('focus_running');
  }

  function pause() {
    if (!phase.includes('running')) return;
    clear();
    phase = phase.replace('running', 'paused');
    remaining = Math.max(0, tEnd - performance.now());
    onPhaseChange?.(phase, cycleIndex);
  }

  function resume() {
    if (!phase.includes('paused')) return;
    phase = phase.replace('paused', 'running');
    tEnd = performance.now() + remaining;
    clear();
    interval = setInterval(() => tick(false), 250);
    onPhaseChange?.(phase, cycleIndex);
  }

  function stop() {
    clear();
    phase = 'idle';
    remaining = 0;
    onPhaseChange?.(phase, cycleIndex);
    onTick?.(0, formatMMSS(0), phase, cycleIndex);
  }

  function skip() {
    if (!phase.includes('running') && !phase.includes('paused')) return;
    completePhase();
  }

  function getState() { return { phase, remaining, cycleIndex }; }

  // Görünürlük değişiminde re-sync
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && phase.includes('running')) {
      tick(true);
    }
  });

  return { start, pause, resume, stop, skip, getState };
}

