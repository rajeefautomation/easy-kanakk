let activeTab = 'home', privacyHidden = false, customerSearchQuery = '', supplierSearchQuery = '';

function fmt(val) { return privacyHidden ? '•••• ' + appState.currency : Number(val || 0).toFixed(2) + ' ' + appState.currency; }
function escapeHtml(str) { return String(str || '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s])); }
function openModal(title, html) { document.getElementById('modalTitle').textContent = title; document.getElementById('modalBody').innerHTML = html; document.getElementById('modalBackdrop').classList.remove('hidden'); }
function closeModal() { document.getElementById('modalBackdrop').classList.add('hidden'); }
function togglePrivacy() { privacyHidden = !privacyHidden; renderAll(); }
function toggleTheme() { appState.theme = appState.theme === 'dark' ? 'light' : 'dark'; saveState(); renderAll(); }
function toggleLang() { appState.lang = appState.lang === 'ml' ? 'en' : 'ml'; saveState(); renderAll(); }

function showBanner(msg, isErr = false) {
  const el = document.getElementById('statusBanner');
  if (!el) return;
  el.textContent = msg;
  el.className = isErr ? 'mb-3 px-4 py-2.5 rounded-2xl text-xs font-extrabold text-center border bg-rose-950/80 border-rose-700 text-rose-200' : 'mb-3 px-4 py-2.5 rounded-2xl text-xs font-extrabold text-center border bg-emerald-950/80 border-emerald-700 text-emerald-200';
  el.classList.remove('hidden');
  clearTimeout(window._bannerTimer);
  window._bannerTimer = setTimeout(() => el.classList.add('hidden'), 6000);
}

function switchTab(tab) {
  activeTab = tab;
  ['home', 'credit', 'suppliers', 'settings'].forEach(t => {
    const btn = document.getElementById('nav-' + t);
    if (btn) btn.className = t === tab ? 'flex flex-col items-center gap-0.5 text-emerald-400' : 'flex flex-col items-center gap-0.5 text-slate-400';
  });
  renderAll();
}

function renderAll() {
  const isMl = appState.lang === 'ml';
  document.body.classList.toggle('light-theme', appState.theme === 'light');
  document.getElementById('hdrShopName').textContent = appState.shopName || 'Maryam Grocery';
  document.getElementById('hdrVersionBadge').textContent = 'v' + APP_VERSION;
  document.getElementById('railBadge').textContent = appState.country === 'Bahrain' ? '🇧🇭 BHD • BenefitPay QR' : '🇶🇦 QAR • Fawran QR';

  const langBtn = document.getElementById('langBtn');
  if (langBtn) langBtn.textContent = isMl ? 'മലയാളം' : 'EN';

  const dailyLbl = document.getElementById('dailySheetLbl');
  if (dailyLbl) dailyLbl.textContent = isMl ? 'ഓട്ടോ ഡെയ്‌ലി ഷീറ്റ്' : 'Auto Daily Sheet';

  const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setTxt('lbl-home', isMl ? 'ഹോം' : 'Home');
  setTxt('lbl-credit', isMl ? 'പറ്റ്' : 'Credit');
  setTxt('lbl-suppliers', isMl ? 'സപ്ലയർ' : 'Suppliers');
  setTxt('lbl-settings', isMl ? 'കണക്ക്' : 'Settings');

  const main = document.getElementById('mainContent');
  if (activeTab === 'home') main.innerHTML = renderHomeTab();
  else if (activeTab === 'credit') main.innerHTML = renderCreditTab();
  else if (activeTab === 'suppliers') main.innerHTML = renderSuppliersTab();
  else main.innerHTML = renderSettingsTab();
}

function renderHomeTab() {
  const isMl = appState.lang === 'ml';
  const totalCredit = appState.customers.reduce((s, c) => s + Number(c.balance || 0), 0);
  const totalSupplier = appState.suppliers.reduce((s, c) => s + Number(c.balance || 0), 0);
  const entries = (appState.recentEntries || []).slice(0, 10);
  return `
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      <div class="card p-3.5"><div class="text-[10px] text-slate-400 uppercase">${isMl ? 'ഇന്നത്തെ വിൽപ്പന' : 'Today Sales'}</div><div class="text-lg font-black text-emerald-400 mt-1">${fmt(appState.todaySales)}</div></div>
      <div class="card p-3.5"><div class="text-[10px] text-slate-400 uppercase">${isMl ? 'കസ്റ്റമർ പറ്റ്' : 'Credit Due'}</div><div class="text-lg font-black text-rose-400 mt-1">${fmt(totalCredit)}</div></div>
      <div class="card p-3.5"><div class="text-[10px] text-slate-400 uppercase">${isMl ? 'സപ്ലയർ ബാക്കി' : 'Supplier Due'}</div><div class="text-lg font-black text-amber-400 mt-1">${fmt(totalSupplier)}</div></div>
      <div class="card p-3.5"><div class="text-[10px] text-slate-400 uppercase">${isMl ? 'പഴയ പറ്റ് പിരിവ്' : 'Old Credit Paid'}</div><div class="text-lg font-black text-sky-400 mt-1">${fmt(appState.todayOldCreditCollected)}</div></div>
    </div>
    ${renderSpecialItemsCard()}
    <div class="card p-3.5 space-y-2">
      <h2 class="text-xs font-extrabold text-slate-300">🕒 ${isMl ? 'അവസാന എൻട്രികൾ' : 'Recent Entries'}</h2>
      ${entries.length ? entries.map(e => `
        <div class="sub-card p-2.5 flex items-center justify-between">
          <div><div class="text-xs font-extrabold">${escapeHtml(e.title)}</div><div class="text-[10px] text-slate-400">${escapeHtml(e.details || '')} • ${escapeHtml(e.date || '')}</div></div>
          <div class="text-xs font-black ${e.type === 'credit' ? 'text-rose-400' : 'text-emerald-400'}">${e.type === 'credit' ? '+' : '-'}${fmt(e.amount)}</div>
        </div>
      `).join('') : `<div class="text-xs text-slate-400 text-center py-4">${isMl ? 'എൻട്രികൾ ഒന്നുമില്ല' : 'No entries yet'}</div>`}
    </div>
  `;
}

function renderCreditTab() {
  const isMl = appState.lang === 'ml';
  const q = customerSearchQuery.trim().toLowerCase();
  const list = (appState.customers || []).filter(c => !q || c.name.toLowerCase().includes(q));
  return `
    <div class="flex items-center justify-between mb-2"><h2 class="text-sm font-extrabold">📖 ${isMl ? 'പറ്റ് ബുക്ക്' : 'Credit Book'}</h2><button type="button" onclick="openAddCustomerModal()" class="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black">+ Add</button></div>
    <input type="text" value="${escapeHtml(customerSearchQuery)}" oninput="customerSearchQuery=this.value;renderAll()" placeholder="${isMl ? 'തിരയുക...' : 'Search...'}" class="w-full card px-3 py-2 mb-3 text-xs font-bold outline-none" />
    <div class="space-y-2">${list.map(c => `<button type="button" onclick="openCustomerModal('${escapeHtml(c.id)}')" class="w-full text-left card p-3.5 flex justify-between"><div><div class="text-sm font-extrabold">${escapeHtml(c.name)}</div></div><div class="text-sm font-black text-rose-400">${fmt(c.balance)}</div></button>`).join('')}</div>
  `;
}

function renderSuppliersTab() {
  const isMl = appState.lang === 'ml';
  const q = supplierSearchQuery.trim().toLowerCase();
  const list = (appState.suppliers || []).filter(s => !q || s.name.toLowerCase().includes(q));
  return `
    <div class="flex items-center justify-between mb-2"><h2 class="text-sm font-extrabold">📄 ${isMl ? 'സപ്ലയർ ബില്ലുകൾ' : 'Supplier Ledger'}</h2><button type="button" onclick="openAddSupplierModal()" class="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black">+ Add</button></div>
    <input type="text" value="${escapeHtml(supplierSearchQuery)}" oninput="supplierSearchQuery=this.value;renderAll()" placeholder="${isMl ? 'തിരയുക...' : 'Search...'}" class="w-full card px-3 py-2 mb-3 text-xs font-bold outline-none" />
    <div class="space-y-2">${list.map(s => `<button type="button" onclick="openSupplierModal('${escapeHtml(s.id)}')" class="w-full text-left card p-3.5 flex justify-between"><div><div class="text-sm font-extrabold">${escapeHtml(s.name)}</div></div><div class="text-sm font-black text-amber-400">${fmt(s.balance)}</div></button>`).join('')}</div>
  `;
}

function openAddCustomerModal() {
  openModal('➕ Add Customer', `<div class="space-y-2.5 text-xs"><input id="newCustName" type="text" placeholder="Name" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" /><button type="button" onclick="saveNewCustomer()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">Save</button></div>`);
}
function saveNewCustomer() {
  const name = document.getElementById('newCustName')?.value?.trim();
  if (!name) return;
  appState.customers.push({ id: 'c-' + Date.now(), name, phone: '', balance: 0, history: [] });
  saveState(); closeModal(); renderAll();
}

function openAddSupplierModal() {
  openModal('➕ Add Supplier', `<div class="space-y-2.5 text-xs"><input id="newSupName" type="text" placeholder="Name" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" /><button type="button" onclick="saveNewSupplier()" class="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save</button></div>`);
}
function saveNewSupplier() {
  const name = document.getElementById('newSupName')?.value?.trim();
  if (!name) return;
  appState.suppliers.push({ id: 'sup-' + Date.now(), name, phone: '', balance: 0, history: [] });
  saveState(); closeModal(); renderAll();
}

function openCustomerModal(id) {
  const c = appState.customers.find(x => x.id === id);
  if (!c) return;
  openModal('📖 ' + c.name, `
    <div class="space-y-3 text-xs">
      <div class="p-3 rounded-2xl bg-rose-50 flex items-center justify-between"><div><div class="font-bold">Balance Due:</div><div class="font-black text-rose-700">${fmt(c.balance)}</div></div><button type="button" onclick="openSoaModal('customer','${escapeHtml(c.id)}')" class="px-3 py-2 rounded-xl bg-slate-900 text-white font-extrabold">📄 SOA & Share</button></div>
      <input id="custTxAmt" type="number" step="0.01" placeholder="Amount" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="custTxNote" type="text" placeholder="Note" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="applyCustomerTx('${escapeHtml(c.id)}','credit')" class="py-2.5 rounded-xl bg-rose-600 text-white font-extrabold">+ Add Credit</button>
        <button type="button" onclick="applyCustomerTx('${escapeHtml(c.id)}','paid')" class="py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">− Received</button>
      </div>
    </div>
  `);
}

function applyCustomerTx(id, type) {
  const isMl = appState.lang === 'ml';
  const c = appState.customers.find(x => x.id === id);
  const amt = parseFloat(document.getElementById('custTxAmt')?.value || '0') || 0;
  const note = document.getElementById('custTxNote')?.value?.trim() || '';
  if (!c || amt <= 0) return;

  const label = type === 'credit' ? (isMl ? 'കടം ചേർക്കുക' : 'Add Credit') : (isMl ? 'പണം സ്വീകരിക്കുക' : 'Receive Payment');
  openConfirmPopup(
    `⚠️ ${label}`,
    isMl ? `${c.name} — ${amt.toFixed(2)} ${appState.currency} സേവ് ചെയ്യണോ?` : `Confirm ${label} of ${amt.toFixed(2)} ${appState.currency} for ${c.name}?`,
    () => {
      const prev = Number(c.balance || 0);
      c.balance = type === 'credit' ? prev + amt : prev - amt;
      const now = new Date();
      c.history.unshift({ type, amount: amt, note, prevBalance: prev, newBalance: c.balance, date: now.toLocaleDateString('en-GB'), isoDate: now.toISOString().slice(0, 10) });
      appState.recentEntries.unshift({ title: c.name, details: note || type, type, amount: amt, date: now.toLocaleDateString('en-GB') });
      saveState(); renderAll(); showBanner('✅ Saved!');
    },
    isMl ? 'ഉറപ്പ്' : 'Confirm'
  );
}

function openSupplierModal(id) {
  const s = appState.suppliers.find(x => x.id === id);
  if (!s) return;
  openModal('📄 ' + s.name, `
    <div class="space-y-3 text-xs">
      <div class="p-3 rounded-2xl bg-amber-50 flex items-center justify-between"><div><div class="font-bold">Balance Due:</div><div class="font-black text-amber-700">${fmt(s.balance)}</div></div><button type="button" onclick="openSoaModal('supplier','${escapeHtml(s.id)}')" class="px-3 py-2 rounded-xl bg-slate-900 text-white font-extrabold">📄 SOA & Share</button></div>
      <input id="supTxAmt" type="number" step="0.01" placeholder="Amount" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="supTxNote" type="text" placeholder="Note" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="applySupplierTx('${escapeHtml(s.id)}','bill')" class="py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold">+ Add Bill</button>
        <button type="button" onclick="applySupplierTx('${escapeHtml(s.id)}','paid')" class="py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">− Paid Cash</button>
      </div>
    </div>
  `);
}

function applySupplierTx(id, type) {
  const isMl = appState.lang === 'ml';
  const s = appState.suppliers.find(x => x.id === id);
  const amt = parseFloat(document.getElementById('supTxAmt')?.value || '0') || 0;
  const note = document.getElementById('supTxNote')?.value?.trim() || '';
  if (!s || amt <= 0) return;

  const label = type === 'bill' ? (isMl ? 'ബിൽ ചേർക്കുക' : 'Add Bill') : (isMl ? 'പണം നൽകുക' : 'Pay Cash');
  openConfirmPopup(
    `⚠️ ${label}`,
    isMl ? `${s.name} — ${amt.toFixed(2)} ${appState.currency} സേവ് ചെയ്യണോ?` : `Confirm ${label} of ${amt.toFixed(2)} ${appState.currency} for ${s.name}?`,
    () => {
      const prev = Number(s.balance || 0);
      s.balance = type === 'bill' ? prev + amt : prev - amt;
      const now = new Date();
      s.history.unshift({ type, amount: amt, note, prevBalance: prev, newBalance: s.balance, date: now.toLocaleDateString('en-GB'), isoDate: now.toISOString().slice(0, 10) });
      appState.recentEntries.unshift({ title: s.name, details: note || type, type: type === 'bill' ? 'credit' : 'paid', amount: amt, date: now.toLocaleDateString('en-GB') });
      saveState(); renderAll(); showBanner('✅ Saved!');
    },
    isMl ? 'ഉറപ്പ്' : 'Confirm'
  );
}

function renderSettingsTab() {
  const isMl = appState.lang === 'ml';
  return `
    ${renderSpecialItemsManagerCard()}
    <div class="card p-4 space-y-2.5">
      <div class="flex items-center justify-between"><h2 class="text-xs font-extrabold text-sky-400">☁️ ${isMl ? 'ക്ലൗഡ് സിങ്ക്' : 'Cloud Sync'}</h2><span class="text-[10px] text-slate-400">${currentUser ? currentUser.email : 'Offline'}</span></div>
      ${currentUser ? `<div class="grid grid-cols-2 gap-2"><button type="button" id="syncNowBtn" onclick="syncNowBothWays()" class="py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">🔄 Sync Now</button><button type="button" onclick="cloudLogout()" class="py-2 rounded-xl bg-slate-800 text-white text-xs font-extrabold">Logout</button></div>` : `<input id="sbEmail" type="email" placeholder="Email" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" /><input id="sbPass" type="password" placeholder="Password" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" /><div class="grid grid-cols-2 gap-2"><button type="button" onclick="cloudLogin()" class="py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Login</button><button type="button" onclick="cloudSignUp()" class="py-2 rounded-xl bg-slate-700 text-white text-xs font-extrabold">Sign Up</button></div>`}
    </div>
    <div class="card p-4 space-y-2">
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="downloadJsonBackup()" class="py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-xs font-extrabold">📥 Backup</button>
        <button type="button" onclick="exportExcelCsv()" class="py-2.5 rounded-xl bg-amber-950/60 border border-amber-700/60 text-amber-300 text-xs font-extrabold">📊 CSV</button>
      </div>
    </div>
  `;
}

function openDailySheetModal() {
  openModal('📊 Auto Daily Sheet', `<div class="space-y-2 text-xs"><div>Today Sales: ${fmt(appState.todaySales)}</div><button type="button" onclick="exportExcelCsv()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">Download CSV</button></div>`);
}

window.addEventListener('online', () => { updateSyncDot(false); if (currentUser) syncNowBothWays(); });
window.addEventListener('offline', () => updateSyncDot(false));
window.onload = async function () {
  updateSyncDot(false); renderAll();
  if (sbClient) { const { data } = await sbClient.auth.getSession(); if (data?.session?.user) { currentUser = data.session.user; await pullStateFromCloud(false); } }
  checkAppVersion();
};
