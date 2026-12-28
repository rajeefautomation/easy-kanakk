let activeTab = 'home', privacyHidden = false, customerSearchQuery = '', supplierSearchQuery = '', dailySheetPeriod = 'today';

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

function ensureCounterState() {
  appState.cashAccounts = appState.cashAccounts || { drawer: 0, shelf: 0, owner: 0 };
  appState.counterClosing = appState.counterClosing || {
    openingCash: Number(appState.cashAccounts.drawer || 0),
    lastClosedDate: '',
    history: []
  };
  appState.recentEntries = appState.recentEntries || [];
  appState.customers = appState.customers || [];
  appState.suppliers = appState.suppliers || [];
  appState.specialItems = appState.specialItems || [];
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
  ensureCounterState();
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
  const entries = appState.recentEntries.slice(0, 10);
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
          <div class="text-xs font-black ${e.type === 'credit' || e.type === 'supplier_bill' ? 'text-rose-400' : 'text-emerald-400'}">${e.type === 'credit' || e.type === 'supplier_bill' ? '+' : '-'}${fmt(e.amount)}</div>
        </div>
      `).join('') : `<div class="text-xs text-slate-400 text-center py-4">${isMl ? 'എൻട്രികൾ ഒന്നുമില്ല' : 'No entries yet'}</div>`}
    </div>
  `;
}

function renderCreditTab() {
  const isMl = appState.lang === 'ml';
  const q = customerSearchQuery.trim().toLowerCase();
  const list = appState.customers.filter(c => !q || c.name.toLowerCase().includes(q));
  return `
    <div class="flex items-center justify-between mb-2"><h2 class="text-sm font-extrabold">📖 ${isMl ? 'പറ്റ് ബുക്ക്' : 'Credit Book'}</h2><button type="button" onclick="openAddCustomerModal()" class="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black">+ Add</button></div>
    <input type="text" value="${escapeHtml(customerSearchQuery)}" oninput="customerSearchQuery=this.value;renderAll()" placeholder="${isMl ? 'തിരയുക...' : 'Search...'}" class="w-full card px-3 py-2 mb-3 text-xs font-bold outline-none" />
    <div class="space-y-2">${list.map(c => `<button type="button" onclick="openCustomerModal('${escapeHtml(c.id)}')" class="w-full text-left card p-3.5 flex justify-between"><div><div class="text-sm font-extrabold">${escapeHtml(c.name)}</div></div><div class="text-sm font-black text-rose-400">${fmt(c.balance)}</div></button>`).join('')}</div>
  `;
}

function renderSuppliersTab() {
  const isMl = appState.lang === 'ml';
  const q = supplierSearchQuery.trim().toLowerCase();
  const list = appState.suppliers.filter(s => !q || s.name.toLowerCase().includes(q));
  return `
    <div class="flex items-center justify-between mb-2 flex-wrap gap-2">
      <h2 class="text-sm font-extrabold">📄 ${isMl ? 'സപ്ലയർ ബില്ലുകൾ' : 'Supplier Ledger'}</h2>
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="openSupplierQuickEntryModal('bill')" class="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black">⚡ ${isMl ? 'ബിൽ എൻട്രി' : 'Bill Entry'}</button>
        <button type="button" onclick="openSupplierQuickEntryModal('pay')" class="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black">💸 ${isMl ? 'ക്യാഷ് കൊടുക്കുക' : 'Pay Cash'}</button>
        <button type="button" onclick="openAddSupplierModal()" class="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">+ ${isMl ? 'പുതിയത്' : 'New'}</button>
      </div>
    </div>
    <input type="text" value="${escapeHtml(supplierSearchQuery)}" oninput="supplierSearchQuery=this.value;renderAll()" placeholder="${isMl ? 'തിരയുക...' : 'Search...'}" class="w-full card px-3 py-2 mb-3 text-xs font-bold outline-none" />
    <div class="space-y-2">${list.map(s => `<button type="button" onclick="openSupplierModal('${escapeHtml(s.id)}')" class="w-full text-left card p-3.5 flex justify-between"><div><div class="text-sm font-extrabold">${escapeHtml(s.name)}</div></div><div class="text-sm font-black text-amber-400">${fmt(s.balance)}</div></button>`).join('')}</div>
  `;
}

