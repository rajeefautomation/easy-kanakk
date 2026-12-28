let _pendingConfirmCallback = null;

function openConfirmPopup(title, message, onConfirm, confirmLabel = 'Confirm') {
  const isMl = appState.lang === 'ml';
  _pendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
  openModal(title || (isMl ? '⚠️ ഉറപ്പാക്കുക' : '⚠️ Confirm'), `
    <div class="space-y-3 text-xs">
      <p class="font-bold text-slate-700 leading-relaxed">${escapeHtml(message)}</p>
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button type="button" onclick="closeModal()" class="py-2.5 rounded-xl bg-slate-200 text-slate-800 font-extrabold">
          ${isMl ? 'വേണ്ട (Cancel)' : 'Cancel'}
        </button>
        <button type="button" onclick="executeConfirmPopup()" class="py-2.5 rounded-xl bg-rose-600 text-white font-extrabold">
          ${escapeHtml(confirmLabel)}
        </button>
      </div>
    </div>
  `);
}

function executeConfirmPopup() {
  const fn = _pendingConfirmCallback;
  _pendingConfirmCallback = null;
  closeModal();
  if (fn) fn();
}

function getSpecialItemsMode() {
  return appState.specialItemsMode || 'total'; // 'itemwise' | 'total'
}

function setSpecialItemsMode(mode) {
  appState.specialItemsMode = mode === 'itemwise' ? 'itemwise' : 'total';
  saveState();
}

function renderSpecialItemsCard() {
  const isMl = appState.lang === 'ml';
  const items = appState.specialItems || [];
  return `
    <div class="card p-3.5 space-y-2.5">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-extrabold text-amber-300">⭐ ${isMl ? 'സ്പെഷ്യൽ ഐറ്റംസ്' : 'Special Items'}</h2>
        <button type="button" onclick="switchTab('settings')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 text-[11px] font-bold">
          ⚙️ ${isMl ? 'കണക്കിൽ മാനേജ് ചെയ്യുക' : 'Manage in Settings'}
        </button>
      </div>
      ${items.length ? `
        <div class="flex flex-wrap gap-2">
          ${items.map((it) => `
            <div class="sub-card px-3 py-1.5 text-xs font-bold">
              <span>${escapeHtml(it.name || 'Item')}</span>
              ${Number(it.totalStockValue || it.price || 0) > 0 ? `<span class="text-emerald-400 ml-1">${Number(it.totalStockValue || it.price).toFixed(2)} ${appState.currency}</span>` : ''}
            </div>
          `).join('')}
        </div>
      ` : `<div class="text-[11px] text-slate-400">${isMl ? 'കണക്ക് (Settings) പേജിൽ നിന്ന് സ്പെഷ്യൽ ഐറ്റംസ് ചേർക്കാം' : 'Add Special Items from Settings'}</div>`}
    </div>
  `;
}

