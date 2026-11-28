'use strict';

/* ==========================================================================
   Pauta · projetos e tarefas
   Dados em localStorage (projetos, tarefas e metadados dos anexos);
   arquivos anexados em IndexedDB (ficam apenas neste navegador).
   ========================================================================== */

const STORE_KEY = 'pauta-dados-v1';
const LEGACY_KEY = 'tarefas-projeto-itens-v2';
const SESSION_KEY = 'pauta-sessao-v1';
const LEGACY_INIT_KEY = `${LEGACY_KEY}-initialized`;
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const PROFILE_NAME = 'Matheus Martins';

const STATUSES = [
  { key: 'todo', label: 'A fazer', column: 'A fazer' },
  { key: 'progress', label: 'Em andamento', column: 'Em andamento' },
  { key: 'done', label: 'Concluída', column: 'Concluídas' },
  { key: 'late', label: 'Atrasada', column: 'Atrasadas' }
];
const STATUS_LABELS = Object.fromEntries(STATUSES.map(status => [status.key, status.label]));
const PRIORITY_LABELS = { high: 'Alta', medium: 'Média', low: 'Baixa' };
const PROJECT_COLORS = [
  { value: '#0F6B66', name: 'Petróleo' },
  { value: '#3F5BD9', name: 'Índigo' },
  { value: '#8450C8', name: 'Violeta' },
  { value: '#D9822B', name: 'Âmbar' },
  { value: '#C8456B', name: 'Rosa' },
  { value: '#5B6B7F', name: 'Ardósia' }
];
const DEFAULT_COLOR = PROJECT_COLORS[0].value;
const DEFAULT_CATEGORIES = ['Pesquisa', 'Design', 'Desenvolvimento', 'Documentação'];
const LEGACY_ASSIGNEES = {
  'Mariana Costa': 'Matheus Martins',
  'Lucas Costa': 'Luanna dos Anjos',
  'Rafa Alves': 'Jessica Scarlette',
  'João Prado': 'Marcos Fernandes'
};
const SAMPLE_PROJECT_ID = 'proj-trabalhos-uninove';
const SAMPLE_MEMBERS = ['Matheus Martins', 'Luanna dos Anjos', 'Jessica Scarlette', 'Marcos Fernandes', 'Murilo Azedo'];
const SAMPLE_TASKS = [
  { id: '5bc1fb8a-c715-4139-8b08-1e1ed12f7f25', title: 'Atividade aprendizado de maquina', assignee: 'Matheus Martins', category: 'Desenvolvimento', status: 'todo', dueDate: '2026-10-06', priority: 'high' },
  { id: '125014e4-ba37-4395-a134-d7ee556e7b10', title: 'atividade banco de dados', assignee: 'Luanna dos Anjos', category: 'Desenvolvimento', status: 'todo', dueDate: '2026-10-07', priority: 'medium' },
  { id: '913c1874-11b3-44f3-8331-2d92f251f458', title: 'front end', assignee: 'Jessica Scarlette', category: 'Design', status: 'todo', dueDate: '2026-10-10', priority: 'low' },
  { id: '4c010b4c-f0af-4234-ba53-7967bb4c042b', title: 'trabalho de TI', assignee: 'Marcos Fernandes', category: 'Documentação', status: 'progress', dueDate: '2026-10-01', priority: 'high' },
  { id: '73b2cb06-4965-429c-a867-9c8f66d99d9b', title: 'Pesquisa das maquinas', assignee: 'Luanna dos Anjos', category: 'Pesquisa', status: 'progress', dueDate: '2026-10-04', priority: 'medium' },
  { id: 'fdadc015-3810-49f0-a22f-6936e750e969', title: 'pesquisa das fontes', assignee: 'Matheus Martins', category: 'Pesquisa', status: 'done', dueDate: '2026-09-30', priority: 'low' },
  { id: 'cfb35815-ff32-4421-bd18-991d4b7ff9cd', title: 'atividade design', assignee: 'Jessica Scarlette', category: 'Design', status: 'late', dueDate: '2026-09-28', priority: 'high' },
  { id: '2daa3717-2f02-45e1-977d-a74c1da6b4b7', title: 'desenvolver tela principal', assignee: 'Marcos Fernandes', category: 'Desenvolvimento', status: 'late', dueDate: '2026-09-29', priority: 'medium' }
];

/* ---------- Ícones ---------- */
const ICON_PATHS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  paperclip: '<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  download: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  filter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  checklist: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M3.5 6l1.2 1.2L6.8 5M3.5 12l1.2 1.2L6.8 11M3.5 18l1.2 1.2L6.8 17"/>',
  upload: '<path d="M12 16V5"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'
};

function icon(name, size = 16) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

/* ---------- Utilidades ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function uid() {
  if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function hashString(value) {
  let hash = 0;
  for (const character of String(value).toLowerCase()) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash;
}

function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function avatarHtml(name, extraClass = '') {
  if (!name) return `<span class="avatar avatar-empty ${extraClass}" title="Sem responsável" aria-label="Sem responsável">?</span>`;
  return `<span class="avatar avatar-${hashString(name) % 5} ${extraClass}" title="${escapeHtml(name)}" aria-label="${escapeHtml(name)}">${escapeHtml(initials(name))}</span>`;
}

function todayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function isOverdue(task) {
  return Boolean(task.dueDate) && task.status !== 'done' && task.dueDate < todayISO();
}

function normalizeText(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function formatDate(value) {
  if (!value) return 'Sem data';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`))
    .replace(/\./g, '');
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function normalizeUrl(input) {
  const text = String(input || '').trim();
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url.href;
  } catch {
    return null;
  }
}

function hostnameOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

function canPreview(type) {
  return /^(image\/(png|jpe?g|gif|webp|avif|bmp)|application\/pdf|text\/plain|audio\/|video\/)/i.test(type || '');
}

function fileKind(name) {
  const extension = String(name).split('.').pop().toLowerCase();
  return extension.length <= 5 ? extension : 'arquivo';
}

/* ---------- Arquivos anexados (IndexedDB) ---------- */
const fileStore = (() => {
  let dbPromise = null;

  function open() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) { reject(new Error('IndexedDB indisponível')); return; }
        const request = indexedDB.open('pauta-arquivos', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath: 'id' });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      dbPromise.catch(() => { dbPromise = null; });
    }
    return dbPromise;
  }

  function run(mode, operation) {
    return open().then(db => new Promise((resolve, reject) => {
      const transaction = db.transaction('files', mode);
      const request = operation(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    }));
  }

  return {
    put: (id, blob) => run('readwrite', store => store.put({ id, blob })),
    get: id => run('readonly', store => store.get(id)).then(record => record && record.blob),
    remove: id => run('readwrite', store => store.delete(id)),
    keys: () => run('readonly', store => store.getAllKeys())
  };
})();

function removeFiles(files) {
  return Promise.all(files.map(file => fileStore.remove(file.id).catch(() => {})));
}

// Remove do navegador arquivos que nenhuma tarefa usa mais (por exemplo, se a aba foi fechada no meio de uma exclusão).
async function cleanupOrphanFiles() {
  try {
    const used = new Set(state.tasks.flatMap(task => task.files.map(file => file.id)));
    const stored = await fileStore.keys();
    await Promise.all(stored.filter(id => !used.has(id)).map(id => fileStore.remove(id).catch(() => {})));
  } catch { /* sem IndexedDB: nada a limpar */ }
}

/* ---------- Estado ---------- */
function normalizeProject(project) {
  const color = PROJECT_COLORS.some(item => item.value === project.color) ? project.color : DEFAULT_COLOR;
  return {
    id: String(project.id || uid()),
    name: String(project.name || 'Projeto sem nome'),
    description: String(project.description || ''),
    color,
    members: Array.isArray(project.members) ? project.members.map(String) : [],
    createdAt: project.createdAt || Date.now()
  };
}

