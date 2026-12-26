function renderSpecialItemsCard() {
  const isMl = appState.lang === 'ml';
  const items = appState.specialItems || [];
  return `
    <div class="card p-3.5 space-y-2.5">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-extrabold text-amber-300">⭐ ${isMl ? 'സ്പെഷ്യൽ ഐറ്റംസ്' : 'Special Items'}</h2>
        <button type="button" onclick="openSpecialItemModal(-1)" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-black">+ Add</button>
      </div>
      ${items.length ? `
        <div class="flex flex-wrap gap-2">
          ${items.map((it, idx) => `
            <div class="sub-card px-3 py-2 flex items-center gap-2 text-xs">
              <button type="button" onclick="openSpecialItemModal(${idx})" class="text-left font-bold">
                <span>${escapeHtml(it.name)}</span>
                ${Number(it.price || 0) > 0 ? `<span class="text-emerald-400 ml-1">${Number(it.price).toFixed(2)} ${appState.currency}</span>` : ''}
              </button>
              <button type="button" onclick="deleteSpecialItem(${idx})" class="text-rose-400 font-black px-1">✕</button>
            </div>
          `).join('')}
        </div>
      ` : `<div class="text-[11px] text-slate-400">${isMl ? 'പ്രത്യേക ഇനങ്ങൾ ചേർക്കാം (വോയിസ് നോട്ടിൽ എളുപ്പം ഉപയോഗിക്കാൻ)' : 'Add high-margin or regular items for quick voice notes'}</div>`}
    </div>
  `;
}

function openSpecialItemModal(index = -1) {
  const isMl = appState.lang === 'ml';
  const it = index >= 0 ? appState.specialItems?.[index] : null;
  openModal(index >= 0 ? (isMl ? '✏️ ഇനം മാറ്റുക' : '✏️ Edit Item') : (isMl ? '⭐ പുതിയ സ്പെഷ്യൽ ഐറ്റം' : '⭐ Add Special Item'), `
    <div class="space-y-2.5 text-xs">
      <input id="spName" type="text" value="${escapeHtml(it?.name || '')}" placeholder="${isMl ? 'ഇനത്തിന്റെ പേര്' : 'Item Name'}" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="spPrice" type="number" step="0.01" value="${it?.price ?? ''}" placeholder="Price (${appState.currency})" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="spNote" type="text" value="${escapeHtml(it?.note || '')}" placeholder="Note / Tag" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <button type="button" onclick="saveSpecialItem(${index})" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">${isMl ? 'സേവ് ചെയ്യുക' : 'Save Item'}</button>
    </div>
  `);
}

function saveSpecialItem(index = -1) {
  const name = document.getElementById('spName')?.value?.trim();
  const price = parseFloat(document.getElementById('spPrice')?.value || '0') || 0;
  const note = document.getElementById('spNote')?.value?.trim() || '';
  if (!name) return showBanner('Enter item name', true);
  appState.specialItems = appState.specialItems || [];
  if (index >= 0 && appState.specialItems[index]) appState.specialItems[index] = { name, price, note };
  else appState.specialItems.push({ name, price, note });
  saveState(); closeModal(); renderAll(); showBanner('⭐ Special item saved!');
}

function deleteSpecialItem(index) {
  appState.specialItems.splice(index, 1);
  saveState(); renderAll(); showBanner('Item removed');
}

function matchSpecialItemNote(rawNote) {
  const q = String(rawNote || '').trim().toLowerCase();
  if (!q) return '';
  const hit = (appState.specialItems || []).find(it => String(it.name || '').toLowerCase().includes(q) || q.includes(String(it.name || '').toLowerCase()));
  return hit ? hit.name : rawNote;
}
