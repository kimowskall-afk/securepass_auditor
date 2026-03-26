const DEMO_DATA = [
  { id: 'ACC-001', site: 'University Portal', username: 'student@example.ac.uk', password: 'Campus2026!', category: 'Education', notes: 'Course portal' },
  { id: 'ACC-002', site: 'Cloud Storage', username: 'faheem.security', password: 'CloudDrive7', category: 'Work', notes: 'Project files' },
  { id: 'ACC-003', site: 'Online Banking', username: 'secureuser88', password: 'Q!2mZ9@wL4#1', category: 'Finance', notes: 'High-value account' },
  { id: 'ACC-004', site: 'Streaming', username: 'weekend.viewer', password: 'CloudDrive7', category: 'Entertainment', notes: 'Reused on purpose for demo' },
  { id: 'ACC-005', site: 'Social Media', username: 'faheem.social', password: 'abc123', category: 'Social', notes: 'Weak demo account' }
];

const state = { accounts: [], visiblePasswords: new Set() };
const storageKey = 'securepass-auditor-dataset';

const refs = {
  fileInput: document.getElementById('fileInput'),
  loadDemoBtn: document.getElementById('loadDemoBtn'),
  exportBtn: document.getElementById('exportBtn'),
  clearBtn: document.getElementById('clearBtn'),
  saveBrowserBtn: document.getElementById('saveBrowserBtn'),
  searchInput: document.getElementById('searchInput'),
  strengthFilter: document.getElementById('strengthFilter'),
  reuseFilter: document.getElementById('reuseFilter'),
  tableBody: document.getElementById('accountTableBody'),
  insightCards: document.getElementById('insightCards'),
  totalMetric: document.getElementById('totalMetric'),
  weakMetric: document.getElementById('weakMetric'),
  reuseMetric: document.getElementById('reuseMetric'),
  uniqueMetric: document.getElementById('uniqueMetric'),
  form: document.getElementById('accountForm'),
  accountId: document.getElementById('accountId'),
  siteInput: document.getElementById('siteInput'),
  usernameInput: document.getElementById('usernameInput'),
  categoryInput: document.getElementById('categoryInput'),
  notesInput: document.getElementById('notesInput'),
  passwordInput: document.getElementById('passwordInput'),
  togglePasswordBtn: document.getElementById('togglePasswordBtn'),
  generateBtn: document.getElementById('generateBtn'),
  resetFormBtn: document.getElementById('resetFormBtn')
};

function evaluateStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 2) return 'weak';
  if (score <= 4) return 'moderate';
  return 'strong';
}

function hydrateAccounts(accounts) {
  const counts = {};
  accounts.forEach(account => { counts[account.password] = (counts[account.password] || 0) + 1; });
  return accounts.map(account => ({
    ...account,
    id: account.id || crypto.randomUUID(),
    health: evaluateStrength(account.password),
    reuse: counts[account.password] > 1 ? 'reused' : 'unique',
    updatedAt: new Date().toISOString()
  }));
}

function setAccounts(accounts) {
  state.accounts = hydrateAccounts(accounts);
  render();
}

function getFilteredAccounts() {
  const term = refs.searchInput.value.toLowerCase().trim();
  return state.accounts.filter(account => {
    const matchesTerm = !term || [account.site, account.username, account.category, account.notes || '']
      .join(' ').toLowerCase().includes(term);
    const matchesStrength = refs.strengthFilter.value === 'all' || account.health === refs.strengthFilter.value;
    const matchesReuse = refs.reuseFilter.value === 'all' || account.reuse === refs.reuseFilter.value;
    return matchesTerm && matchesStrength && matchesReuse;
  });
}

function metricText() {
  const total = state.accounts.length;
  const weak = state.accounts.filter(a => a.health === 'weak').length;
  const reused = state.accounts.filter(a => a.reuse === 'reused').length;
  const uniqueRatio = total ? Math.round(((total - reused) / total) * 100) : 0;
  refs.totalMetric.textContent = total;
  refs.weakMetric.textContent = weak;
  refs.reuseMetric.textContent = reused;
  refs.uniqueMetric.textContent = `${uniqueRatio}%`;
}

function badge(label, type) {
  return `<span class="badge ${type}">${label}</span>`;
}

function maskPassword(id, password) {
  return state.visiblePasswords.has(id) ? password : '••••••••••';
}