function renderSpecialItemsManagerCard() {
  const isMl = appState.lang === 'ml';
  const items = appState.specialItems || [];
  return `
    <div class="card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-extrabold text-amber-300">⭐ ${isMl ? 'സ്പെഷ്യൽ ഐറ്റംസ് മാനേജ് ചെയ്യുക' : 'Manage Special Items'}</h2>
        <button type="button" onclick="openSpecialItemModal(-1)" class="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black">
          + ${isMl ? 'ചേർക്കുക' : 'Add'}
        </button>
      </div>
      ${items.length ? `
        <div class="space-y-2">
          ${items.map((it, idx) => `
            <div class="sub-card p-2.5 flex items-center justify-between gap-2 text-xs">
              <div>
                <div class="font-extrabold">${escapeHtml(it.name || 'Item')}</div>
                <div class="text-[10px] text-slate-400">
                  ${isMl ? 'വാല്യൂ' : 'Value'}: ${Number(it.totalStockValue || it.price || 0).toFixed(2)} ${appState.currency}
                  ${it.note ? ` • ${escapeHtml(it.note)}` : ''}
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="openSpecialItemModal(${idx})" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-bold text-[11px]">
                  ✏️ ${isMl ? 'മാറ്റുക' : 'Edit'}
                </button>
                <button type="button" onclick="confirmDeleteSpecialItem(${idx})" class="px-2.5 py-1 rounded-lg bg-rose-950 border border-rose-700 text-rose-300 font-bold text-[11px]">
                  🗑️ ${isMl ? 'നീക്കുക' : 'Remove'}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="text-xs text-slate-400">${isMl ? 'സ്പെഷ്യൽ ഐറ്റംസ് ഒന്നുമില്ല' : 'No special items yet'}</div>`}
    </div>
  `;
}

function openSpecialItemModal(index = -1) {
  const isMl = appState.lang === 'ml';
  const it = index >= 0 ? appState.specialItems?.[index] : null;
  openModal(index >= 0 ? (isMl ? '✏️ ഇനം മാറ്റുക' : '✏️ Edit Item') : (isMl ? '⭐ പുതിയ സ്പെഷ്യൽ ഐറ്റം' : '⭐ Add Special Item'), `
    <div class="space-y-2.5 text-xs">
      <input id="spName" type="text" value="${escapeHtml(it?.name || '')}" placeholder="${isMl ? 'ഇനത്തിന്റെ പേര്' : 'Item Name'}" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="spPrice" type="number" step="0.01" value="${it?.totalStockValue ?? it?.price ?? ''}" placeholder="Value (${appState.currency})" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="spNote" type="text" value="${escapeHtml(it?.note || '')}" placeholder="Note / Tag" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <button type="button" onclick="requestSaveSpecialItem(${index})" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">
        ${isMl ? 'സേവ് ചെയ്യുക' : 'Save Item'}
      </button>
    </div>
  `);
}

function requestSaveSpecialItem(index = -1) {
  const isMl = appState.lang === 'ml';
  const name = document.getElementById('spName')?.value?.trim();
  const val = parseFloat(document.getElementById('spPrice')?.value || '0') || 0;
  const note = document.getElementById('spNote')?.value?.trim() || '';
  if (!name) return showBanner(isMl ? 'ഇനത്തിന്റെ പേര് നൽകുക' : 'Enter item name', true);

  const msg = index >= 0
    ? (isMl ? `"${name}" എന്ന ഇനത്തിലെ മാറ്റം സേവ് ചെയ്യണോ?` : `Save changes to "${name}"?`)
    : (isMl ? `"${name}" എന്ന പുതിയ സ്പെഷ്യൽ ഐറ്റം ചേർക്കണോ?` : `Add new special item "${name}"?`);

  openConfirmPopup(
    isMl ? '⚠️ സേവ് ചെയ്യണോ?' : '⚠️ Confirm Save',
    msg,
    () => {
      appState.specialItems = appState.specialItems || [];
      const prev = index >= 0 ? appState.specialItems[index] : null;
      const itemObj = { name, price: val, totalStockValue: val, note, lastUpdated: new Date().toISOString().slice(0, 10) };
      if (prev) appState.specialItems[index] = Object.assign({}, prev, itemObj);
      else appState.specialItems.push(itemObj);
      saveState();
      renderAll();
      showBanner(isMl ? '⭐ സ്പെഷ്യൽ ഐറ്റം സേവ് ചെയ്തു!' : '⭐ Special item saved!');
    },
    isMl ? 'സേവ് ചെയ്യുക' : 'Save'
  );
}

function confirmDeleteSpecialItem(index) {
  const isMl = appState.lang === 'ml';
  const it = appState.specialItems?.[index];
  if (!it) return;
  openConfirmPopup(
    isMl ? '🗑️ ഇനം നീക്കണോ?' : '🗑️ Remove Item',
    isMl ? `"${it.name}" എന്ന ഇനം നീക്കാൻ ഉറപ്പാണോ?` : `Are you sure you want to remove "${it.name}"?`,
    () => {
      appState.specialItems.splice(index, 1);
      saveState();
      renderAll();
      showBanner(isMl ? 'ഇനം നീക്കി' : 'Item removed');
    },
    isMl ? 'നീക്കുക' : 'Remove'
  );
}

function matchSpecialItemNote(rawNote) {
  const q = String(rawNote || '').trim().toLowerCase();
  if (!q) return '';
  const hit = (appState.specialItems || []).find(it => String(it.name || '').toLowerCase().includes(q) || q.includes(String(it.name || '').toLowerCase()));
  return hit ? hit.name : rawNote;
}
