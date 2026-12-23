const STORAGE_KEY = 'migrainelog_entries_v1';
const THEME_KEY = 'migrainelog_theme_v1';

const DEFAULT_SYMPTOMS = [
  'Light Sensitivity', 'Sound Sensitivity', 'Throbbing Pain',
  'Nausea', 'Neck Stiffness', 'Visual Aura', 'Dizziness', 'Eye Strain'
];

const DEFAULT_TRIGGERS = [
  'Sun / Glare', 'Long Drive', 'Dehydration', 'Skipped Meal',
  'Poor Sleep', 'Stress / Let-down', 'Screen Time', 'Caffeine Shift',
  'Heat / Weather', 'Neck Tension'
];

const DEFAULT_RELIEF = [
  'Dark Quiet Room', 'Cold Compress', 'ORS / Electrolytes',
  'Water', 'Sleep / Nap', 'Painkiller (OTC)', 'Prescription Med', 'Neck Stretch'
];

let entries = loadEntries();
let customTriggers = [];
let activeRange = '30';

// --- Storage Helpers ---
function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2400);
}

// --- Theme ---
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(saved);
  document.getElementById('themeToggle').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem(THEME_KEY, next);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f172a' : '#ffffff');
}

// --- Navigation ---
function initNav() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
}

function switchView(viewName) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
  document.getElementById(`view-${viewName}`).classList.add('active');
  document.querySelector(`.nav-item[data-view="${viewName}"]`).classList.add('active');
  window.scrollTo(0, 0);

  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'history') renderHistory();
  if (viewName === 'data') renderDoctorSummary();
}

// --- Chips & Form ---
function renderChips(containerId, items, selectedList = []) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  items.forEach((item) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (selectedList.includes(item) ? ' selected' : '');
    chip.textContent = item;
    chip.addEventListener('click', () => chip.classList.toggle('selected'));
    container.appendChild(chip);
  });
}

function getSelectedChips(containerId) {
  return Array.from(document.querySelectorAll(`#${containerId} .chip.selected`)).map((c) => c.textContent);
}

function updatePainBadge(val) {
  const badge = document.getElementById('painBadge');
  const num = Number(val);
  let label = 'Mild';
  let bg = 'rgba(52, 211, 153, 0.2)';
  let color = '#34d399';
  if (num >= 4 && num <= 6) {
    label = 'Moderate';
    bg = 'rgba(251, 191, 36, 0.2)';
    color = '#fbbf24';
  } else if (num >= 7) {
    label = 'Severe';
    bg = 'rgba(248, 113, 113, 0.2)';
    color = '#f87171';
  }
  badge.textContent = `${num} / 10 — ${label}`;
  badge.style.background = bg;
  badge.style.color = color;
}

function resetForm() {
  const form = document.getElementById('migraineForm');
  form.reset();
  document.getElementById('editId').value = '';
  document.getElementById('formHeading').textContent = 'Log Migraine Episode';
  document.getElementById('saveBtn').textContent = 'Save Episode';
  document.getElementById('cancelEditBtn').style.display = 'none';

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('entryDate').value = `${yyyy}-${mm}-${dd}`;
  document.getElementById('entryTime').value = `${hh}:${min}`;
  document.getElementById('painLevel').value = 5;
  updatePainBadge(5);

  renderChips('symptomChips', DEFAULT_SYMPTOMS);
  renderChips('triggerChips', [...DEFAULT_TRIGGERS, ...customTriggers]);
  renderChips('reliefChips', DEFAULT_RELIEF);
}