function normalizeTask(task) {
  return {
    id: String(task.id || uid()),
    projectId: String(task.projectId),
    title: String(task.title || ''),
    description: String(task.description || ''),
    assignee: String(task.assignee || ''),
    category: String(task.category || 'Geral'),
    status: STATUS_LABELS[task.status] ? task.status : 'todo',
    dueDate: String(task.dueDate || ''),
    createdAt: String(task.createdAt || ''),
    completedAt: String(task.completedAt || ''),
    priority: PRIORITY_LABELS[task.priority] ? task.priority : 'medium',
    checklist: Array.isArray(task.checklist) ? task.checklist.filter(item => item && String(item.text || '').trim()).map(item => ({ id: String(item.id || uid()), text: String(item.text).trim(), done: Boolean(item.done) })) : [],
    links: Array.isArray(task.links) ? task.links.filter(link => normalizeUrl(link.url)).map(link => ({ id: String(link.id || uid()), title: String(link.title || ''), url: normalizeUrl(link.url) })) : [],
    files: Array.isArray(task.files) ? task.files.map(file => ({ id: String(file.id), name: String(file.name || 'arquivo'), size: Number(file.size) || 0, type: String(file.type || '') })) : []
  };
}

function sampleState() {
  return {
    projects: [normalizeProject({
      id: SAMPLE_PROJECT_ID,
      name: 'Trabalhos Uninove',
      description: 'Organização do grupo para entrega das atividades',
      color: DEFAULT_COLOR,
      members: SAMPLE_MEMBERS
    })],
    tasks: SAMPLE_TASKS.map(task => normalizeTask({ ...task, projectId: SAMPLE_PROJECT_ID }))
  };
}

function migrateLegacy() {
  try {
    if (localStorage.getItem(LEGACY_INIT_KEY) !== 'true') return null;
    const saved = JSON.parse(localStorage.getItem(LEGACY_KEY) || '[]');
    if (!Array.isArray(saved)) return null;
    const base = sampleState();
    base.tasks = saved.map(task => normalizeTask({ ...task, assignee: LEGACY_ASSIGNEES[task.assignee] || task.assignee, projectId: SAMPLE_PROJECT_ID }));
    return base;
  } catch {
    return null;
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.projects) && Array.isArray(saved.tasks)) {
        const projects = saved.projects.map(normalizeProject);
        const ids = new Set(projects.map(project => project.id));
        return { projects, tasks: saved.tasks.map(normalizeTask).filter(task => ids.has(task.projectId)) };
      }
    }
  } catch { /* usa os dados iniciais */ }
  return migrateLegacy() || sampleState();
}

function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (saved && Array.isArray(saved.profiles)) {
      const profiles = saved.profiles
        .filter(profile => profile && String(profile.name || '').trim())
        .map(profile => ({ id: String(profile.id || uid()), name: String(profile.name).trim().slice(0, 60), email: String(profile.email || '').trim() }));
      return { profiles, currentId: profiles.some(profile => profile.id === saved.currentId) ? saved.currentId : null };
    }
  } catch { /* cria a sessão inicial */ }
  return { profiles: [{ id: uid(), name: PROFILE_NAME, email: '' }], currentId: null };
}

let session = loadSession();
let myTasksOnly = false;
const currentUser = () => session.profiles.find(profile => profile.id === session.currentId) || null;

function saveSession() {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* sem armazenamento: o perfil vale só nesta sessão */ }
}

let state = loadState();
let currentProjectId = null;
let editingTaskId = null;
let editingProjectId = null;
let taskDraft = { links: [], files: [], checklist: [] };
let memberDraft = [];

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Não foi possível salvar os dados:', error);
    showToast('Não foi possível salvar. O armazenamento do navegador pode estar cheio ou bloqueado.');
    return false;
  }
}
saveState();

function setStatus(task, status) {
  if (task.status === status) return;
  task.status = status;
  task.completedAt = status === 'done' ? todayISO() : '';
}

function checklistProgress(task) {
  const total = task.checklist.length;
  const done = task.checklist.filter(item => item.done).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

const getProject = id => state.projects.find(project => project.id === id);
const getTask = id => state.tasks.find(task => task.id === id);
const projectTasks = id => state.tasks.filter(task => task.projectId === id);

function getStats(tasks) {
  const done = tasks.filter(task => task.status === 'done').length;
  return {
    total: tasks.length,
    done,
    late: tasks.filter(task => task.status === 'late').length,
    open: tasks.length - done,
    pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0
  };
}

/* ---------- Elementos ---------- */
const viewOverview = $('#view-overview');
const viewProject = $('#view-project');
const projectGrid = $('#project-grid');
const projectNav = $('#project-nav');
const breadcrumbs = $('#breadcrumbs');
const boardScroll = $('#board-scroll');
const boardView = $('.board-view');
const tableBody = $('.list-view tbody');
const tableFooter = $('.table-footer');
const workspace = $('.workspace');
const emptyProject = $('#empty-project');
const filterButton = $('.filter-button');
const filterPanel = $('#filter-panel');
const filterCount = $('.filter-count');
const filterFields = $$('[data-task-filter]');
const taskSearch = $('#task-search');

const taskDialog = $('#task-dialog');
const taskForm = $('#task-form');
const projectDialog = $('#project-dialog');
const projectForm = $('#project-form');
const detailDialog = $('#detail-dialog');
const detailBody = $('#detail-body');
const confirmDialog = $('#confirm-dialog');

/* ---------- Avisos ---------- */
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  $('#toast-region').append(toast);
  setTimeout(() => toast.remove(), 3600);
}

function confirmAction({ title, messageHtml, confirmLabel }) {
  return new Promise(resolve => {
    $('#confirm-dialog-title').textContent = title;
    $('#confirm-dialog-text').innerHTML = messageHtml;
    $('#confirm-ok').textContent = confirmLabel;
    confirmDialog.returnValue = 'cancel';
    confirmDialog.addEventListener('close', () => resolve(confirmDialog.returnValue === 'confirm'), { once: true });
    confirmDialog.showModal();
  });
}

/* ---------- Barra lateral ---------- */
function renderSidebar() {
  $('[data-nav-overview]').classList.toggle('nav-link-active', currentProjectId === null);
  projectNav.innerHTML = state.projects.length
    ? state.projects.map(project => {
      const open = getStats(projectTasks(project.id)).open;
      const active = project.id === currentProjectId;
      return `<li><a class="project-link${active ? ' is-active' : ''}" href="#/projeto/${escapeHtml(project.id)}" style="--project-color:${project.color}"${active ? ' aria-current="page"' : ''}>
        <i class="project-dot" aria-hidden="true"></i><span class="project-link-name">${escapeHtml(project.name)}</span>${open ? `<small title="${plural(open, 'tarefa em aberto', 'tarefas em aberto')}">${open}</small>` : ''}
      </a></li>`;
    }).join('')
    : '<li class="project-nav-empty">Nenhum projeto ainda</li>';
}

function setSidebarOpen(open) {
  const isMobile = window.matchMedia('(max-width: 900px)').matches;
  document.body.classList.toggle(isMobile ? 'sidebar-open' : 'sidebar-collapsed', isMobile ? open : !open);
  $('.menu-toggle').setAttribute('aria-expanded', String(open));
}

function sidebarIsOpen() {
  const isMobile = window.matchMedia('(max-width: 900px)').matches;
  return isMobile ? document.body.classList.contains('sidebar-open') : !document.body.classList.contains('sidebar-collapsed');
}

