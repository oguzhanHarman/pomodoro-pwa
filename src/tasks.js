import { tasksRepo } from './db.js'

export async function initTasksUI() {
  const listEl = document.getElementById('taskList');
  const form = document.getElementById('taskForm');
  const input = document.getElementById('taskTitle');
  const select = document.getElementById('activeTaskSelect');

  async function render() {
    const tasks = await tasksRepo.list();
    // list
    listEl.innerHTML = '';
    tasks.filter(t => !t.archived).forEach((t) => {
      const li = document.createElement('li');
      li.className = 'task-item';
      const title = document.createElement('span');
      title.className = 'task-title';
      title.textContent = t.title;
      const spent = document.createElement('span');
      spent.className = 'muted';
      const mins = Math.round((t.totalMs || 0) / 60000);
      spent.textContent = `${mins} dk`;
      const actions = document.createElement('div');
      actions.className = 'task-actions';
      const doneBtn = document.createElement('button');
      doneBtn.textContent = 'Tamam';
      doneBtn.onclick = async () => { t.archived = true; await tasksRepo.update(t); render(); fillSelect(); };
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Sil';
      delBtn.onclick = async () => { await tasksRepo.remove(t.id); render(); fillSelect(); };
      actions.append(doneBtn, delBtn);
      li.append(title, spent, actions);
      listEl.append(li);
    });

    // select
    await fillSelect();
  }

  async function fillSelect() {
    const tasks = await tasksRepo.list();
    const prev = select.value;
    select.innerHTML = '';
    const optNone = document.createElement('option');
    optNone.value = '';
    optNone.text = 'Görev Seçilmedi';
    select.append(optNone);
    tasks.filter(t => !t.archived).forEach((t) => {
      const o = document.createElement('option');
      o.value = t.id; o.text = t.title;
      select.append(o);
    });
    if ([...select.options].some(o => o.value === prev)) select.value = prev;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = input.value.trim();
    if (!title) return;
    await tasksRepo.add(title);
    input.value = '';
    render();
  });

  await render();

  return {
    getActiveTaskId: () => select.value || null,
    addTimeToTask: async (taskId, ms) => {
      if (!taskId) return;
      const tasks = await tasksRepo.list();
      const t = tasks.find(x => x.id === taskId);
      if (t) { t.totalMs = (t.totalMs || 0) + (ms || 0); await tasksRepo.update(t); }
      await fillSelect();
    }
  };
}