function renderTable() {
  const rows = getFilteredAccounts();
  refs.tableBody.innerHTML = '';
  if (!rows.length) {
    refs.tableBody.innerHTML = `<tr><td colspan="6" class="empty-state">No accounts match the current filters.</td></tr>`;
    return;
  }
  rows.forEach(account => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <strong>${account.site}</strong><br>
        <small>${maskPassword(account.id, account.password)}</small>
      </td>
      <td>${account.username}</td>
      <td>${account.category}</td>
      <td>${badge(account.health.charAt(0).toUpperCase() + account.health.slice(1), account.health)}</td>
      <td>${badge(account.reuse === 'reused' ? 'Reused' : 'Unique', account.reuse)}</td>
      <td>
        <div class="action-row">
          <button class="action-mini" data-action="toggle" data-id="${account.id}">${state.visiblePasswords.has(account.id) ? 'Hide' : 'Show'}</button>
          <button class="action-mini" data-action="edit" data-id="${account.id}">Edit</button>
          <button class="action-mini delete" data-action="delete" data-id="${account.id}">Delete</button>
        </div>
      </td>`;
    refs.tableBody.appendChild(tr);
  });
}

function insightMessage() {
  const weakCount = state.accounts.filter(a => a.health === 'weak').length;
  const reused = state.accounts.filter(a => a.reuse === 'reused');
  const financeStrong = state.accounts.filter(a => a.category.toLowerCase() === 'finance' && a.health === 'strong').length;
  const messages = [];
  if (reused.length) messages.push({ title: `${reused.length} account${reused.length > 1 ? 's' : ''} use repeated passwords`, body: 'Move reused credentials to unique generated passwords to reduce cascade risk.' });
  if (financeStrong) messages.push({ title: `${financeStrong} finance account${financeStrong > 1 ? 's' : ''} should stay strong`, body: 'High-value services should keep unique high-entropy passwords and avoid reuse.' });
  if (weakCount) messages.push({ title: 'Weak passwords need immediate attention', body: 'Short or predictable passwords should be replaced before exporting the cleaned dataset.' });
  messages.push({ title: 'Export after cleaning the dataset', body: 'The revised file can be downloaded as JSON for submission evidence or further testing.' });
  refs.insightCards.innerHTML = messages.map(item => `<article class="insight"><h3>${item.title}</h3><p>${item.body}</p></article>`).join('');
}

function render() {
  metricText();
  renderTable();
  insightMessage();
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(state.accounts, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'securepass-auditor-export.json';
  link.click();
  URL.revokeObjectURL(url);
}

function saveToBrowser() {
  localStorage.setItem(storageKey, JSON.stringify(state.accounts));
  alert('Working dataset saved to browser storage.');
}

function resetForm() {
  refs.form.reset();
  refs.accountId.value = '';
  refs.passwordInput.type = 'password';
  refs.togglePasswordBtn.textContent = 'Show';
}

function fillForm(account) {
  refs.accountId.value = account.id;
  refs.siteInput.value = account.site;
  refs.usernameInput.value = account.username;
  refs.categoryInput.value = account.category;
  refs.notesInput.value = account.notes || '';
  refs.passwordInput.value = account.password;
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
  let value = '';
  for (let i = 0; i < 14; i += 1) value += chars[Math.floor(Math.random() * chars.length)];
  refs.passwordInput.value = value;
}

refs.loadDemoBtn.addEventListener('click', () => setAccounts(DEMO_DATA));
refs.exportBtn.addEventListener('click', downloadJson);
refs.saveBrowserBtn.addEventListener('click', saveToBrowser);
refs.clearBtn.addEventListener('click', () => {
  if (!confirm('Clear all working data?')) return;
  state.visiblePasswords.clear();
  localStorage.removeItem(storageKey);
  setAccounts([]);
  resetForm();
});
refs.searchInput.addEventListener('input', render);
refs.strengthFilter.addEventListener('change', render);
refs.reuseFilter.addEventListener('change', render);
refs.togglePasswordBtn.addEventListener('click', () => {
  const isHidden = refs.passwordInput.type === 'password';
  refs.passwordInput.type = isHidden ? 'text' : 'password';
  refs.togglePasswordBtn.textContent = isHidden ? 'Hide' : 'Show';
});
refs.generateBtn.addEventListener('click', generatePassword);
refs.resetFormBtn.addEventListener('click', resetForm);

refs.fileInput.addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed)) throw new Error('JSON root must be an array');
      setAccounts(parsed);
      alert('JSON imported successfully.');
    } catch (error) {
      alert(`Import failed: ${error.message}`);
    }
  };
  reader.readAsText(file);
});

refs.tableBody.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.dataset.id;
  const action = button.dataset.action;
  const account = state.accounts.find(item => item.id === id);
  if (!account) return;
  if (action === 'toggle') {
    if (state.visiblePasswords.has(id)) state.visiblePasswords.delete(id); else state.visiblePasswords.add(id);
    renderTable();
  }
  if (action === 'edit') fillForm(account);
  if (action === 'delete') {
    if (!confirm(`Delete ${account.site}?`)) return;
    setAccounts(state.accounts.filter(item => item.id !== id));
  }
});

refs.form.addEventListener('submit', event => {
  event.preventDefault();
  const account = {
    id: refs.accountId.value || crypto.randomUUID(),
    site: refs.siteInput.value.trim(),
    username: refs.usernameInput.value.trim(),
    category: refs.categoryInput.value.trim(),
    notes: refs.notesInput.value.trim(),
    password: refs.passwordInput.value.trim()
  };
  if (!account.site || !account.username || !account.category || !account.password) {
    alert('Please complete the required fields.');
    return;
  }
  const existing = state.accounts.findIndex(item => item.id === account.id);
  if (existing >= 0) {
    const updated = [...state.accounts];
    updated[existing] = account;
    setAccounts(updated);
  } else {
    setAccounts([...state.accounts, account]);
  }
  resetForm();
});

Array.from(document.querySelectorAll('.nav-link')).forEach(button => {
  button.addEventListener('click', () => {
    Array.from(document.querySelectorAll('.nav-link')).forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    document.getElementById(button.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

(function init() {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    try { setAccounts(JSON.parse(saved)); return; } catch (_) {}
  }
  setAccounts(DEMO_DATA);
})();