function initForm() {
  resetForm();

  document.getElementById('painLevel').addEventListener('input', (e) => updatePainBadge(e.target.value));

  document.getElementById('addCustomTriggerBtn').addEventListener('click', () => {
    const input = document.getElementById('customTriggerInput');
    const val = input.value.trim();
    if (!val) return;
    if (!DEFAULT_TRIGGERS.includes(val) && !customTriggers.includes(val)) {
      customTriggers.push(val);
    }
    const current = getSelectedChips('triggerChips');
    if (!current.includes(val)) current.push(val);
    renderChips('triggerChips', [...DEFAULT_TRIGGERS, ...customTriggers], current);
    input.value = '';
  });

  document.getElementById('cancelEditBtn').addEventListener('click', () => {
    resetForm();
    switchView('history');
  });

  document.getElementById('migraineForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('editId').value;
    const reliefActions = getSelectedChips('reliefChips');
    let medTaken = document.getElementById('medTaken').value === 'yes';
    if (reliefActions.includes('Painkiller (OTC)') || reliefActions.includes('Prescription Med')) {
      medTaken = true;
    }

    const record = {
      id: editId || String(Date.now()),
      date: document.getElementById('entryDate').value,
      time: document.getElementById('entryTime').value,
      duration: parseFloat(document.getElementById('durationHrs').value) || 0,
      pain: parseInt(document.getElementById('painLevel').value, 10),
      side: document.getElementById('painSide').value,
      symptoms: getSelectedChips('symptomChips'),
      triggers: getSelectedChips('triggerChips'),
      relief: reliefActions,
      medTaken,
      medName: document.getElementById('medName').value.trim(),
      result: document.getElementById('reliefResult').value,
      reliefTime: parseFloat(document.getElementById('reliefTime').value) || 0,
      notes: document.getElementById('entryNotes').value.trim()
    };

    if (editId) {
      const idx = entries.findIndex((x) => x.id === editId);
      if (idx !== -1) entries[idx] = record;
      showToast('Episode updated');
    } else {
      entries.unshift(record);
      showToast('Episode saved');
    }

    entries.sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
    saveEntries();
    resetForm();
    switchView('dashboard');
  });
}

function editEntry(id) {
  const item = entries.find((x) => x.id === id);
  if (!item) return;

  // Include any custom triggers from this entry
  (item.triggers || []).forEach((t) => {
    if (!DEFAULT_TRIGGERS.includes(t) && !customTriggers.includes(t)) customTriggers.push(t);
  });

  document.getElementById('editId').value = item.id;
  document.getElementById('formHeading').textContent = 'Edit Migraine Episode';
  document.getElementById('saveBtn').textContent = 'Update Episode';
  document.getElementById('cancelEditBtn').style.display = 'inline-flex';

  document.getElementById('entryDate').value = item.date;
  document.getElementById('entryTime').value = item.time;
  document.getElementById('durationHrs').value = item.duration || '';
  document.getElementById('painLevel').value = item.pain;
  updatePainBadge(item.pain);
  document.getElementById('painSide').value = item.side;
  document.getElementById('medTaken').value = item.medTaken ? 'yes' : 'no';
  document.getElementById('medName').value = item.medName || '';
  document.getElementById('reliefResult').value = item.result;
  document.getElementById('reliefTime').value = item.reliefTime || '';
  document.getElementById('entryNotes').value = item.notes || '';

  renderChips('symptomChips', DEFAULT_SYMPTOMS, item.symptoms || []);
  renderChips('triggerChips', [...DEFAULT_TRIGGERS, ...customTriggers], item.triggers || []);
  renderChips('reliefChips', DEFAULT_RELIEF, item.relief || []);

  switchView('log');
}

function deleteEntry(id) {
  if (!confirm('Delete this migraine log entry?')) return;
  entries = entries.filter((x) => x.id !== id);
  saveEntries();
  renderHistory();
  showToast('Entry deleted');
}

// --- Dashboard ---
function filterByRange(list, range) {
  if (range === 'all') return list;
  const days = parseInt(range, 10);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutStr = cutoff.toISOString().slice(0, 10);
  return list.filter((e) => e.date >= cutStr);
}