/* ---------- Visão geral ---------- */
function projectCard(project) {
  const tasks = projectTasks(project.id);
  const stats = getStats(tasks);
  const members = project.members.slice(0, 4);
  const extra = project.members.length - members.length;
  return `<article class="project-card" style="--project-color:${project.color}">
    <div class="project-card-top">
      <span class="project-dot" aria-hidden="true"></span>
      <button class="more-button" type="button" data-project-menu aria-haspopup="menu" aria-label="Opções do projeto ${escapeHtml(project.name)}">${icon('more')}</button>
    </div>
    <div class="task-actions-menu" role="menu" hidden>
      <button type="button" role="menuitem" data-edit-project="${escapeHtml(project.id)}">Editar projeto</button>
      <button type="button" role="menuitem" class="menu-danger" data-delete-project="${escapeHtml(project.id)}">Excluir projeto</button>
    </div>
    <h2><a class="stretched-link" href="#/projeto/${escapeHtml(project.id)}">${escapeHtml(project.name)}</a></h2>
    <p class="project-card-desc">${escapeHtml(project.description) || 'Sem descrição'}</p>
    <div class="progress-line">
      <div class="progress" role="progressbar" aria-label="Progresso de ${escapeHtml(project.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.pct}"><span style="width:${stats.pct}%"></span></div>
      <span class="progress-text">${stats.pct}%</span>
    </div>
    <div class="project-card-foot">
      <div class="avatar-stack" aria-hidden="true">${members.map(name => avatarHtml(name)).join('')}${extra > 0 ? `<span class="avatar avatar-empty">+${extra}</span>` : ''}</div>
      <span class="project-card-count">${plural(stats.total, 'tarefa', 'tarefas')}${stats.late ? ` · <b class="late-text">${plural(stats.late, 'atrasada', 'atrasadas')}</b>` : ''}</span>
    </div>
  </article>`;
}

function renderOverview() {
  const totalTasks = state.tasks.length;
  $('#overview-summary').textContent = state.projects.length
    ? `${plural(state.projects.length, 'projeto', 'projetos')} e ${plural(totalTasks, 'tarefa', 'tarefas')} no total.`
    : 'Crie um projeto para organizar tarefas, responsáveis, links e arquivos em um só lugar.';
  projectGrid.innerHTML = state.projects.map(projectCard).join('') + `
    <button class="project-card project-card-new" type="button" data-open-project-form>
      ${icon('plus', 22)}<strong>Novo projeto</strong><span>Defina nome, cor e membros</span>
    </button>`;
}

/* ---------- Projeto aberto ---------- */
function setOptions(select, firstLabel, options) {
  const previous = select.value;
  select.innerHTML = `<option value="">${firstLabel}</option>${options.map(option => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join('')}`;
  select.value = options.includes(previous) ? previous : '';
}