// Supplier Quick Entry: OCR Bill Upload + Normal/Special(Item-wise/Total) + Handwritten(-/+/=)
function openSupplierQuickEntryModal(mode = 'bill') {
  ensureCounterState();
  const isMl = appState.lang === 'ml';
  const spItems = appState.specialItems || [];
  const spMode = appState.specialItemsMode || 'total';
  const supOpts = appState.suppliers
    .map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${fmt(s.balance)})</option>`)
    .join('');

  const billHtml = `
    <div class="space-y-3 text-xs">
      <div class="p-2.5 rounded-xl bg-slate-100 space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="font-extrabold text-slate-800">📷 ${isMl ? 'ബിൽ ഫോട്ടോ അപ്‌ലോഡ് (Auto Detect)' : 'Upload Bill Photo (OCR)'}</span>
          <span id="ocrStatus" class="text-[10px] font-bold text-slate-500">${isMl ? 'തയ്യാർ' : 'Ready'}</span>
        </div>
        <input id="billPhotoInput" type="file" accept="image/*" capture="environment" onchange="handleBillOcrUpload(this.files?.[0])" class="w-full text-[11px]" />
      </div>

      <div>
        <label class="font-bold text-slate-600">${isMl ? 'സപ്ലയർ' : 'Supplier'}</label>
        <select id="sqSupId" class="w-full mt-1 px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold">${supOpts}</select>
        <input id="sqDetectedSupName" type="text" placeholder="${isMl ? 'ബില്ലിൽ കണ്ട പുതിയ സപ്ലയർ പേര് (വേണമെങ്കിൽ)' : 'Detected / new supplier name'}" class="w-full mt-1.5 px-3 py-2 rounded-xl border border-slate-200 text-[11px] font-bold" />
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="sqModeNormal" onclick="toggleSupBillMode('normal')" class="py-2 rounded-xl bg-slate-900 text-white font-extrabold">${isMl ? 'നോർമൽ പർച്ചേസ്' : 'Normal Bill'}</button>
        <button type="button" id="sqModeSpecial" onclick="toggleSupBillMode('special')" class="py-2 rounded-xl bg-amber-100 text-amber-900 font-extrabold">${isMl ? 'സ്പെഷ്യൽ ഐറ്റംസ്' : 'Special Items'}</button>
      </div>

      <div id="sqNormalBox">
       <input id="sqNormalAmt" type="number" step="0.01" oninput="updateSupplierQuickPreview()" placeholder="${isMl ? 'ആകെ ബിൽ തുക' : 'Total Bill Amount'}" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      </div>

      <div id="sqSpecialBox" class="hidden space-y-2">
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" onclick="switchSpecialApplyMode('itemwise')" id="spModeItemBtn" class="py-1.5 rounded-lg font-extrabold ${spMode === 'itemwise' ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-700'}">${isMl ? 'ഐറ്റം വൈസ് (ബ്രാൻഡ്)' : 'Item-wise'}</button>
          <button type="button" onclick="switchSpecialApplyMode('total')" id="spModeTotalBtn" class="py-1.5 rounded-lg font-extrabold ${spMode === 'total' ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-700'}">${isMl ? 'ടോട്ടൽ എമൗണ്ട് മാത്രം' : 'Total Only'}</button>
        </div>

        <div id="spItemwiseInputs" class="${spMode === 'itemwise' ? '' : 'hidden'} space-y-2">
          ${spItems.length ? spItems.map((it, i) => `
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-slate-700">${escapeHtml(it.name || 'Item')}</span>
              <input data-sp-idx="${i}" type="number" step="0.01" placeholder="0.00" class="sq-sp-val w-28 px-2.5 py-1.5 rounded-xl border-2 border-slate-200 font-bold text-right" />
            </div>
          `).join('') : `<div class="text-rose-600 font-bold">${isMl ? 'സ്പെഷ്യൽ ഐറ്റംസ് ഇല്ല' : 'No special items'}</div>`}
        </div>

        <div id="spTotalInput" class="${spMode === 'total' ? '' : 'hidden'} space-y-1.5">
          <select id="sqSpTargetIdx" class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-bold">
            ${spItems.map((it, i) => `<option value="${i}">${escapeHtml(it.name || 'Item')}</option>`).join('')}
          </select>
          <input id="sqSpTotalAmt" type="number" step="0.01" placeholder="${isMl ? 'സ്പെഷ്യൽ ഐറ്റം ആകെ തുക' : 'Special Items Total'}" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
        </div>
      </div>

      <div class="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
        <div class="font-extrabold text-slate-800">✍️ ${isMl ? 'പേന കൊണ്ട് എഴുതിയ തുക / അഡ്ജസ്റ്റ്മെന്റ്' : 'Handwritten Amount / Adjustment'}</div>
        <div class="grid grid-cols-3 gap-1.5">
          <button type="button" id="adjMinusBtn" onclick="setHandwrittenAdjType('minus')" class="py-1.5 rounded-lg bg-emerald-700 text-white font-extrabold">− ${isMl ? 'കുറയ്ക്കുക' : 'Paid'}</button>
          <button type="button" id="adjPlusBtn" onclick="setHandwrittenAdjType('plus')" class="py-1.5 rounded-lg bg-slate-200 text-slate-800 font-extrabold">+ ${isMl ? 'കൂട്ടുക' : 'Add'}</button>
          <button type="button" id="adjSetBtn" onclick="setHandwrittenAdjType('set')" class="py-1.5 rounded-lg bg-slate-200 text-slate-800 font-extrabold">= ${isMl ? 'ഫൈനൽ' : 'Final'}</button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input id="sqAdjAmt" type="number" step="0.01" oninput="updateSupplierQuickPreview()" placeholder="${isMl ? 'എഴുതിയ തുക' : 'Amount'}" class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-white font-bold" />
          <input id="sqNote" type="text" placeholder="${isMl ? 'ഇൻവോയ്സ് / കുറിപ്പ്' : 'Invoice / Note'}" class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-white font-bold" />
        </div>
        <label class="flex items-center gap-2 font-bold text-slate-700">
          <input id="sqPaidFromCounter" type="checkbox" checked class="w-4 h-4" />
          ${isMl ? 'കുറയ്ക്കുന്ന (Paid) തുക കൗണ്ടർ ക്യാഷിൽ നിന്ന് കുറയ്ക്കുക' : 'Deduct Paid from Counter Cash'}
        </label>
        <div id="sqPreviewLine" class="text-[11px] font-extrabold text-emerald-900 bg-white/80 px-2.5 py-1.5 rounded-lg border border-emerald-200"></div>
      </div>

      <button type="button" onclick="requestSaveSupplierQuickBill()" class="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black">
        ${isMl ? 'ബിൽ & ലെഡ്ജർ സേവ് ചെയ്യുക' : 'Save Bill & Ledger'}
      </button>
    </div>
  `;

  const payHtml = `
    <div class="space-y-3 text-xs">
      <div>
        <label class="font-bold text-slate-600">${isMl ? 'സപ്ലയർ' : 'Supplier'}</label>
        <select id="sqPaySupId" class="w-full mt-1 px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold">${supOpts}</select>
      </div>
      <input id="sqPayAmt" type="number" step="0.01" placeholder="${isMl ? 'കൊടുത്ത ക്യാഷ് തുക' : 'Cash Paid Amount'}" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <label class="flex items-center gap-2 font-bold text-slate-700">
        <input id="sqPayFromCounter" type="checkbox" checked class="w-4 h-4" />
        ${isMl ? 'കൗണ്ടർ ക്യാഷിൽ നിന്ന് എടുത്തത്' : 'Deduct from Counter Cash'}
      </label>
      <input id="sqPayNote" type="text" placeholder="${isMl ? 'കുറിപ്പ്' : 'Note'}" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <button type="button" onclick="requestSaveSupplierCashPay()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black">
        ${isMl ? 'പേയ്‌മെന്റ് സേവ് ചെയ്യുക' : 'Save Payment'}
      </button>
    </div>
  `;

  openModal(
    mode === 'pay' ? (isMl ? '💸 സപ്ലയർക്ക് ക്യാഷ് കൊടുക്കുക' : '💸 Pay Supplier Cash') : (isMl ? '⚡ സപ്ലയർ ബിൽ എൻട്രി' : '⚡ Supplier Quick Bill'),
    mode === 'pay' ? payHtml : billHtml
  );
  window._sqBillMode = 'normal';
  window._sqAdjType = 'minus';
}

function toggleSupBillMode(mode) {
  window._sqBillMode = mode;
  document.getElementById('sqNormalBox')?.classList.toggle('hidden', mode !== 'normal');
  document.getElementById('sqSpecialBox')?.classList.toggle('hidden', mode !== 'special');
}

function switchSpecialApplyMode(spMode) {
  appState.specialItemsMode = spMode === 'itemwise' ? 'itemwise' : 'total';
  saveState();
  document.getElementById('spItemwiseInputs')?.classList.toggle('hidden', appState.specialItemsMode !== 'itemwise');
  document.getElementById('spTotalInput')?.classList.toggle('hidden', appState.specialItemsMode !== 'total');
  const itemBtn = document.getElementById('spModeItemBtn');
  const totalBtn = document.getElementById('spModeTotalBtn');
  if (itemBtn) itemBtn.className = `py-1.5 rounded-lg font-extrabold ${appState.specialItemsMode === 'itemwise' ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-700'}`;
  if (totalBtn) totalBtn.className = `py-1.5 rounded-lg font-extrabold ${appState.specialItemsMode === 'total' ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-700'}`;
}

function setHandwrittenAdjType(type) {
  window._sqAdjType = ['minus', 'plus', 'set'].includes(type) ? type : 'minus';
  const map = { minus: 'adjMinusBtn', plus: 'adjPlusBtn', set: 'adjSetBtn' };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = k === window._sqAdjType
      ? 'py-1.5 rounded-lg bg-emerald-700 text-white font-extrabold'
      : 'py-1.5 rounded-lg bg-slate-200 text-slate-800 font-extrabold';
  });
}