function renderDashboard() {
  const filtered = filterByRange(entries, activeRange);
  const last30 = filterByRange(entries, '30');

  // KPIs
  document.getElementById('kpiTotal').textContent = filtered.length;
  document.getElementById('kpiFreqSub').textContent = activeRange === 'all' ? 'All recorded' : `Last ${activeRange} days`;

  if (filtered.length > 0) {
    const avgPain = (filtered.reduce((s, e) => s + e.pain, 0) / filtered.length).toFixed(1);
    document.getElementById('kpiPain').textContent = `${avgPain}/10`;

    const durItems = filtered.filter((e) => e.duration > 0);
    const avgDur = durItems.length ? (durItems.reduce((s, e) => s + e.duration, 0) / durItems.length).toFixed(1) : '—';
    document.getElementById('kpiDuration').textContent = avgDur === '—' ? '—' : `${avgDur}h`;
  } else {
    document.getElementById('kpiPain').textContent = '—';
    document.getElementById('kpiDuration').textContent = '—';
  }

  // Unique medication days in last 30 days
  const medDaySet = new Set(last30.filter((e) => e.medTaken).map((e) => e.date));
  const medDays = medDaySet.size;
  const medEl = document.getElementById('kpiMedDays');
  medEl.textContent = medDays;
  medEl.className = 'kpi-value ' + (medDays >= 10 ? 'kpi-danger' : medDays >= 7 ? 'kpi-warn' : 'kpi-good');

  const alertBox = document.getElementById('medOveruseAlert');
  if (medDays >= 8) {
    alertBox.style.display = 'block';
    alertBox.textContent = `Heads up: You logged acute painkiller/medication use on ${medDays} days in the last 30 days. Frequent use (often 8–10+ days/month) can contribute to rebound headaches—worth mentioning at a doctor visit.`;
  } else {
    alertBox.style.display = 'none';
  }

  renderMonthlyChart();
  renderTriggerChart(filtered);
  renderReliefChart(filtered);
  renderTimeChart(filtered);
}

function renderMonthlyChart() {
  const container = document.getElementById('monthlyChart');
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('default', { month: 'short' });
    const monthEntries = entries.filter((e) => e.date.startsWith(key));
    const medDays = new Set(monthEntries.filter((e) => e.medTaken).map((e) => e.date)).size;
    months.push({ label, count: monthEntries.length, medDays });
  }

  const maxVal = Math.max(1, ...months.map((m) => Math.max(m.count, m.medDays)));
  container.innerHTML = months.map((m) => {
    const hAttacks = Math.round((m.count / maxVal) * 95);
    const hMeds = Math.round((m.medDays / maxVal) * 95);
    return `
      <div class="month-col">
        <div class="month-val">${m.count}</div>
        <div class="month-bars">
          <div class="m-bar attacks" style="height:${Math.max(3, hAttacks)}px" title="${m.count} attacks"></div>
          <div class="m-bar meds" style="height:${Math.max(3, hMeds)}px" title="${m.medDays} med days"></div>
        </div>
        <div class="month-lbl">${m.label}</div>
      </div>
    `;
  }).join('');
}

