const APP_VERSION = '1.0.20';
const STORAGE_KEY = 'easy_kanakk_clean_v1';
const SUPABASE_URL = 'https://ghviaimzopuznwwgegzj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_j6X4rIfEDGC7wExcyyUGGQ_BTfPjKhK';

const DEFAULT_STATE = {
  shopName: 'Maryam Grocery',
  shopLocation: 'Doha',
  country: 'Qatar',
  currency: 'QAR',
  lang: 'ml',
  theme: 'dark',
  todaySales: 0,
  todayOldCreditCollected: 0,
  todayOwnerWithdrawal: 0,
  cashAccounts: { drawer: 0, shelf: 0, owner: 0 },
  customers: [],
  suppliers: [],
  specialItems: [],
  recentEntries: []
};

let appState = (() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...JSON.parse(saved) };
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
})();

let sbClient = null;
let currentUser = null;
let lastSyncError = '';

try {
  if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (e) { sbClient = null; }

function updateSyncDot(cloudOk = false) {
  const el = document.getElementById('syncDot');
  if (!el) return;
  if (!navigator.onLine) { el.textContent = '• Offline'; el.className = 'text-amber-300'; }
  else if (currentUser && cloudOk) { el.textContent = '• Cloud Active'; el.className = 'text-emerald-300'; }
  else { el.textContent = '• Online'; el.className = 'text-emerald-300'; }
}

function hasLocalData(stateObj) {
  return (stateObj?.customers?.length || 0) > 0 || (stateObj?.suppliers?.length || 0) > 0 ||
    (stateObj?.recentEntries?.length || 0) > 0 || (stateObj?.specialItems?.length || 0) > 0;
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
  if (sbClient && currentUser && navigator.onLine) pushStateToCloud(false);
}

async function pushStateToCloud(notify = true) {
  if (!sbClient || !currentUser) return { ok: false, error: 'Not logged in' };
  try {
    const { error } = await sbClient.from('app_backups')
      .upsert({ user_id: currentUser.id, state: appState, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) throw error;
    lastSyncError = '';
    updateSyncDot(true);
    if (notify) showBanner(appState.lang === 'ml' ? '☁️ ക്ലൗഡിലേക്ക് സേവ് ചെയ്തു!' : '☁️ Synced to Cloud!');
    return { ok: true, error: '' };
  } catch (e) {
    const msg = e?.message || 'Push failed';
    lastSyncError = 'Push: ' + msg;
    updateSyncDot(false);
    if (notify) showBanner('Sync push error: ' + msg, true);
    return { ok: false, error: msg };
  }
}

async function pullStateFromCloud(notify = false) {
  if (!sbClient || !currentUser) return { ok: false, error: 'Not logged in' };
  try {
    const { data, error } = await sbClient.from('app_backups').select('state').eq('user_id', currentUser.id).maybeSingle();
    if (error) throw error;
    if (data && data.state) {
      if (hasLocalData(appState) && !hasLocalData(data.state)) await pushStateToCloud(false);
      else {
        appState = { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...data.state };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
        renderAll();
      }
      if (notify) showBanner(appState.lang === 'ml' ? '☁️ ക്ലൗഡ് ഡാറ്റ സിങ്ക് ചെയ്തു!' : '☁️ Cloud data synced!');
    } else {
      const pushed = await pushStateToCloud(false);
      if (!pushed.ok) return pushed;
    }
    lastSyncError = '';
    updateSyncDot(true);
    return { ok: true, error: '' };
  } catch (e) {
    const msg = e?.message || 'Pull failed';
    lastSyncError = 'Pull: ' + msg;
    updateSyncDot(false);
    if (notify) showBanner('Sync pull error: ' + msg, true);
    return { ok: false, error: msg };
  }
}

async function syncNowBothWays() {
  const btn = document.getElementById('syncNowBtn');
  if (!sbClient) return showBanner('Supabase client not loaded', true);
  if (!navigator.onLine) { updateSyncDot(false); return showBanner('⚠️ Offline', true); }
  if (!currentUser) {
    const { data } = await sbClient.auth.getSession();
    if (data?.session?.user) currentUser = data.session.user;
    else return showBanner('Please login first in Settings', true);
  }
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Syncing...'; }
  const pushed = await pushStateToCloud(false);
  const pulled = await pullStateFromCloud(false);
  if (btn) { btn.disabled = false; btn.textContent = '🔄 Sync Now'; }
  if (pushed.ok && pulled.ok) showBanner('✅ Sync complete! (v' + APP_VERSION + ')');
  else showBanner('⚠️ Sync failed', true);
  renderAll();
}

async function cloudLogin() {
  const email = document.getElementById('sbEmail')?.value?.trim();
  const password = document.getElementById('sbPass')?.value?.trim();
  if (!email || !password) return showBanner('Enter email & password', true);
  try {
    const { data, error } = await sbClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = data.user;
    await pullStateFromCloud(true);
    renderAll();
  } catch (e) { showBanner('Login failed: ' + (e.message || 'Invalid'), true); }
}

async function cloudSignUp() {
  const email = document.getElementById('sbEmail')?.value?.trim();
  const password = document.getElementById('sbPass')?.value?.trim();
  if (!email || !password) return showBanner('Enter email & password', true);
  try {
    const { data, error } = await sbClient.auth.signUp({ email, password });
    if (error) throw error;
    currentUser = data.user;
    await pushStateToCloud(true);
    renderAll();
  } catch (e) { showBanner('Sign up failed: ' + (e.message || ''), true); }
}

async function cloudLogout() {
  if (sbClient) await sbClient.auth.signOut();
  currentUser = null;
  lastSyncError = '';
  updateSyncDot(false);
  renderAll();
  showBanner('Logged out');
}
async function cloudResetPassword() {
  const email = document.getElementById('sbEmail')?.value?.trim();
  if (!email) return showBanner(appState.lang === 'ml' ? 'ഇമെയിൽ നൽകുക' : 'Enter your email first', true);
  if (!sbClient) return showBanner('Supabase client not loaded', true);
  try {
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await sbClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    showBanner(
      appState.lang === 'ml'
        ? '📩 പാസ്‌വേർഡ് റീസെറ്റ് ലിങ്ക് ഇമെയിലിലേക്ക് അയച്ചു!'
        : '📩 Password reset link sent to your email!'
    );
  } catch (e) {
    showBanner('Reset failed: ' + (e.message || ''), true);
  }
}

async function cloudUpdatePassword(newPassword) {
  if (!sbClient) return showBanner('Supabase client not loaded', true);
  const pw = String(newPassword || '').trim();
  if (pw.length < 6) return showBanner(appState.lang === 'ml' ? 'കുറഞ്ഞത് 6 അക്ഷരം വേണം' : 'Minimum 6 characters', true);
  const { error } = await sbClient.auth.updateUser({ password: pw });
  if (error) return showBanner('Update failed: ' + (error.message || ''), true);
  showBanner(appState.lang === 'ml' ? '✅ പുതിയ പാസ്‌വേർഡ് സേവ് ചെയ്തു!' : '✅ Password updated!');
}

async function checkAppVersion() {
  try {
    const res = await fetch(window.location.pathname + '?t=' + Date.now(), { cache: 'no-store' });
    const text = await res.text();
    const match = text.match(/const\s+APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
    if (match && match[1] && match[1] !== APP_VERSION) {
      showBanner('🔄 New update found! Reloading...');
      setTimeout(() => window.location.reload(), 900);
    }
  } catch (e) {}
}

function downloadJsonBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'easy-kanakk-backup.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function restoreJsonBackup(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      appState = { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...JSON.parse(String(e.target.result || '{}')) };
      saveState(); renderAll(); showBanner('✅ Backup restored!');
    } catch (err) { showBanner('Invalid JSON backup', true); }
  };
  reader.readAsText(file);
}

function exportExcelCsv() {
  const rows = [['Type', 'Name', 'Details', 'Amount', 'Date']];
  (appState.recentEntries || []).forEach(e => rows.push([e.type, e.title, e.details || '', e.amount || 0, e.date || '']));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'easy-kanakk-entries.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