function refreshFilterOptions(project, tasks) {
  const assignees = [...new Set([...project.members, ...tasks.map(task => task.assignee).filter(Boolean)])];
  const categories = [...new Set(tasks.map(task => task.category))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  setOptions($('[data-task-filter="assignee"]'), 'Todos', assignees);
  setOptions($('[data-task-filter="category"]'), 'Todas', categories);
}

function categoryTagClass(category) {
  return `tag-${hashString(category) % 5}`;
}

function taskCard(task) {
  const attachments = task.links.length + task.files.length;
  const checks = checklistProgress(task);
  const overdue = isOverdue(task);
  const moves = STATUSES.filter(status => status.key !== task.status)
    .map(status => `<button type="button" role="menuitem" data-move-task="${status.key}">Mover para ${status.column}</button>`).join('');
  const badges = (checks.total || attachments)
    ? `<span class="meta-badges">${checks.total ? `<span title="Itens do checklist concluídos">${icon('checklist', 14)} ${checks.done}/${checks.total}</span>` : ''}${attachments ? `<span title="${plural(attachments, 'anexo', 'anexos')}">${icon('paperclip', 14)} ${attachments}</span>` : ''}</span>`
    : '';
  return `<article class="task-card" tabindex="0" draggable="true" data-task-id="${escapeHtml(task.id)}">
    <div class="task-card-top"><span class="tag ${categoryTagClass(task.category)}">${escapeHtml(task.category)}</span><button class="more-button" type="button" aria-haspopup="menu" aria-label="Opções da tarefa: ${escapeHtml(task.title)}">${icon('more')}</button></div>
    <div class="task-actions-menu" role="menu" hidden><button type="button" role="menuitem" data-edit-task>Editar tarefa</button>${moves}<button type="button" role="menuitem" class="menu-danger" data-delete-task>Excluir tarefa</button></div>
    <h3>${escapeHtml(task.title)}</h3>
    <div class="task-meta">
      <span class="meta-line${overdue ? ' is-overdue' : ''}" title="${overdue ? 'Prazo vencido' : 'Data de término'}">${icon('calendar', 14)} Término: ${escapeHtml(formatDate(task.dueDate))}</span>
      <span class="meta-line meta-created" title="Data de criação">${icon('clock', 14)} Criada em: ${task.createdAt ? escapeHtml(formatDate(task.createdAt)) : 'não informada'}</span>
      ${badges}
    </div>
    <div class="task-card-bottom"><span class="priority priority-${task.priority}"><i></i>${PRIORITY_LABELS[task.priority]}</span>${avatarHtml(task.assignee)}</div>
  </article>`;
}

function tableRow(task) {
  const attachments = task.links.length + task.files.length;
  return `<tr data-task-id="${escapeHtml(task.id)}">
    <td><div class="task-name"><input type="checkbox" ${task.status === 'done' ? 'checked' : ''} aria-label="Marcar “${escapeHtml(task.title)}” como concluída"><button class="task-title-link" type="button" data-open-task>${escapeHtml(task.title)}</button>${attachments ? `<span class="clip-count" title="${plural(attachments, 'anexo', 'anexos')}">${icon('paperclip', 13)} ${attachments}</span>` : ''}</div></td>
    <td>${task.assignee ? `${avatarHtml(task.assignee)} ${escapeHtml(task.assignee)}` : '<span class="muted-text">Sem responsável</span>'}</td>
    <td><span class="tag ${categoryTagClass(task.category)}">${escapeHtml(task.category)}</span></td>
    <td><span class="priority priority-${task.priority}"><i></i>${PRIORITY_LABELS[task.priority]}</span></td>
    <td>${task.createdAt ? escapeHtml(formatDate(task.createdAt)) : '<span class="muted-text">—</span>'}</td>
    <td class="${isOverdue(task) ? 'is-overdue' : ''}">${escapeHtml(formatDate(task.dueDate))}</td>
    <td><span class="status status-${task.status}">${STATUS_LABELS[task.status]}</span></td>
    <td class="col-actions"><div class="row-actions">
      <button class="row-action" type="button" data-edit-task aria-label="Editar tarefa: ${escapeHtml(task.title)}">Editar</button>
      <button class="row-action row-action-danger" type="button" data-delete-task aria-label="Excluir tarefa: ${escapeHtml(task.title)}">Excluir</button>
    </div></td>
  </tr>`;
}

function isFiltering() {
  return filterFields.some(field => field.value) || Boolean(taskSearch.value.trim()) || myTasksOnly;
}

function getFilteredTasks(tasks) {
  const active = Object.fromEntries(filterFields.map(field => [field.dataset.taskFilter, field.value]));
  const query = normalizeText(taskSearch.value.trim());
  const me = currentUser() ? normalizeText(currentUser().name) : '';
  return tasks.filter(task => Object.entries(active).every(([key, value]) => !value || task[key] === value)
    && (!myTasksOnly || normalizeText(task.assignee) === me)
    && (!query || normalizeText([task.title, task.description, task.assignee, task.category].join(' ')).includes(query)));
}

function updateFilterCount() {
  const count = filterFields.filter(field => field.value).length;
  filterCount.textContent = String(count);
  filterCount.hidden = count === 0;
  filterButton.classList.toggle('has-filters', count > 0);
}

function buildBoard() {
  boardScroll.innerHTML = STATUSES.map(status => `<section class="task-column" data-status="${status.key}">
    <header class="column-heading"><i class="status-dot status-dot-${status.key}" aria-hidden="true"></i><h2>${status.column}</h2><span class="task-count">0</span></header>
    <div class="task-list"></div>
    <button class="add-card" type="button" data-add-task="${status.key}">${icon('plus', 14)} Adicionar tarefa</button>
  </section>`).join('');
}

function renderProject() {
  const project = getProject(currentProjectId);
  if (!project) return;
  const tasks = projectTasks(project.id);
  const stats = getStats(tasks);

  viewProject.style.setProperty('--project-color', project.color);
  $('#project-title').textContent = project.name;
  const description = $('#project-description');
  description.textContent = project.description;
  description.hidden = !project.description;

  const bar = $('#project-progress-bar');
  bar.style.width = `${stats.pct}%`;
  bar.parentElement.setAttribute('aria-valuenow', String(stats.pct));
  $('#project-progress-text').textContent = stats.total
    ? `${stats.done} de ${stats.total} ${stats.total === 1 ? 'tarefa concluída' : 'tarefas concluídas'}${stats.late ? ` · ${plural(stats.late, 'atrasada', 'atrasadas')}` : ''}`
    : 'Nenhuma tarefa ainda';

  const members = project.members;
  $('#project-avatars').innerHTML = members.slice(0, 4).map(name => avatarHtml(name)).join('') + (members.length > 4 ? `<span class="avatar avatar-empty">+${members.length - 4}</span>` : '');
  $('#project-team-text').textContent = members.length ? plural(members.length, 'membro', 'membros') : 'Sem membros';

  refreshFilterOptions(project, tasks);
  updateFilterCount();

  const visible = getFilteredTasks(tasks);
  const filtering = isFiltering();
  $$('.task-column', boardScroll).forEach(column => {
    const matching = visible.filter(task => task.status === column.dataset.status);
    $('.task-list', column).innerHTML = matching.length
      ? matching.map(taskCard).join('')
      : `<p class="empty-column">${tasks.length && filtering ? 'Nenhuma tarefa corresponde à busca ou aos filtros' : 'Nenhuma tarefa'}</p>`;
    $('.task-count', column).textContent = String(matching.length);
  });

  tableBody.innerHTML = visible.length ? visible.map(tableRow).join('') : '';
  tableFooter.textContent = filtering ? `Mostrando ${visible.length} de ${tasks.length} tarefas` : `Mostrando ${plural(visible.length, 'tarefa', 'tarefas')}`;
  emptyProject.hidden = tasks.length > 0;
}

/* ---------- Navegação ---------- */
function renderTopbar() {
  const overview = currentProjectId === null;
  const project = getProject(currentProjectId);
  breadcrumbs.innerHTML = overview
    ? '<strong>Meus projetos</strong>'
    : `<a href="#/projetos">Meus projetos</a><span aria-hidden="true">/</span><strong>${escapeHtml(project.name)}</strong>`;
  $('.topbar [data-edit-current-project]').hidden = overview;
  $('.topbar [data-open-task-form]').hidden = overview;
  $('[data-overview-action]').hidden = !overview;
}

function renderAll() {
  renderSidebar();
  renderTopbar();
  viewOverview.hidden = currentProjectId !== null;
  viewProject.hidden = currentProjectId === null;
  if (currentProjectId === null) renderOverview(); else renderProject();
}

function route() {
  const match = location.hash.match(/^#\/projeto\/([^/?]+)/);
  const nextId = match && getProject(decodeURIComponent(match[1])) ? decodeURIComponent(match[1]) : null;
  if (nextId !== currentProjectId) {
    filterFields.forEach(field => { field.value = ''; });
    taskSearch.value = '';
    setMyTasks(false);
    filterPanel.hidden = true;
    filterButton.setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);
  }
  currentProjectId = nextId;
  document.body.classList.remove('sidebar-open');
  document.title = nextId ? `${getProject(nextId).name} · Pauta` : 'Pauta · Projetos e tarefas';
  renderAll();
}

window.addEventListener('hashchange', route);

/* ---------- Menus de ações (cartões) ---------- */
function closeMenus() {
  $$('.task-actions-menu').forEach(menu => { menu.hidden = true; });
}

function toggleMenuFor(button) {
  const menu = button.parentElement.nextElementSibling;
  if (!menu || !menu.classList.contains('task-actions-menu')) return;
  const willOpen = menu.hidden;
  closeMenus();
  menu.hidden = !willOpen;
  if (willOpen) $('button', menu).focus();
}

document.addEventListener('click', event => {
  if (!event.target.closest('.more-button, .task-actions-menu')) closeMenus();
  if (!filterPanel.hidden && !filterPanel.contains(event.target) && !filterButton.contains(event.target)) {
    filterPanel.hidden = true;
    filterButton.setAttribute('aria-expanded', 'false');
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenus();
});

/* ---------- Visualização e filtros ---------- */
$$('.view-input').forEach(input => input.addEventListener('change', () => {
  workspace.classList.toggle('is-list-view', $('#view-list').checked);
}));

filterButton.addEventListener('click', () => {
  const open = filterPanel.hidden;
  filterPanel.hidden = !open;
  filterButton.setAttribute('aria-expanded', String(open));
  if (open) filterFields[0].focus();
});

filterFields.forEach(field => field.addEventListener('change', renderProject));
taskSearch.addEventListener('input', renderProject);

function setMyTasks(active) {
  myTasksOnly = active;
  const button = $('#my-tasks');
  button.setAttribute('aria-pressed', String(active));
  button.classList.toggle('has-filters', active);
}

$('#my-tasks').addEventListener('click', () => {
  setMyTasks(!myTasksOnly);
  renderProject();
});

$('[data-clear-filters]').addEventListener('click', () => {
  filterFields.forEach(field => { field.value = ''; });
  taskSearch.value = '';
  setMyTasks(false);
  renderProject();
  filterFields[0].focus();
});

/* ---------- Tarefas: ações no quadro e na lista ---------- */
boardView.addEventListener('click', event => {
  const addButton = event.target.closest('[data-add-task]');
  if (addButton) { openTaskForm(null, { status: addButton.dataset.addTask }); return; }

  const moveButton = event.target.closest('[data-move-task]');
  if (moveButton) {
    closeMenus();
    moveTask(moveButton.closest('[data-task-id]').dataset.taskId, moveButton.dataset.moveTask);
    return;
  }

  const editButton = event.target.closest('[data-edit-task]');
  if (editButton) {
    const task = getTask(editButton.closest('[data-task-id]').dataset.taskId);
    closeMenus();
    if (task) openTaskForm(task);
    return;
  }
  const deleteButton = event.target.closest('[data-delete-task]');
  if (deleteButton) {
    closeMenus();
    askToDeleteTask(deleteButton.closest('[data-task-id]').dataset.taskId);
    return;
  }
  const moreButton = event.target.closest('.task-card .more-button');
  if (moreButton) { toggleMenuFor(moreButton); return; }
  if (event.target.closest('.task-actions-menu')) return;

  const card = event.target.closest('.task-card');
  if (card) openDetail(card.dataset.taskId);
});

function moveTask(taskId, status) {
  const task = getTask(taskId);
  if (!task || task.status === status) return;
  setStatus(task, status);
  saveState();
  renderAll();
  showToast(`Tarefa movida para “${STATUS_LABELS[status]}”`);
}

let draggedTaskId = null;
const clearDropTargets = () => $$('.task-column.is-drop-target', boardScroll).forEach(column => column.classList.remove('is-drop-target'));

boardScroll.addEventListener('dragstart', event => {
  const card = event.target.closest('.task-card');
  if (!card) return;
  draggedTaskId = card.dataset.taskId;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedTaskId);
  closeMenus();
  requestAnimationFrame(() => card.classList.add('is-dragging'));
});

boardScroll.addEventListener('dragend', () => {
  draggedTaskId = null;
  clearDropTargets();
  $$('.task-card.is-dragging', boardScroll).forEach(card => card.classList.remove('is-dragging'));
});

boardScroll.addEventListener('dragover', event => {
  const column = event.target.closest('.task-column');
  if (!draggedTaskId || !column) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  if (!column.classList.contains('is-drop-target')) { clearDropTargets(); column.classList.add('is-drop-target'); }
});

boardScroll.addEventListener('drop', event => {
  const column = event.target.closest('.task-column');
  if (!draggedTaskId || !column) return;
  event.preventDefault();
  const taskId = draggedTaskId;
  draggedTaskId = null;
  clearDropTargets();
  moveTask(taskId, column.dataset.status);
});

boardView.addEventListener('keydown', event => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.classList.contains('task-card')) {
    event.preventDefault();
    openDetail(event.target.dataset.taskId);
  }
});

