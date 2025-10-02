import { createStore, persist } from './store.js'
import { createTimer } from './timer.js'
import { formatMMSS } from './utils.js'
import { sessionsRepo } from './db.js'
import { notify, ensurePermission } from './notifications.js'
import { initTasksUI } from './tasks.js'

const defaultSettings = {
  focusMin: 25,
  breakMin: 5,
  longBreakMin: 15,
  cycles: 4,
  autoStart: false,
  volume: 0.6,
  theme: 'dark',
};

const settingsKey = 'settings:v1';

const state = createStore({
  settings: persist.load(settingsKey, defaultSettings),
  today: { focusMs: 0, sessions: 0 },
});

// UI refs
const timeDisplay = document.getElementById('timeDisplay');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');
const stopBtn = document.getElementById('stopBtn');
const skipBtn = document.getElementById('skipBtn');
const phaseLabel = document.getElementById('phaseLabel');
const cycleInfo = document.getElementById('cycleInfo');
const themeToggle = document.getElementById('themeToggle');
const notifyBtn = document.getElementById('notifyBtn');

// Settings inputs
const sInputs = {
  focusMin: document.getElementById('focusMin'),
  breakMin: document.getElementById('breakMin'),
  longBreakMin: document.getElementById('longBreakMin'),
  cycles: document.getElementById('cycles'),
  autoStart: document.getElementById('autoStart'),
  volume: document.getElementById('volume'),
};

function applyTheme(theme) {
  document.documentElement.style.setProperty('--bg', theme === 'dark' ? '#0b1220' : '#f5f7fa');
  document.documentElement.style.setProperty('--fg', theme === 'dark' ? '#e5e7eb' : '#0b1220');
  document.documentElement.style.setProperty('--panel', theme === 'dark' ? '#111827' : '#ffffff');
  document.documentElement.style.setProperty('--border', theme === 'dark' ? '#1f2937' : '#e5e7eb');
}

function bindSettings() {
  const s = state.getState().settings;
  sInputs.focusMin.value = s.focusMin;
  sInputs.breakMin.value = s.breakMin;
  sInputs.longBreakMin.value = s.longBreakMin;
  sInputs.cycles.value = s.cycles;
  sInputs.autoStart.checked = s.autoStart;
  sInputs.volume.value = s.volume;
  applyTheme(s.theme);

  Object.entries(sInputs).forEach(([k, el]) => {
    el.addEventListener('input', () => {
      const next = {
        ...state.getState().settings,
        focusMin: +sInputs.focusMin.value,
        breakMin: +sInputs.breakMin.value,
        longBreakMin: +sInputs.longBreakMin.value,
        cycles: Math.max(1, +sInputs.cycles.value || 4),
        autoStart: !!sInputs.autoStart.checked,
        volume: +sInputs.volume.value,
      };
      state.setState({ settings: next });
      persist.save(settingsKey, next);
    });
  });
}

const tasksUI = await initTasksUI();

// Timer
const timer = createTimer({
  getSettings: () => state.getState().settings,
  onTick: (remaining, text, phase, cycleIndex) => {
    timeDisplay.textContent = text;
  },
  onPhaseChange: (phase, cycleIndex, cycles) => {
    const map = {
      idle: 'Hazır',
      focus_running: 'Odak',
      focus_paused: 'Odak (Duraklatıldı)',
      break_running: 'Mola',
      break_paused: 'Mola (Duraklatıldı)',
      long_break_running: 'Uzun Mola',
    };
    phaseLabel.textContent = map[phase] || phase;
    cycleInfo.textContent = cycles ? `Tur: ${(cycleIndex % cycles) + 1}/${cycles}` : '';
    const s = state.getState().settings;
    if (phase.includes('running')) {
      const minutes = phase === 'focus_running' ? s.focusMin : phase === 'break_running' ? s.breakMin : s.longBreakMin;
      timeDisplay.textContent = formatMMSS(minutes * 60 * 1000);
    }
    const running = phase.includes('running');
    startBtn.disabled = running;
    pauseBtn.disabled = !running;
    resumeBtn.disabled = !phase.includes('paused');
    stopBtn.disabled = phase === 'idle';
    skipBtn.disabled = phase === 'idle';
  },
  onComplete: async (completedPhase) => {
    const s = state.getState().settings;
    const activeTaskId = tasksUI.getActiveTaskId();
    if (completedPhase === 'focus_running') {
      const duration = s.focusMin * 60 * 1000;
      await sessionsRepo.add({ type: 'focus', taskId: activeTaskId, startAt: Date.now() - duration, endAt: Date.now(), durationMs: duration, interrupted: false });
      await tasksUI.addTimeToTask(activeTaskId, duration);
      const today = await sessionsRepo.todayAgg();
      updateToday(today.totalMs, today.count);
      await notify({ title: 'Odak Bitti', body: 'Molaya geçebilirsin', volume: s.volume });
    } else if (completedPhase === 'break_running' || completedPhase === 'long_break_running') {
      await notify({ title: 'Mola Bitti', body: 'Odak zamanı', volume: s.volume });
    }
  }
});

function updateToday(totalMs, count) {
  document.getElementById('todayFocus').textContent = Math.round(totalMs / 60000);
  document.getElementById('todaySessions').textContent = count;
}

// Başlangıç istatistik
(async () => {
  const t = await sessionsRepo.todayAgg();
  updateToday(t.totalMs, t.count);
})();

// Butonlar
startBtn.addEventListener('click', () => timer.start());
pauseBtn.addEventListener('click', () => timer.pause());
resumeBtn.addEventListener('click', () => timer.resume());
stopBtn.addEventListener('click', () => timer.stop());
skipBtn.addEventListener('click', () => timer.skip());

// Tema ve bildirim
themeToggle.addEventListener('click', () => {
  const cur = state.getState().settings.theme;
  const next = cur === 'dark' ? 'light' : 'dark';
  const s = { ...state.getState().settings, theme: next };
  state.setState({ settings: s }); persist.save(settingsKey, s); applyTheme(next);
});
notifyBtn.addEventListener('click', ensurePermission);

bindSettings();

// PWA: SW register + install prompt
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}
let deferredPrompt;
const installBtn = document.getElementById('installBtn');
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredPrompt = e; installBtn.hidden = false;
});
installBtn?.addEventListener('click', async () => {
  installBtn.hidden = true; deferredPrompt?.prompt(); deferredPrompt = null;
});