async function handleBillOcrUpload(file) {
  if (!file || !window.Tesseract) return;
  const statusEl = document.getElementById('ocrStatus');
  if (statusEl) statusEl.textContent = 'Scanning...';

  const parseAmt = (txt) => {
    const clean = String(txt || '').replace(/,/g, '.').replace(/[^\d.-]/g, '');
    const n = parseFloat(clean);
    return Number.isFinite(n) ? n : 0;
  };

  try {
    const { data } = await window.Tesseract.recognize(file, 'eng');
    const raw = String(data?.text || '');
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const rawLower = raw.toLowerCase();

    // 1. Supplier match (token-based, ignores common company suffixes)
    const stopWords = new Set(['trading', 'company', 'co', 'wll', 'w.l.l', 'llc', 'ltd', 'inc', 'est', 'qatar', 'doha', 'general', 'stores', 'grocery']);
    const tokenize = (str) =>
      String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !stopWords.has(w));

    const supSelect = document.getElementById('sqSupId');
    const detInput = document.getElementById('sqDetectedSupName');

    let bestSup = null;
    let bestScore = 0;
    for (const s of (appState.suppliers || [])) {
      const tokens = tokenize(s.name);
      if (!tokens.length) continue;
      let score = 0;
      for (const t of tokens) {
        if (rawLower.includes(t)) score += (t.length >= 5 ? 2 : 1);
      }
      if (score > bestScore) {
        bestScore = score;
        bestSup = s;
      }
    }

    if (bestSup && bestScore >= 2 && supSelect) {
      supSelect.value = bestSup.id;
      if (detInput) detInput.value = '';
    } else if (detInput) {
      const headerLine = lines.find(l => {
        const cleaned = l.replace(/[^A-Za-z0-9 .&-]/g, '').trim();
        const words = cleaned.split(/\s+/).filter(w => /[A-Za-z]{3,}/.test(w));
        return (
          cleaned.length >= 6 &&
          words.length >= 2 &&
          !/(tax\s*invoice|credit\s*bill|invoice|bill\s*to|date|tel|cr[:\s]|subtotal|total\s*due|payment|location)/i.test(cleaned)
        );
      });
      detInput.value = headerLine ? headerLine.replace(/[^A-Za-z0-9 .&-]/g, '').trim().slice(0, 60) : '';
    }

    // 2. Total / Credit bill amount (prioritize TOTAL DUE / GRAND TOTAL / NET TOTAL)
    const totalLine = lines.find(l => /(total\s*due|grand\s*total|invoice\s*total|net\s*total|total\s*amount)/i.test(l));
    let detectedTotal = 0;

    if (totalLine) {
      const matches = totalLine.match(/\b\d{1,5}(?:[.,]\d{1,2})\b/g);
      if (matches?.length) detectedTotal = parseAmt(matches[matches.length - 1]);
    }

    if (!detectedTotal) {
      const subLine = lines.find(l => /\bsubtotal\b/i.test(l));
      if (subLine) {
        const matches = subLine.match(/\b\d{1,5}(?:[.,]\d{1,2})\b/g);
        if (matches?.length) detectedTotal = parseAmt(matches[matches.length - 1]);
      }
    }

    if (!detectedTotal) {
      const nums = (raw.match(/\b\d{1,5}(?:[.,]\d{1,2})\b/g) || [])
        .map(parseAmt)
        .filter(n => n > 0 && n < 50000);
      detectedTotal = nums.length ? Math.max(...nums) : 0;
    }

    const normalAmtEl = document.getElementById('sqNormalAmt');
    if (normalAmtEl && detectedTotal > 0) normalAmtEl.value = detectedTotal.toFixed(2);

    // 3. Clean Invoice number (avoids INV-OICE)
    const invMatch = raw.match(/\bINV[-:\s#]*([A-Z0-9-]{4,18})\b/i);
    const noteEl = document.getElementById('sqNote');
    if (noteEl && invMatch) {
      const code = invMatch[1].replace(/^INV[-:#]*/i, '').trim();
      if (code && !/^(OICE|NO|NUM)$/i.test(code)) {
        noteEl.value = `INV-${code}`;
      }
    }

    // 4. Paid / Credit adjustment (printed or handwritten)
    const adjEl = document.getElementById('sqAdjAmt');
    const isFullCashPaid = /\b(payment\s*:\s*cash|paid\s*in\s*full|cash\s*paid\s*full)\b/i.test(raw);
    const paidLine = lines.find(l => /\b(paid|cash\s*paid|amount\s*paid|received|less|discount)\b/i.test(l));
    const balLine = lines.find(l => /\b(bal(?:ance)?\s*due|balance|bal)\b/i.test(l));

    let paidAmt = 0;
    if (paidLine) {
      const m = paidLine.match(/[-−]?\s*\d{1,5}(?:[.,]\d{1,2})?/);
      if (m) paidAmt = Math.abs(parseAmt(m[0]));
    }

    let balAmt = 0;
    if (balLine) {
      const m = balLine.match(/\d{1,5}(?:[.,]\d{1,2})?/);
      if (m) balAmt = parseAmt(m[0]);
    }

    if (adjEl) {
      if (paidAmt > 0) {
        setHandwrittenAdjType('minus');
        adjEl.value = paidAmt.toFixed(2);
      } else if (isFullCashPaid && detectedTotal > 0) {
        setHandwrittenAdjType('minus');
        adjEl.value = detectedTotal.toFixed(2);
      } else if (balAmt > 0 && detectedTotal > 0 && balAmt < detectedTotal) {
        setHandwrittenAdjType('minus');
        adjEl.value = (detectedTotal - balAmt).toFixed(2);
      }
    }

    if (typeof updateSupplierQuickPreview === 'function') updateSupplierQuickPreview();
    if (statusEl) statusEl.textContent = 'Detected ✓';
  } catch (e) {
    if (statusEl) statusEl.textContent = 'Manual entry';
  }
}

function requestSaveSupplierQuickBill() {
  const isMl = appState.lang === 'ml';
  let s = appState.suppliers.find(x => x.id === document.getElementById('sqSupId')?.value);
  const detectedName = document.getElementById('sqDetectedSupName')?.value?.trim();
  const note = document.getElementById('sqNote')?.value?.trim() || '';
  const adjAmt = parseFloat(document.getElementById('sqAdjAmt')?.value || '0') || 0;
  const adjType = window._sqAdjType || 'minus';
  const deductCounter = !!document.getElementById('sqPaidFromCounter')?.checked;

  const mode = window._sqBillMode || 'normal';
  const spMode = appState.specialItemsMode || 'total';
  let totalAmt = 0;
  const itemUpdates = [];

  if (mode === 'normal') {
    totalAmt = parseFloat(document.getElementById('sqNormalAmt')?.value || '0') || 0;
  } else if (spMode === 'itemwise') {
    document.querySelectorAll('.sq-sp-val').forEach(inp => {
      const val = parseFloat(inp.value || '0') || 0;
      const idx = Number(inp.dataset.spIdx);
      if (val > 0 && appState.specialItems[idx]) {
        totalAmt += val;
        itemUpdates.push({ idx, val });
      }
    });
  } else {
    const idx = Number(document.getElementById('sqSpTargetIdx')?.value ?? -1);
    const val = parseFloat(document.getElementById('sqSpTotalAmt')?.value || '0') || 0;
    if (val > 0 && idx >= 0 && appState.specialItems[idx]) {
      totalAmt = val;
      itemUpdates.push({ idx, val });
    }
  }

  if (!s && !detectedName) return showBanner(isMl ? 'സപ്ലയറെ തിരഞ്ഞെടുക്കുക' : 'Select or enter supplier', true);
  if (totalAmt <= 0 && adjType !== 'set') return showBanner(isMl ? 'ബിൽ തുക നൽകുക' : 'Enter bill amount', true);

  const supLabel = s ? s.name : detectedName;
  const prevBal = Number(s?.balance || 0);
  const afterBill = prevBal + totalAmt;

  let finalBal = afterBill;
  let paidDeducted = 0;
  let adjSummary = '';

  if (adjAmt > 0 || adjType === 'set') {
    if (adjType === 'minus') {
      paidDeducted = adjAmt;
      finalBal = afterBill - adjAmt;
      adjSummary = `− ${adjAmt.toFixed(2)} Paid`;
    } else if (adjType === 'plus') {
      finalBal = afterBill + adjAmt;
      adjSummary = `+ ${adjAmt.toFixed(2)} Added`;
    } else {
      finalBal = adjAmt;
      const diff = finalBal - afterBill;
      if (diff < 0) paidDeducted = Math.abs(diff);
      adjSummary = `= ${finalBal.toFixed(2)} Final (${diff >= 0 ? '+' : ''}${diff.toFixed(2)})`;
    }
  }

  openConfirmPopup(
    isMl ? '⚠️ ബിൽ ഉറപ്പാക്കുക' : '⚠️ Confirm Supplier Bill',
    isMl
      ? `${supLabel}: ബിൽ ${totalAmt.toFixed(2)} ${appState.currency}${adjSummary ? ` (${adjSummary})` : ''} → പുതിയ ബാലൻസ് ${finalBal.toFixed(2)}. ലെഡ്ജറിൽ ചേർക്കണോ?`
      : `${supLabel}: Bill ${totalAmt.toFixed(2)} ${appState.currency}${adjSummary ? ` (${adjSummary})` : ''} → New Balance ${finalBal.toFixed(2)}. Save?`,
    () => {
      if (!s && detectedName) {
        s = { id: 'sup-' + Date.now(), name: detectedName, phone: '', balance: 0, history: [] };
        appState.suppliers.push(s);
      }

      const now = new Date();
      const isoDate = now.toISOString().slice(0, 10);
      const dateStr = now.toLocaleDateString('en-GB');

      if (mode === 'special') {
        itemUpdates.forEach(({ idx, val }) => {
          const it = appState.specialItems[idx];
          it.totalStockValue = Number(it.totalStockValue || 0) + val;
          it.price = it.totalStockValue;
          it.lastUpdated = isoDate;
        });
      }

      const prev = Number(s.balance || 0);
      s.balance = finalBal;

      s.history.unshift({
        type: 'bill',
        amount: totalAmt,
        adjType,
        adjAmount: adjAmt,
        paidAmount: paidDeducted,
        note: note || (mode === 'special' ? `Special (${spMode})` : 'Purchase bill'),
        prevBalance: prev,
        newBalance: finalBal,
        date: dateStr,
        isoDate
      });

      if (totalAmt > 0) {
        appState.recentEntries.unshift({
          title: s.name,
          details: note || (mode === 'special' ? 'Special bill' : 'Purchase bill'),
          type: 'supplier_bill',
          amount: totalAmt,
          date: dateStr,
          isoDate
        });
      }

      if (paidDeducted > 0) {
        if (deductCounter) appState.cashAccounts.drawer = Number(appState.cashAccounts.drawer || 0) - paidDeducted;
        appState.recentEntries.unshift({
          title: s.name,
          details: deductCounter ? 'Paid (Counter Cash)' : 'Paid (External)',
          type: 'paid',
          amount: paidDeducted,
          date: dateStr,
          isoDate
        });
      }

      saveState();
      renderAll();
      showBanner(isMl ? '✅ സപ്ലയർ ബിൽ & ലെഡ്ജർ അപ്ഡേറ്റ് ചെയ്തു!' : '✅ Bill & ledger updated!');
    },
    isMl ? 'സേവ് ചെയ്യുക' : 'Save'
  );
}

function requestSaveSupplierCashPay() {
  const isMl = appState.lang === 'ml';
  const supId = document.getElementById('sqPaySupId')?.value;
  const s = appState.suppliers.find(x => x.id === supId);
  const amt = parseFloat(document.getElementById('sqPayAmt')?.value || '0') || 0;
  const fromCounter = !!document.getElementById('sqPayFromCounter')?.checked;
  const note = document.getElementById('sqPayNote')?.value?.trim() || '';
  if (!s || amt <= 0) return showBanner(isMl ? 'തുക നൽകുക' : 'Enter amount', true);

  openConfirmPopup(
    isMl ? '⚠️ പേയ്‌മെന്റ് ഉറപ്പാക്കുക' : '⚠️ Confirm Cash Payment',
    isMl ? `${s.name}-ന് ${amt.toFixed(2)} ${appState.currency} ക്യാഷ് നൽകണോ?` : `Pay ${amt.toFixed(2)} ${appState.currency} cash to ${s.name}?`,
    () => {
      const prev = Number(s.balance || 0);
      s.balance = prev - amt;
      if (fromCounter) appState.cashAccounts.drawer = Number(appState.cashAccounts.drawer || 0) - amt;
      const now = new Date();
      const isoDate = now.toISOString().slice(0, 10);
      const dateStr = now.toLocaleDateString('en-GB');
      s.history.unshift({ type: 'paid', amount: amt, note: note || 'Cash paid', prevBalance: prev, newBalance: s.balance, date: dateStr, isoDate });
      appState.recentEntries.unshift({ title: s.name, details: note || (fromCounter ? 'Cash paid (Counter)' : 'Cash paid'), type: 'paid', amount: amt, date: dateStr, isoDate });
      saveState();
      renderAll();
      showBanner(isMl ? '✅ പേയ്‌മെന്റ് ചേർത്തു!' : '✅ Payment saved!');
    },
    isMl ? 'ഉറപ്പ്' : 'Confirm'
  );
}

function openAddCustomerModal() {
  openModal('➕ Add Customer', `<div class="space-y-2.5 text-xs"><input id="newCustName" type="text" placeholder="Name" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" /><button type="button" onclick="saveNewCustomer()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">Save</button></div>`);
}
function saveNewCustomer() {
  const name = document.getElementById('newCustName')?.value?.trim();
  if (!name) return;
  openConfirmPopup('⚠️ Confirm', `Add customer "${name}"?`, () => {
    appState.customers.push({ id: 'c-' + Date.now(), name, phone: '', balance: 0, history: [] });
    saveState(); renderAll(); showBanner('✅ Customer added');
  }, 'Save');
}

function openAddSupplierModal() {
  openModal('➕ Add Supplier', `<div class="space-y-2.5 text-xs"><input id="newSupName" type="text" placeholder="Name" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" /><button type="button" onclick="saveNewSupplier()" class="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save</button></div>`);
}
function saveNewSupplier() {
  const name = document.getElementById('newSupName')?.value?.trim();
  if (!name) return;
  openConfirmPopup('⚠️ Confirm', `Add supplier "${name}"?`, () => {
    appState.suppliers.push({ id: 'sup-' + Date.now(), name, phone: '', balance: 0, history: [] });
    saveState(); renderAll(); showBanner('✅ Supplier added');
  }, 'Save');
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
      if (type === 'paid') {
        appState.todayOldCreditCollected = Number(appState.todayOldCreditCollected || 0) + amt;
        appState.cashAccounts.drawer = Number(appState.cashAccounts.drawer || 0) + amt;
      }
      const now = new Date();
      const isoDate = now.toISOString().slice(0, 10);
      c.history.unshift({ type, amount: amt, note, prevBalance: prev, newBalance: c.balance, date: now.toLocaleDateString('en-GB'), isoDate });
      appState.recentEntries.unshift({ title: c.name, details: note || type, type, amount: amt, date: now.toLocaleDateString('en-GB'), isoDate });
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
      if (type === 'paid') appState.cashAccounts.drawer = Number(appState.cashAccounts.drawer || 0) - amt;
      const now = new Date();
      const isoDate = now.toISOString().slice(0, 10);
      s.history.unshift({ type, amount: amt, note, prevBalance: prev, newBalance: s.balance, date: now.toLocaleDateString('en-GB'), isoDate });
      appState.recentEntries.unshift({ title: s.name, details: note || type, type: type === 'bill' ? 'supplier_bill' : 'paid', amount: amt, date: now.toLocaleDateString('en-GB'), isoDate });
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
    <button type="button" onclick="cloudResetPassword()" class="w-full py-2 rounded-xl border border-amber-500/40 text-amber-300 text-xs font-extrabold">🔑 Forgot Password / പാസ്‌വേർഡ് മറന്നോ</button>
    </div>
    <div class="card p-4 space-y-2">
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="downloadJsonBackup()" class="py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-300 text-xs font-extrabold">📥 Backup</button>
        <button type="button" onclick="exportExcelCsv()" class="py-2.5 rounded-xl bg-amber-950/60 border border-amber-700/60 text-amber-300 text-xs font-extrabold">📊 CSV</button>
      </div>
    </div>
  `;
}

// Auto Daily Sheet: Counter Cash Reconciliation + Period Summary (Today / Month / All)
function openDailySheetModal(period = dailySheetPeriod) {
  ensureCounterState();
  dailySheetPeriod = period || 'today';
  const isMl = appState.lang === 'ml';
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const monthPrefix = todayIso.slice(0, 7);

  const inPeriod = (iso) => {
    if (!iso) return dailySheetPeriod === 'all';
    if (dailySheetPeriod === 'today') return iso === todayIso;
    if (dailySheetPeriod === 'month') return iso.startsWith(monthPrefix);
    return true;
  };

  const entries = appState.recentEntries.filter(e => inPeriod(e.isoDate));
  const cashIn = entries.filter(e => e.type === 'paid' && !appState.suppliers.some(s => s.name === e.title)).reduce((a, b) => a + Number(b.amount || 0), 0);
  const supPaid = entries.filter(e => e.type === 'paid' && appState.suppliers.some(s => s.name === e.title)).reduce((a, b) => a + Number(b.amount || 0), 0);
  const creditSales = entries.filter(e => e.type === 'credit').reduce((a, b) => a + Number(b.amount || 0), 0);
  const supBills = entries.filter(e => e.type === 'supplier_bill').reduce((a, b) => a + Number(b.amount || 0), 0);

  const openingCash = Number(appState.counterClosing.openingCash ?? appState.cashAccounts.drawer ?? 0);
  const netFlow = Number(appState.todaySales || 0) + cashIn - supPaid;
  window._dcNetFlow = netFlow;
  const expectedCash = openingCash + netFlow;

  openModal(isMl ? '📊 ഓട്ടോ ഡെയ്‌ലി ഷീറ്റ്' : '📊 Auto Daily Sheet', `
    <div class="space-y-3 text-xs">
      <div class="grid grid-cols-3 gap-1.5">
        <button type="button" onclick="openDailySheetModal('today')" class="py-1.5 rounded-xl font-extrabold ${dailySheetPeriod === 'today' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}">${isMl ? 'ഇന്ന്' : 'Today'}</button>
        <button type="button" onclick="openDailySheetModal('month')" class="py-1.5 rounded-xl font-extrabold ${dailySheetPeriod === 'month' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}">${isMl ? 'ഈ മാസം' : 'This Month'}</button>
        <button type="button" onclick="openDailySheetModal('all')" class="py-1.5 rounded-xl font-extrabold ${dailySheetPeriod === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}">${isMl ? 'ഫുൾ' : 'All Time'}</button>
      </div>

      <div class="p-3 rounded-2xl bg-slate-100 space-y-1.5">
        <div class="flex justify-between font-bold"><span>${isMl ? 'ഓപ്പണിംഗ് കൗണ്ടർ ക്യാഷ്' : 'Opening Counter Cash'}</span><input id="dcOpening" type="number" step="0.01" value="${openingCash.toFixed(2)}" oninput="recalcCounterDiff()" class="w-28 px-2 py-1 rounded-lg border bg-white text-right font-black" /></div>
        <div class="flex justify-between"><span>${isMl ? 'ക്രെഡിറ്റ് സെയിൽസ് (പറ്റ്)' : 'Credit Sales'}</span><span class="font-bold text-rose-700">${fmt(creditSales)}</span></div>
        <div class="flex justify-between"><span>${isMl ? 'സപ്ലയർ ബില്ലുകൾ' : 'Supplier Bills'}</span><span class="font-bold text-amber-700">${fmt(supBills)}</span></div>
        <div class="flex justify-between"><span>${isMl ? 'സപ്ലയർക്ക് കൊടുത്ത ക്യാഷ്' : 'Supplier Cash Paid'}</span><span class="font-bold text-slate-700">-${fmt(supPaid)}</span></div>
        <div class="flex justify-between border-t pt-1.5 font-extrabold"><span>${isMl ? 'പ്രതീക്ഷിത കൗണ്ടർ ക്യാഷ്' : 'Expected Counter Cash'}</span><span id="dcExpected">${expectedCash.toFixed(2)} ${appState.currency}</span></div>
        <div class="flex justify-between items-center font-bold"><span>${isMl ? 'ആക്ച്വൽ കൗണ്ടർ ക്യാഷ്' : 'Actual Counter Cash'}</span><input id="dcActual" type="number" step="0.01" placeholder="0.00" oninput="recalcCounterDiff()" class="w-28 px-2 py-1 rounded-lg border-2 border-emerald-600 bg-white text-right font-black" /></div>
        <div class="flex justify-between font-black"><span>${isMl ? 'വ്യത്യാസം (Short/Excess)' : 'Difference'}</span><span id="dcDiff">0.00 ${appState.currency}</span></div>
      </div>

      <button type="button" onclick="confirmCloseCounterDay()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black">
        ✅ ${isMl ? 'കൺഫേം & ഡേ ക്ലോസ് (നാളത്തെ ഓപ്പണിംഗ് ആക്കുക)' : 'Confirm & Close Day'}
      </button>
      <button type="button" onclick="exportExcelCsv()" class="w-full py-2 rounded-xl bg-slate-900 text-white font-extrabold">
        📊 ${isMl ? 'CSV റിപ്പോർട്ട് ഡൗൺലോഡ്' : 'Download CSV'}
      </button>
    </div>
  `);
}

function recalcCounterDiff() {
  const op = parseFloat(document.getElementById('dcOpening')?.value || '0') || 0;
  const expected = op + Number(window._dcNetFlow || 0);
  const expEl = document.getElementById('dcExpected');
  if (expEl) expEl.textContent = `${expected.toFixed(2)} ${appState.currency}`;

  const actRaw = document.getElementById('dcActual')?.value;
  const el = document.getElementById('dcDiff');
  if (!el) return;
  if (actRaw === '' || actRaw === undefined) {
    el.textContent = `0.00 ${appState.currency}`;
    el.className = 'text-slate-700 font-black';
    return;
  }
  const act = parseFloat(actRaw) || 0;
  const diff = act - expected;
  el.textContent = `${diff >= 0 ? '+' : ''}${diff.toFixed(2)} ${appState.currency}`;
  el.className = diff < 0 ? 'text-rose-700 font-black' : 'text-emerald-700 font-black';
}

function confirmCloseCounterDay() {
  const isMl = appState.lang === 'ml';
  const op = parseFloat(document.getElementById('dcOpening')?.value || '0') || 0;
  const expected = op + Number(window._dcNetFlow || 0);
  const actRaw = document.getElementById('dcActual')?.value;
  if (actRaw === '' || actRaw === undefined) return showBanner(isMl ? 'ആക്ച്വൽ കൗണ്ടർ ക്യാഷ് നൽകുക' : 'Enter Actual Counter Cash', true);
  const act = parseFloat(actRaw) || 0;
  const diff = act - expected;

  openConfirmPopup(
    isMl ? '⚠️ ഡേ ക്ലോസ് ഉറപ്പാക്കുക' : '⚠️ Confirm Day Close',
    isMl
      ? `ആക്ച്വൽ ക്യാഷ് ${act.toFixed(2)} ${appState.currency} (Expected: ${expected.toFixed(2)}, വ്യത്യാസം: ${diff >= 0 ? '+' : ''}${diff.toFixed(2)}). നാളത്തെ ഓപ്പണിംഗ് ക്യാഷ് ആയി ഇത് സേവ് ചെയ്യണോ?`
      : `Close day with Actual Cash ${act.toFixed(2)} ${appState.currency} (Expected: ${expected.toFixed(2)}, Diff: ${diff >= 0 ? '+' : ''}${diff.toFixed(2)})?`,
    () => {
      const todayIso = new Date().toISOString().slice(0, 10);
      appState.counterClosing.history.unshift({ date: todayIso, openingCash: op, expectedCash: expected, actualCash: act, diff });
      appState.counterClosing.openingCash = act;
      appState.counterClosing.lastClosedDate = todayIso;
      appState.cashAccounts.drawer = act;
      saveState();
      renderAll();
      showBanner(isMl ? '✅ കൗണ്ടർ ക്യാഷ് ക്ലോസ് ചെയ്തു!' : '✅ Counter cash closed!');
    },
    isMl ? 'ക്ലോസ് ചെയ്യുക' : 'Close Day'
  );
}

window.addEventListener('online', () => { updateSyncDot(false); if (currentUser) syncNowBothWays(); });
window.addEventListener('offline', () => updateSyncDot(false));
window.onload = async function () {
  updateSyncDot(false); renderAll();
  if (sbClient) { const { data } = await sbClient.auth.getSession(); if (data?.session?.user) { currentUser = data.session.user; await pullStateFromCloud(false); } }
  checkAppVersion();
};