tableBody.addEventListener('click', event => {
  const row = event.target.closest('tr');
  if (!row) return;
  const taskId = row.dataset.taskId;
  if (event.target.closest('[data-delete-task]')) { askToDeleteTask(taskId); return; }
  if (event.target.closest('[data-edit-task]')) { const task = getTask(taskId); if (task) openTaskForm(task); return; }
  if (event.target.closest('[data-open-task]')) openDetail(taskId);
});

tableBody.addEventListener('change', event => {
  if (!event.target.matches('input[type="checkbox"]')) return;
  const task = getTask(event.target.closest('tr').dataset.taskId);
  if (!task) return;
  setStatus(task, event.target.checked ? 'done' : 'todo');
  saveState();
  renderAll();
});

async function askToDeleteTask(taskId) {
  const task = getTask(taskId);
  if (!task) return;
  const attachments = task.links.length + task.files.length;
  const confirmed = await confirmAction({
    title: 'Excluir tarefa?',
    messageHtml: `A tarefa <strong>“${escapeHtml(task.title)}”</strong> será removida permanentemente${attachments ? `, junto com ${plural(attachments, 'anexo', 'anexos')}` : ''}. Essa ação não pode ser desfeita.`,
    confirmLabel: 'Excluir tarefa'
  });
  if (!confirmed) return;
  state.tasks = state.tasks.filter(item => item.id !== taskId);
  saveState();
  renderAll();
  await removeFiles(task.files);
  showToast('Tarefa excluída');
}

/* ---------- Detalhes da tarefa ---------- */
let detailTaskId = null;

function linkRow(link) {
  const label = link.title || hostnameOf(link.url);
  return `<li class="attachment">
    <span class="attachment-icon">${icon('link')}</span>
    <a class="attachment-main" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(label)}</strong><small>${escapeHtml(hostnameOf(link.url))}</small></a>
    <a class="icon-button" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${escapeHtml(label)} em nova aba" title="Abrir em nova aba">${icon('external')}</a>
  </li>`;
}

function fileRow(file) {
  return `<li class="attachment">
    <span class="attachment-icon attachment-icon-file" title="${escapeHtml(file.name)}">${escapeHtml(fileKind(file.name))}</span>
    <span class="attachment-main"><strong>${escapeHtml(file.name)}</strong><small>${formatSize(file.size)}</small></span>
    ${canPreview(file.type) ? `<button class="icon-button" type="button" data-file-action="open" data-file-id="${escapeHtml(file.id)}" aria-label="Abrir ${escapeHtml(file.name)}" title="Abrir">${icon('external')}</button>` : ''}
    <button class="icon-button" type="button" data-file-action="download" data-file-id="${escapeHtml(file.id)}" aria-label="Baixar ${escapeHtml(file.name)}" title="Baixar">${icon('download')}</button>
  </li>`;
}

function openDetail(taskId) {
  const task = getTask(taskId);
  if (!task) return;
  detailTaskId = taskId;
  const project = getProject(task.projectId);
  detailBody.innerHTML = `
    <div class="detail-tags"><span class="tag ${categoryTagClass(task.category)}">${escapeHtml(task.category)}</span><span class="status status-${task.status}">${STATUS_LABELS[task.status]}</span><span class="priority priority-${task.priority}"><i></i>Prioridade ${PRIORITY_LABELS[task.priority].toLowerCase()}</span></div>
    <h3 class="detail-title">${escapeHtml(task.title)}</h3>
    ${task.description ? `<p class="detail-description">${escapeHtml(task.description)}</p>` : '<p class="detail-description muted-text">Sem descrição.</p>'}
    <dl class="detail-grid">
      <div><dt>Responsável</dt><dd>${task.assignee ? `${avatarHtml(task.assignee)} ${escapeHtml(task.assignee)}` : 'Sem responsável'}</dd></div>
      <div><dt>Data de criação</dt><dd>${task.createdAt ? escapeHtml(formatDate(task.createdAt)) : '<span class="muted-text">Não informada</span>'}</dd></div>
      <div><dt>Data de término</dt><dd class="${isOverdue(task) ? 'is-overdue' : ''}">${escapeHtml(formatDate(task.dueDate))}${isOverdue(task) ? ' · vencida' : ''}</dd></div>
      <div><dt>Projeto</dt><dd><i class="project-dot" style="--project-color:${project.color}"></i> ${escapeHtml(project.name)}</dd></div>
      ${task.status === 'done' && task.completedAt ? `<div><dt>Concluída em</dt><dd>${escapeHtml(formatDate(task.completedAt))}</dd></div>` : ''}
    </dl>
    ${task.checklist.length ? `<section class="detail-checklist" style="--project-color:${project.color}" aria-label="Checklist">
      <h4>Checklist <span class="task-count" data-check-count>${checklistProgress(task).done}/${task.checklist.length}</span></h4>
      <div class="progress" aria-hidden="true"><span style="width:${checklistProgress(task).pct}%"></span></div>
      <ul class="check-list">${task.checklist.map(item => `<li><label class="check-item${item.done ? ' is-done' : ''}"><input type="checkbox" data-check-item="${escapeHtml(item.id)}" ${item.done ? 'checked' : ''}><span>${escapeHtml(item.text)}</span></label></li>`).join('')}</ul>
    </section>` : ''}
    <section class="detail-attachments" aria-label="Anexos">
      <h4>Anexos <span class="task-count">${task.links.length + task.files.length}</span></h4>
      ${task.links.length || task.files.length
        ? `<ul class="attachment-list">${task.links.map(linkRow).join('')}${task.files.map(fileRow).join('')}</ul>`
        : '<p class="muted-text">Nenhum link ou arquivo anexado. Use “Adicionar anexo” para incluir.</p>'}
    </section>`;
  if (!detailDialog.open) detailDialog.showModal();
}

detailBody.addEventListener('change', event => {
  const checkbox = event.target.closest('[data-check-item]');
  if (!checkbox) return;
  const task = getTask(detailTaskId);
  const item = task && task.checklist.find(entry => entry.id === checkbox.dataset.checkItem);
  if (!item) return;
  item.done = checkbox.checked;
  checkbox.closest('.check-item').classList.toggle('is-done', item.done);
  const progress = checklistProgress(task);
  $('[data-check-count]', detailBody).textContent = `${progress.done}/${progress.total}`;
  $('.detail-checklist .progress > span', detailBody).style.width = `${progress.pct}%`;
  saveState();
  renderAll();
});

detailBody.addEventListener('click', event => {
  const button = event.target.closest('[data-file-action]');
  if (!button) return;
  const task = getTask(detailTaskId);
  const file = task && task.files.find(item => item.id === button.dataset.fileId);
  if (file) openStoredFile(file, button.dataset.fileAction);
});