function renderTriggerChart(list) {
  const container = document.getElementById('triggerChart');
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">Log a few episodes to see your top trigger patterns.</div>';
    return;
  }
  const counts = {};
  list.forEach((e) => (e.triggers || []).forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!sorted.length) {
    container.innerHTML = '<div class="empty-state">No triggers tagged yet.</div>';
    return;
  }
  container.innerHTML = sorted.map(([name, count]) => {
    const pct = Math.round((count / list.length) * 100);
    return `
      <div class="bar-row">
        <div class="bar-meta"><span>${name}</span><span>${count} (${pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');
}

function renderReliefChart(list) {
  const container = document.getElementById('reliefChart');
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">No relief data yet.</div>';
    return;
  }
  const stats = {};
  list.forEach((e) => {
    const helped = e.result === 'Helped Completely' || e.result === 'Partial Relief';
    (e.relief || []).forEach((r) => {
      if (!stats[r]) stats[r] = { total: 0, helped: 0 };
      stats[r].total++;
      if (helped) stats[r].helped++;
    });
  });
  const sorted = Object.entries(stats)
    .map(([name, s]) => ({ name, total: s.total, rate: Math.round((s.helped / s.total) * 100) }))
    .sort((a, b) => b.rate - a.rate || b.total - a.total)
    .slice(0, 5);

  if (!sorted.length) {
    container.innerHTML = '<div class="empty-state">Tag what you tried to see what works best.</div>';
    return;
  }
  container.innerHTML = sorted.map((item) => `
    <div class="bar-row">
      <div class="bar-meta"><span>${item.name} (${item.total}x)</span><span>${item.rate}% helped</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${item.rate}%;background:var(--success);"></div></div>
    </div>
  `).join('');
}

function renderTimeChart(list) {
  const container = document.getElementById('timeChart');
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">No timing data yet.</div>';
    return;
  }
  const buckets = {
    'Morning (5 AM – 12 PM)': 0,
    'Afternoon (12 PM – 5 PM)': 0,
    'Evening (5 PM – 10 PM)': 0,
    'Night (10 PM – 5 AM)': 0
  };
  list.forEach((e) => {
    const hr = parseInt((e.time || '12:00').split(':')[0], 10);
    if (hr >= 5 && hr < 12) buckets['Morning (5 AM – 12 PM)']++;
    else if (hr >= 12 && hr < 17) buckets['Afternoon (12 PM – 5 PM)']++;
    else if (hr >= 17 && hr < 22) buckets['Evening (5 PM – 10 PM)']++;
    else buckets['Night (10 PM – 5 AM)']++;
  });
  container.innerHTML = Object.entries(buckets).map(([label, count]) => {
    const pct = Math.round((count / list.length) * 100);
    return `
      <div class="bar-row">
        <div class="bar-meta"><span>${label}</span><span>${count} (${pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');
}

// --- History ---
function renderHistory() {
  const query = document.getElementById('searchHistory').value.trim().toLowerCase();
  const sev = document.getElementById('filterSeverity').value;
  const container = document.getElementById('historyList');

  const filtered = entries.filter((e) => {
    if (sev === 'mild' && e.pain > 3) return false;
    if (sev === 'moderate' && (e.pain < 4 || e.pain > 6)) return false;
    if (sev === 'severe' && e.pain < 7) return false;
    if (query) {
      const hay = [
        e.date, e.side, e.medName, e.notes, e.result,
        ...(e.triggers || []), ...(e.symptoms || []), ...(e.relief || [])
      ].join(' ').toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    container.innerHTML = '<div class="card empty-state">No matching episodes found. Tap ➕ Log to record an attack or load sample data in ⚙️ Data.</div>';
    return;
  }

  container.innerHTML = filtered.map((e) => {
    const painColor = e.pain >= 7 ? '#f87171' : e.pain >= 4 ? '#fbbf24' : '#34d399';
    const painBg = e.pain >= 7 ? 'rgba(248,113,113,0.18)' : e.pain >= 4 ? 'rgba(251,191,36,0.18)' : 'rgba(52,211,153,0.18)';
    return `
      <div class="entry-card">
        <div class="entry-top">
          <div>
            <div class="entry-date">${e.date} at ${e.time}</div>
            <div class="entry-meta">${e.side}${e.duration ? ` • ${e.duration} hrs` : ''} • ${e.result}</div>
          </div>
          <span class="pain-badge" style="background:${painBg};color:${painColor};">${e.pain}/10</span>
        </div>
        ${(e.triggers || []).length ? `<div class="tag-list">${e.triggers.map((t) => `<span class="tag trigger">⚡ ${t}</span>`).join('')}</div>` : ''}
        ${(e.symptoms || []).length ? `<div class="tag-list">${e.symptoms.map((s) => `<span class="tag">${s}</span>`).join('')}</div>` : ''}
        ${(e.relief || []).length ? `<div class="tag-list">${e.relief.map((r) => `<span class="tag relief">✓ ${r}</span>`).join('')}</div>` : ''}
        ${e.medName ? `<div class="entry-meta" style="margin-top:4px;">💊 ${e.medName}</div>` : ''}
        ${e.notes ? `<div class="entry-meta" style="margin-top:4px;">📝 ${e.notes}</div>` : ''}
        <div class="entry-actions">
          <button class="btn btn-secondary btn-sm" onclick="editEntry('${e.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteEntry('${e.id}')">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

// --- Doctor Summary & Backup ---
function renderDoctorSummary() {
  const recent = filterByRange(entries, '90');
  const pre = document.getElementById('doctorSummary');
  if (!recent.length) {
    pre.textContent = 'No episodes logged in the last 90 days yet.';
    return;
  }
  const avgPain = (recent.reduce((s, e) => s + e.pain, 0) / recent.length).toFixed(1);
  const durItems = recent.filter((e) => e.duration > 0);
  const avgDur = durItems.length ? (durItems.reduce((s, e) => s + e.duration, 0) / durItems.length).toFixed(1) : 'N/A';
  const medDays30 = new Set(filterByRange(entries, '30').filter((e) => e.medTaken).map((e) => e.date)).size;

  const tCounts = {};
  recent.forEach((e) => (e.triggers || []).forEach((t) => { tCounts[t] = (tCounts[t] || 0) + 1; }));
  const topTriggers = Object.entries(tCounts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} (${v})`).join(', ') || 'None recorded';

  const rCounts = {};
  recent.filter((e) => e.result === 'Helped Completely' || e.result === 'Partial Relief')
    .forEach((e) => (e.relief || []).forEach((r) => { rCounts[r] = (rCounts[r] || 0) + 1; }));
  const topRelief = Object.entries(rCounts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} (${v})`).join(', ') || 'None recorded';

  pre.textContent =
`MIGRAINE LOG SUMMARY (Last 90 Days)
Generated: ${new Date().toISOString().slice(0, 10)}
----------------------------------------
• Total Episodes: ${recent.length}
• Average Severity: ${avgPain} / 10
• Average Duration: ${avgDur} hours
• Acute Medication Days (Last 30d): ${medDays30}
• Top Triggers: ${topTriggers}
• Most Helpful Measures: ${topRelief}

Recent Episodes:
` + recent.slice(0, 5).map((e) => `- ${e.date} ${e.time}: ${e.pain}/10 (${e.side}, ${e.duration || '?'}h) | Triggers: ${(e.triggers || []).join(', ') || '-'} | Result: ${e.result}`).join('\n');
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function initDataTools() {
  document.getElementById('copySummaryBtn').addEventListener('click', async () => {
    const txt = document.getElementById('doctorSummary').textContent;
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Summary copied to clipboard');
    } catch {
      showToast('Copy failed — select text manually');
    }
  });

  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    if (!entries.length) return showToast('No data to export');
    const headers = ['Date', 'Start Time', 'Duration (hrs)', 'Pain (1-10)', 'Side', 'Symptoms', 'Triggers', 'Relief Actions', 'Med Taken', 'Med Details', 'Result', 'Relief Time (hrs)', 'Notes'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = entries.map((e) => [
      e.date, e.time, e.duration, e.pain, e.side,
      (e.symptoms || []).join('; '),
      (e.triggers || []).join('; '),
      (e.relief || []).join('; '),
      e.medTaken ? 'Yes' : 'No',
      e.medName, e.result, e.reliefTime, e.notes
    ].map(esc).join(','));
    downloadFile(`migraine-log-${new Date().toISOString().slice(0, 10)}.csv`, [headers.join(','), ...rows].join('\n'), 'text/csv');
    showToast('CSV exported');
  });

  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    downloadFile(`migraine-log-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(entries, null, 2), 'application/json');
    showToast('JSON backup saved');
  });

  document.getElementById('importJsonInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        entries = parsed;
        saveEntries();
        renderDashboard();
        renderDoctorSummary();
        showToast(`Restored ${entries.length} entries`);
      } catch {
        showToast('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('loadSampleBtn').addEventListener('click', () => {
    const today = new Date();
    const daysAgo = (n) => {
      const d = new Date(today);
      d.setDate(d.getDate() - n);
      return d.toISOString().slice(0, 10);
    };
    entries = [
      {
        id: 'sample-1', date: daysAgo(1), time: '17:30', duration: 4, pain: 7,
        side: 'Right Temple', symptoms: ['Light Sensitivity', 'Throbbing Pain', 'Eye Strain'],
        triggers: ['Sun / Glare', 'Long Drive', 'Dehydration'],
        relief: ['Dark Quiet Room', 'ORS / Electrolytes', 'Painkiller (OTC)'],
        medTaken: true, medName: 'OTC painkiller 6:00 PM', result: 'Helped Completely', reliefTime: 1.5,
        notes: 'Long afternoon drive in bright sun; eased after electrolytes and dark room.'
      },
      {
        id: 'sample-2', date: daysAgo(9), time: '14:15', duration: 3, pain: 6,
        side: 'Forehead / Eyes', symptoms: ['Light Sensitivity', 'Neck Stiffness'],
        triggers: ['Screen Time', 'Skipped Meal', 'Neck Tension'],
        relief: ['Water', 'Dark Quiet Room', 'Neck Stretch'],
        medTaken: false, medName: '', result: 'Partial Relief', reliefTime: 2,
        notes: 'Back-to-back laptop work without lunch.'
      },
      {
        id: 'sample-3', date: daysAgo(19), time: '09:00', duration: 5, pain: 8,
        side: 'Left Temple', symptoms: ['Light Sensitivity', 'Sound Sensitivity', 'Nausea'],
        triggers: ['Poor Sleep', 'Stress / Let-down', 'Caffeine Shift'],
        relief: ['Dark Quiet Room', 'Cold Compress', 'Sleep / Nap', 'Painkiller (OTC)'],
        medTaken: true, medName: 'OTC painkiller 9:30 AM', result: 'Helped Completely', reliefTime: 2,
        notes: 'Weekend morning after late Friday night.'
      },
      {
        id: 'sample-4', date: daysAgo(38), time: '18:00', duration: 2.5, pain: 5,
        side: 'Right Temple', symptoms: ['Eye Strain', 'Throbbing Pain'],
        triggers: ['Sun / Glare', 'Heat / Weather', 'Dehydration'],
        relief: ['ORS / Electrolytes', 'Cold Compress'],
        medTaken: false, medName: '', result: 'Helped Completely', reliefTime: 1,
        notes: 'Caught it early with cold compress and ORS.'
      }
    ];
    saveEntries();
    renderDashboard();
    renderDoctorSummary();
    showToast('Sample data loaded');
  });

  document.getElementById('clearDataBtn').addEventListener('click', () => {
    if (!confirm('Clear ALL migraine logs from this device?')) return;
    entries = [];
    saveEntries();
    renderDashboard();
    renderHistory();
    renderDoctorSummary();
    showToast('All data cleared');
  });
}

// --- Range Filter & Search ---
function initFilters() {
  document.querySelectorAll('#rangeFilter .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#rangeFilter .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeRange = btn.dataset.range;
      renderDashboard();
    });
  });

  document.getElementById('searchHistory').addEventListener('input', renderHistory);
  document.getElementById('filterSeverity').addEventListener('change', renderHistory);
}

// --- PWA Service Worker ---
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// --- Boot ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  initForm();
  initFilters();
  initDataTools();
  renderDashboard();
});
