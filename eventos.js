const STORAGE_KEY = 'mytasks_v1';
let tasks = [];
let currentFilter = 'all';
let editingId = null;

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  const stored = localStorage.getItem(STORAGE_KEY);
  tasks = stored ? JSON.parse(stored) : [];
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

function formatDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateStr + 'T00:00:00');
  return due < today;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

function getFilteredTasks() {
  if (currentFilter === 'done')    return tasks.filter(t => t.done);
  if (currentFilter === 'pending') return tasks.filter(t => !t.done);
  return tasks;
}

function renderTasks() {
  const list = document.getElementById('task-list');
  const filtered = getFilteredTasks();

  document.getElementById('stat-total').textContent   = tasks.length;
  document.getElementById('stat-done').textContent    = tasks.filter(t => t.done).length;
  document.getElementById('stat-pending').textContent = tasks.filter(t => !t.done).length;

  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="empty-state">No tienes tareas</div>`;
    return;
  }

  list.innerHTML = filtered.map(task => {
    const overdue = !task.done && isOverdue(task.date);
    const dateLabel = task.date
      ? `<span class="task-date ${overdue ? 'overdue' : ''}">
           📅 ${formatDate(task.date)}${overdue ? ' · Vencida' : ''}
         </span>`
      : '';

    return `
      <div class="task-card ${task.done ? 'done' : ''}" data-id="${task.id}">
        <div class="task-check ${task.done ? 'checked' : ''}"
             data-action="toggle" data-id="${task.id}"
             role="checkbox" aria-checked="${task.done}" tabindex="0"></div>
        <div class="task-content">
          <div class="task-title">${escapeHtml(task.title)}</div>
          ${task.desc ? `<div class="task-desc">${escapeHtml(task.desc)}</div>` : ''}
          ${dateLabel}
        </div>
        <div class="task-actions">
          <button class="btn-edit"   data-action="edit"   data-id="${task.id}" title="Editar">  Editar  </button>
          <button class="btn-delete" data-action="delete" data-id="${task.id}" title="Eliminar">Eliminar</button>
        </div>
      </div>`;
  }).join('');
}

function addTask() {
  const titleEl = document.getElementById('task-title-input');
  const descEl  = document.getElementById('task-desc-input');
  const dateEl  = document.getElementById('task-date-input');

  const title = titleEl.value.trim();
  if (!title) {
    titleEl.focus();
    titleEl.style.borderColor = 'var(--danger)';
    setTimeout(() => titleEl.style.borderColor = '', 1200);
    return;
  }

  const task = {
    id:        generateId(),
    title:     title,
    desc:      descEl.value.trim(),
    date:      dateEl.value,
    done:      false,
    createdAt: Date.now()
  };

  tasks.unshift(task);
  saveTasks();
  renderTasks();

  titleEl.value = '';
  descEl.value  = '';
  dateEl.value  = '';
  titleEl.focus();

  showToast('✔ Tarea añadida');
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  renderTasks();
  showToast(task.done ? 'Tarea completada' : 'Marcada como pendiente');
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  showToast('Tarea eliminada');
}

function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;
  document.getElementById('edit-title').value = task.title;
  document.getElementById('edit-desc').value  = task.desc;
  document.getElementById('edit-date').value  = task.date;
  document.getElementById('edit-modal').classList.add('open');
  document.getElementById('edit-title').focus();
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('open');
  editingId = null;
}

function saveEdit() {
  const titleEl = document.getElementById('edit-title');
  const title   = titleEl.value.trim();

  if (!title) {
    titleEl.style.borderColor = 'var(--danger)';
    setTimeout(() => titleEl.style.borderColor = '', 1200);
    return;
  }

  const task = tasks.find(t => t.id === editingId);
  if (task) {
    task.title = title;
    task.desc  = document.getElementById('edit-desc').value.trim();
    task.date  = document.getElementById('edit-date').value;
    saveTasks();
    renderTasks();
    showToast('Tarea actualizada');
  }
  closeEditModal();
}

document.getElementById('btn-add-task').addEventListener('click', function () {
  addTask();
});

document.getElementById('task-title-input').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') addTask();
});

document.getElementById('task-list').addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;

  const action = el.dataset.action;
  const id     = el.dataset.id;

  if (action === 'toggle') toggleTask(id);
  if (action === 'delete') deleteTask(id);
  if (action === 'edit')   openEditModal(id);
});

document.getElementById('task-list').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' || e.key === ' ') {
    const el = e.target.closest('[data-action="toggle"]');
    if (el) {
      e.preventDefault();
      toggleTask(el.dataset.id);
    }
  }
});

document.querySelector('.filter-bar').addEventListener('click', function (e) {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;

  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = btn.dataset.filter;
  renderTasks();
});

document.getElementById('btn-cancel-edit').addEventListener('click', function () {
  closeEditModal();
});

document.getElementById('btn-save-edit').addEventListener('click', function () {
  saveEdit();
});

document.getElementById('edit-modal').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') saveEdit();
  if (e.key === 'Escape') closeEditModal();
});

document.getElementById('edit-modal').addEventListener('click', function (e) {
  if (e.target === this) closeEditModal();
});

loadTasks();
renderTasks();