async function openStoredFile(file, action) {
  // A aba é aberta de forma síncrona para não ser bloqueada pelo navegador.
  const popup = action === 'open' ? window.open('', '_blank') : null;
  try {
    const blob = await fileStore.get(file.id);
    if (!blob) throw new Error('Arquivo não encontrado');
    const url = URL.createObjectURL(blob);
    if (popup) {
      popup.location.href = url;
    } else {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.name;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    if (popup) popup.close();
    showToast('Não foi possível abrir este arquivo. Ele pode ter sido removido deste navegador.');
  }
}

$('[data-detail-edit]').addEventListener('click', () => {
  const task = getTask(detailTaskId);
  detailDialog.close();
  if (task) openTaskForm(task);
});

$('[data-detail-attach]').addEventListener('click', () => {
  const task = getTask(detailTaskId);
  detailDialog.close();
  if (task) openTaskForm(task, { focusAttachments: true });
});

$('[data-detail-delete]').addEventListener('click', () => {
  const taskId = detailTaskId;
  detailDialog.close();
  askToDeleteTask(taskId);
});

/* ---------- Formulário de tarefa ---------- */
function renderDraftAttachments() {
  $('#draft-links').innerHTML = taskDraft.links.map((link, index) => `<li class="attachment">
    <span class="attachment-icon">${icon('link')}</span>
    <span class="attachment-main"><strong>${escapeHtml(link.title || hostnameOf(link.url))}</strong><small>${escapeHtml(link.url)}</small></span>
    <button class="icon-button" type="button" data-remove-link="${index}" aria-label="Remover link ${escapeHtml(link.title || hostnameOf(link.url))}">${icon('close')}</button>
  </li>`).join('');
  $('#draft-files').innerHTML = taskDraft.files.map((file, index) => `<li class="attachment">
    <span class="attachment-icon attachment-icon-file">${escapeHtml(fileKind(file.name))}</span>
    <span class="attachment-main"><strong>${escapeHtml(file.name)}</strong><small>${formatSize(file.size)}${file.file ? ' · será anexado ao salvar' : ''}</small></span>
    <button class="icon-button" type="button" data-remove-file="${index}" aria-label="Remover arquivo ${escapeHtml(file.name)}">${icon('close')}</button>
  </li>`).join('');
}

function renderDraftChecklist() {
  $('#draft-checks').innerHTML = taskDraft.checklist.map((item, index) => `<li class="check-row">
    <label class="check-item${item.done ? ' is-done' : ''}"><input type="checkbox" data-draft-check="${index}" ${item.done ? 'checked' : ''}><span>${escapeHtml(item.text)}</span></label>
    <button class="icon-button" type="button" data-remove-check="${index}" aria-label="Remover item ${escapeHtml(item.text)}">${icon('close')}</button>
  </li>`).join('');
}

function addPendingCheck() {
  const input = $('#check-input');
  const text = input.value.trim();
  if (!text) return;
  taskDraft.checklist.push({ id: uid(), text, done: false });
  input.value = '';
  renderDraftChecklist();
}

$('#add-check').addEventListener('click', () => { addPendingCheck(); $('#check-input').focus(); });
$('#check-input').addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); addPendingCheck(); }
});
$('#checklist-field').addEventListener('click', event => {
  const remove = event.target.closest('[data-remove-check]');
  if (remove) { taskDraft.checklist.splice(Number(remove.dataset.removeCheck), 1); renderDraftChecklist(); }
});
$('#checklist-field').addEventListener('change', event => {
  const box = event.target.closest('[data-draft-check]');
  if (!box) return;
  taskDraft.checklist[Number(box.dataset.draftCheck)].done = box.checked;
  box.closest('.check-item').classList.toggle('is-done', box.checked);
});

function showFieldError(id, message) {
  const element = $(id);
  element.textContent = message || '';
  element.hidden = !message;
}

// Retorna false apenas quando há um link digitado que não é válido.
function addPendingLink() {
  const urlInput = $('#link-url');
  const titleInput = $('#link-title');
  if (!urlInput.value.trim()) { showFieldError('#link-error', ''); return true; }
  const url = normalizeUrl(urlInput.value);
  if (!url) {
    showFieldError('#link-error', 'Digite um endereço válido, como https://exemplo.com');
    urlInput.focus();
    return false;
  }
  taskDraft.links.push({ id: uid(), title: titleInput.value.trim(), url });
  urlInput.value = '';
  titleInput.value = '';
  showFieldError('#link-error', '');
  renderDraftAttachments();
  return true;
}

function addPendingFiles(fileList) {
  const rejected = [];
  [...fileList].forEach(file => {
    if (file.size > MAX_FILE_SIZE) { rejected.push(`${file.name} (${formatSize(file.size)})`); return; }
    taskDraft.files.push({ id: uid(), name: file.name, size: file.size, type: file.type, file });
  });
  showFieldError('#file-error', rejected.length ? `Acima de 25 MB, não anexado: ${rejected.join(', ')}` : '');
  renderDraftAttachments();
}

$('#add-link').addEventListener('click', () => { addPendingLink(); $('#link-url').focus(); });
$('#link-url').addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); addPendingLink(); }
});
$('#link-title').addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); $('#link-url').focus(); }
});
$('#file-input').addEventListener('change', event => {
  addPendingFiles(event.target.files);
  event.target.value = '';
});
$('#attachments').addEventListener('click', event => {
  const removeLink = event.target.closest('[data-remove-link]');
  if (removeLink) { taskDraft.links.splice(Number(removeLink.dataset.removeLink), 1); renderDraftAttachments(); return; }
  const removeFile = event.target.closest('[data-remove-file]');
  if (removeFile) { taskDraft.files.splice(Number(removeFile.dataset.removeFile), 1); renderDraftAttachments(); }
});

const dropzone = $('#dropzone');
['dragenter', 'dragover'].forEach(name => dropzone.addEventListener(name, event => {
  event.preventDefault();
  dropzone.classList.add('is-dragging');
}));
['dragleave', 'drop'].forEach(name => dropzone.addEventListener(name, event => {
  event.preventDefault();
  dropzone.classList.remove('is-dragging');
}));
dropzone.addEventListener('drop', event => {
  if (event.dataTransfer && event.dataTransfer.files.length) addPendingFiles(event.dataTransfer.files);
});

function openTaskForm(task = null, options = {}) {
  const project = getProject(task ? task.projectId : currentProjectId);
  if (!project) return;
  editingTaskId = task ? task.id : null;
  taskForm.reset();

  const assignees = [...project.members];
  if (task && task.assignee && !assignees.includes(task.assignee)) assignees.push(task.assignee);
  const select = taskForm.elements.assignee;
  select.innerHTML = assignees.length
    ? `<option value="">Selecionar responsável</option>${assignees.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('')}`
    : '<option value="">Sem membros no projeto</option>';
  select.required = assignees.length > 0;
  const me = currentUser();
  const myName = me && assignees.find(name => normalizeText(name) === normalizeText(me.name));
  $('[data-assignee-required]').hidden = assignees.length === 0;

  const categories = [...new Set([...DEFAULT_CATEGORIES, ...projectTasks(project.id).map(item => item.category)])];
  $('#category-options').innerHTML = categories.map(name => `<option value="${escapeHtml(name)}"></option>`).join('');

  $('[data-dialog-title]').textContent = task ? 'Editar tarefa' : 'Nova tarefa';
  $('[data-task-submit]').textContent = task ? 'Salvar alterações' : 'Criar tarefa';

  if (task) {
    ['title', 'description', 'assignee', 'category', 'status', 'dueDate', 'createdAt', 'priority'].forEach(key => { taskForm.elements[key].value = task[key]; });
  } else {
    if (myName) select.value = myName;
    taskForm.elements.createdAt.value = todayISO();
    if (options.status) taskForm.elements.status.value = options.status;
  }

  taskDraft = {
    links: task ? task.links.map(link => ({ ...link })) : [],
    files: task ? task.files.map(file => ({ ...file })) : [],
    checklist: task ? task.checklist.map(item => ({ ...item })) : []
  };
  showFieldError('#date-error', '');
  showFieldError('#link-error', '');
  showFieldError('#file-error', '');
  renderDraftAttachments();
  renderDraftChecklist();
  taskDialog.showModal();
  taskDialog.scrollTop = 0;
  if (options.focusAttachments) {
    $('#attachments').scrollIntoView({ block: 'center' });
    $('#link-url').focus();
  } else {
    taskForm.elements.title.focus();
  }
}

taskForm.addEventListener('submit', async event => {
  event.preventDefault();
  const title = taskForm.elements.title.value.trim();
  const category = taskForm.elements.category.value.trim();
  if (!title) { taskForm.elements.title.focus(); return; }
  if (!category) { taskForm.elements.category.focus(); return; }
  if (taskForm.elements.assignee.required && !taskForm.elements.assignee.value) { taskForm.elements.assignee.focus(); return; }
  const createdAt = taskForm.elements.createdAt.value;
  const dueDate = taskForm.elements.dueDate.value;
  if (createdAt && dueDate && dueDate < createdAt) {
    showFieldError('#date-error', 'A data de término não pode ser anterior à data de criação.');
    taskForm.elements.dueDate.focus();
    return;
  }
  showFieldError('#date-error', '');
  if (!addPendingLink()) return;
  addPendingCheck();

  const submit = $('[data-task-submit]');
  submit.disabled = true;
  const existing = editingTaskId ? getTask(editingTaskId) : null;
  const newlyStored = [];
  try {
    for (const file of taskDraft.files) {
      if (file.file) { await fileStore.put(file.id, file.file); newlyStored.push(file.id); }
    }
  } catch {
    newlyStored.forEach(id => fileStore.remove(id).catch(() => {}));
    showFieldError('#file-error', 'Não foi possível guardar os arquivos neste navegador. Remova-os ou tente novamente.');
    submit.disabled = false;
    return;
  }

  const keptIds = new Set(taskDraft.files.map(file => file.id));
  const removedFiles = existing ? existing.files.filter(file => !keptIds.has(file.id)) : [];
  const data = {
    title,
    description: taskForm.elements.description.value.trim(),
    assignee: taskForm.elements.assignee.value,
    category,
    status: taskForm.elements.status.value,
    dueDate,
    createdAt,
    priority: taskForm.elements.priority.value,
    checklist: taskDraft.checklist.map(({ id, text, done }) => ({ id, text, done })),
    links: taskDraft.links.map(({ id, title: linkTitle, url }) => ({ id, title: linkTitle, url })),
    files: taskDraft.files.map(({ id, name, size, type }) => ({ id, name, size, type }))
  };

  if (existing) {
    const { status, ...rest } = data;
    Object.assign(existing, rest);
    setStatus(existing, status);
  } else {
    state.tasks.push({ id: uid(), projectId: currentProjectId, ...data, completedAt: data.status === 'done' ? todayISO() : '' });
  }
  if (saveState()) {
    await removeFiles(removedFiles);
    renderAll();
    taskDialog.close();
    showToast(existing ? 'Alterações salvas' : 'Tarefa criada');
  } else {
    newlyStored.forEach(id => fileStore.remove(id).catch(() => {}));
  }
  submit.disabled = false;
});

['createdAt', 'dueDate'].forEach(name => taskForm.elements[name].addEventListener('input', () => showFieldError('#date-error', '')));

taskDialog.addEventListener('close', () => {
  editingTaskId = null;
  taskDraft = { links: [], files: [], checklist: [] };
});

/* ---------- Formulário de projeto ---------- */
function renderSwatches(selected) {
  $('#project-swatches').innerHTML = PROJECT_COLORS.map(color => `<label class="swatch" title="${color.name}">
    <input type="radio" name="color" value="${color.value}" ${color.value === selected ? 'checked' : ''}>
    <span style="--c:${color.value}"><span class="visually-hidden">${color.name}</span></span>
  </label>`).join('');
}

function renderMemberChips() {
  $('#member-chips').innerHTML = memberDraft.length
    ? memberDraft.map((name, index) => `<li class="chip">${avatarHtml(name)}<span>${escapeHtml(name)}</span><button type="button" data-remove-member="${index}" aria-label="Remover ${escapeHtml(name)}">${icon('close', 14)}</button></li>`).join('')
    : '<li class="chip-empty">Nenhum membro adicionado.</li>';
}

function addMember() {
  const input = $('#member-input');
  const name = input.value.trim().replace(/\s+/g, ' ');
  if (!name) return;
  if (!memberDraft.some(member => member.toLowerCase() === name.toLowerCase())) memberDraft.push(name);
  input.value = '';
  renderMemberChips();
  input.focus();
}

$('#add-member').addEventListener('click', addMember);
$('#member-input').addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); addMember(); }
});
$('#member-chips').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-member]');
  if (!button) return;
  memberDraft.splice(Number(button.dataset.removeMember), 1);
  renderMemberChips();
});

function openProjectForm(project = null) {
  editingProjectId = project ? project.id : null;
  projectForm.reset();
  projectForm.elements.name.value = project ? project.name : '';
  projectForm.elements.description.value = project ? project.description : '';
  renderSwatches(project ? project.color : PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length].value);
  memberDraft = project ? [...project.members] : [currentUser() ? currentUser().name : PROFILE_NAME];
  renderMemberChips();
  $('[data-project-dialog-title]').textContent = project ? 'Editar projeto' : 'Novo projeto';
  $('[data-project-submit]').textContent = project ? 'Salvar alterações' : 'Criar projeto';
  $('[data-delete-project-from-dialog]').hidden = !project;
  projectDialog.showModal();
  projectForm.elements.name.focus();
}

projectForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = projectForm.elements.name.value.trim();
  if (!name) { projectForm.elements.name.focus(); return; }
  if ($('#member-input').value.trim()) addMember();
  const color = (projectForm.querySelector('input[name="color"]:checked') || {}).value || DEFAULT_COLOR;
  const data = { name, description: projectForm.elements.description.value.trim(), color, members: [...memberDraft] };

  if (editingProjectId) {
    Object.assign(getProject(editingProjectId), data);
    saveState();
    projectDialog.close();
    renderAll();
    if (currentProjectId) document.title = `${data.name} · Pauta`;
    showToast('Projeto atualizado');
  } else {
    const project = normalizeProject({ id: uid(), ...data, createdAt: Date.now() });
    state.projects.push(project);
    saveState();
    projectDialog.close();
    location.hash = `#/projeto/${project.id}`;
    showToast('Projeto criado');
  }
});

async function deleteProject(projectId) {
  const project = getProject(projectId);
  if (!project) return;
  const tasks = projectTasks(projectId);
  const files = tasks.reduce((sum, task) => sum + task.files.length, 0);
  const confirmed = await confirmAction({
    title: 'Excluir projeto?',
    messageHtml: `O projeto <strong>“${escapeHtml(project.name)}”</strong> será removido permanentemente, com ${plural(tasks.length, 'tarefa', 'tarefas')}${files ? ` e ${plural(files, 'arquivo anexado', 'arquivos anexados')}` : ''}. Essa ação não pode ser desfeita.`,
    confirmLabel: 'Excluir projeto'
  });
  if (!confirmed) return;
  state.tasks = state.tasks.filter(task => task.projectId !== projectId);
  state.projects = state.projects.filter(item => item.id !== projectId);
  saveState();
  if (currentProjectId === projectId) location.hash = '#/projetos'; else renderAll();
  await removeFiles(tasks.flatMap(task => task.files));
  showToast('Projeto excluído');
}

$('[data-delete-project-from-dialog]').addEventListener('click', () => {
  const projectId = editingProjectId;
  projectDialog.close();
  deleteProject(projectId);
});

projectGrid.addEventListener('click', event => {
  const menuButton = event.target.closest('[data-project-menu]');
  if (menuButton) { toggleMenuFor(menuButton); return; }
  const edit = event.target.closest('[data-edit-project]');
  if (edit) { closeMenus(); openProjectForm(getProject(edit.dataset.editProject)); return; }
  const remove = event.target.closest('[data-delete-project]');
  if (remove) { closeMenus(); deleteProject(remove.dataset.deleteProject); }
});

/* ---------- Backup ---------- */
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl) {
  const match = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(String(dataUrl));
  if (!match || !match[2]) throw new Error('Arquivo inválido');
  const binary = atob(match[3]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: match[1] });
}

async function exportBackup() {
  try {
    const files = {};
    for (const task of state.tasks) {
      for (const file of task.files) {
        const blob = await fileStore.get(file.id);
        if (blob) files[file.id] = await blobToDataUrl(blob);
      }
    }
    const payload = { app: 'pauta', version: 1, exportedAt: new Date().toISOString(), projects: state.projects, tasks: state.tasks, files };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pauta-backup-${todayISO()}.json`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    showToast('Backup exportado');
  } catch {
    showToast('Não foi possível exportar o backup.');
  }
}

async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { data = null; }
  if (!data || data.app !== 'pauta' || !Array.isArray(data.projects) || !Array.isArray(data.tasks)) {
    showToast('Este arquivo não é um backup do Pauta.');
    return;
  }
  const confirmed = await confirmAction({
    title: 'Restaurar backup?',
    messageHtml: `Os <strong>${plural(state.projects.length, 'projeto', 'projetos')}</strong> e <strong>${plural(state.tasks.length, 'tarefa', 'tarefas')}</strong> atuais serão substituídos por ${plural(data.projects.length, 'projeto', 'projetos')} e ${plural(data.tasks.length, 'tarefa', 'tarefas')} do arquivo. Essa ação não pode ser desfeita.`,
    confirmLabel: 'Restaurar'
  });
  if (!confirmed) return;

  try {
    const projects = data.projects.map(normalizeProject);
    const ids = new Set(projects.map(project => project.id));
    const tasks = data.tasks.map(normalizeTask).filter(task => ids.has(task.projectId));
    const stored = data.files && typeof data.files === 'object' ? data.files : {};
    for (const task of tasks) {
      const kept = [];
      for (const attachment of task.files) {
        if (!stored[attachment.id]) continue;
        await fileStore.put(attachment.id, dataUrlToBlob(stored[attachment.id]));
        kept.push(attachment);
      }
      task.files = kept;
    }
    const newIds = new Set(tasks.flatMap(task => task.files.map(attachment => attachment.id)));
    state.tasks.forEach(task => task.files.forEach(attachment => {
      if (!newIds.has(attachment.id)) fileStore.remove(attachment.id).catch(() => {});
    }));
    state = { projects, tasks };
    saveState();
    if (location.hash === '#/projetos') route(); else location.hash = '#/projetos';
    showToast('Backup restaurado');
  } catch {
    showToast('Não foi possível restaurar este backup.');
  }
}

$('[data-export-backup]').addEventListener('click', exportBackup);
$('[data-import-backup]').addEventListener('click', () => $('#backup-input').click());
$('#backup-input').addEventListener('change', event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (file) importBackup(file);
});

/* ---------- Login (perfil local) ---------- */
const loginScreen = $('#login-screen');
const loginForm = $('#login-form');

function renderProfile() {
  const user = currentUser();
  $('#profile').innerHTML = user ? `${avatarHtml(user.name)}
    <span class="profile-copy"><strong title="${escapeHtml(user.name)}">${escapeHtml(user.name)}</strong><small title="${escapeHtml(user.email)}">${escapeHtml(user.email || 'Perfil neste navegador')}</small></span>
    <button class="icon-button" type="button" data-sign-out aria-label="Sair e trocar de usuário" title="Trocar de usuário">${icon('logout', 18)}</button>` : '';
}

function renderLoginProfiles() {
  $('#login-existing').hidden = session.profiles.length === 0;
  $('#login-profiles').innerHTML = session.profiles.map(profile => `<li class="profile-row">
    <button class="profile-option" type="button" data-login-profile="${escapeHtml(profile.id)}">${avatarHtml(profile.name)}<span class="profile-option-copy"><strong>${escapeHtml(profile.name)}</strong><small>${escapeHtml(profile.email || 'Sem e-mail')}</small></span></button>
    <button class="icon-button" type="button" data-forget-profile="${escapeHtml(profile.id)}" aria-label="Remover o perfil de ${escapeHtml(profile.name)} deste navegador" title="Remover perfil (não apaga projetos nem tarefas)">${icon('close')}</button>
  </li>`).join('');
  $('#login-form-title').textContent = session.profiles.length ? 'Ou crie um novo perfil' : 'Crie o seu perfil';
}

function showLogin() {
  closeMenus();
  $$('dialog[open]').forEach(dialog => dialog.close());
  document.body.classList.remove('sidebar-open');
  document.body.classList.add('is-logged-out');
  loginForm.reset();
  showFieldError('#login-error', '');
  renderLoginProfiles();
  loginScreen.hidden = false;
  const firstProfile = $('[data-login-profile]');
  (firstProfile && !loginForm.elements.name.value ? firstProfile : loginForm.elements.name).focus();
}

function signIn(profile) {
  session.currentId = profile.id;
  saveSession();
  loginScreen.hidden = true;
  document.body.classList.remove('is-logged-out');
  renderProfile();
  route();
  showToast(`Olá, ${profile.name.split(' ')[0]}!`);
}

function signOut() {
  session.currentId = null;
  saveSession();
  setMyTasks(false);
  showLogin();
}

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = loginForm.elements.name.value.trim().replace(/\s+/g, ' ');
  const email = loginForm.elements.email.value.trim();
  if (!name) { showFieldError('#login-error', 'Digite o seu nome.'); loginForm.elements.name.focus(); return; }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('#login-error', 'Digite um e-mail válido ou deixe o campo em branco.'); loginForm.elements.email.focus(); return; }
  let profile = session.profiles.find(item => normalizeText(item.name) === normalizeText(name));
  if (profile) {
    if (email) profile.email = email;
  } else {
    profile = { id: uid(), name, email };
    session.profiles.push(profile);
  }
  signIn(profile);
});

loginScreen.addEventListener('click', event => {
  const choose = event.target.closest('[data-login-profile]');
  if (choose) { signIn(session.profiles.find(profile => profile.id === choose.dataset.loginProfile)); return; }
  const forget = event.target.closest('[data-forget-profile]');
  if (forget) {
    session.profiles = session.profiles.filter(profile => profile.id !== forget.dataset.forgetProfile);
    saveSession();
    renderLoginProfiles();
  }
});

document.addEventListener('click', event => {
  if (event.target.closest('[data-sign-out]')) signOut();
});

/* ---------- Botões globais ---------- */
document.addEventListener('click', event => {
  if (event.target.closest('[data-open-project-form]')) openProjectForm();
  if (event.target.closest('[data-edit-current-project]')) openProjectForm(getProject(currentProjectId));
  const taskButton = event.target.closest('[data-open-task-form]');
  if (taskButton && currentProjectId) openTaskForm();
  if (event.target.closest('[data-toggle-sidebar]')) setSidebarOpen(!sidebarIsOpen());
  if (event.target.closest('[data-close-sidebar]')) setSidebarOpen(false);
});

[taskDialog, projectDialog, detailDialog, confirmDialog].forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close('cancel');
    if (event.target.closest('[data-close-dialog]')) dialog.close('cancel');
  });
});

/* ---------- Início ---------- */
function hydrateIcons() {
  const put = (selector, name, label, size = 16) => $$(selector).forEach(element => {
    element.innerHTML = `${icon(name, size)}${label ? `<span>${label}</span>` : ''}`;
  });
  put('.menu-toggle', 'menu', '', 20);
  put('.icon-button[data-open-project-form]', 'plus', '', 18);
  put('.dialog-close', 'close', '', 18);
  put('[data-nav-overview]', 'grid', 'Meus projetos', 18);
  put('.topbar [data-edit-current-project]', 'edit', 'Editar projeto');
  put('.topbar [data-open-task-form]', 'plus', 'Adicionar tarefa');
  put('[data-overview-action]', 'plus', 'Novo projeto');
  put('#empty-project [data-open-task-form]', 'plus', 'Adicionar tarefa');
  put('.dropzone-title', 'paperclip', 'Escolher arquivos');
  put('[data-export-backup]', 'download', 'Exportar backup', 18);
  put('[data-import-backup]', 'upload', 'Importar backup', 18);
  $$('[data-icon]').forEach(element => element.insertAdjacentHTML('afterbegin', icon(element.dataset.icon, 15)));
  $('.confirm-dialog .dialog-close').setAttribute('formnovalidate', '');
}

hydrateIcons();
buildBoard();
route();
cleanupOrphanFiles();
if (currentUser()) renderProfile(); else showLogin();
