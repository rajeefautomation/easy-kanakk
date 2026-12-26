function parseEntryIsoDate(h) {
  if (h?.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(String(h.isoDate))) return String(h.isoDate);
  const d = String(h?.date || '').trim();
  const m = d.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

function computeSoaData(entity, fromIso, toIso) {
  const rawHistory = [...(entity.history || [])];
  const chrono = rawHistory.map((h, i) => ({
    ...h, _idx: i, iso: parseEntryIsoDate(h), isInc: h.type === 'credit' || h.type === 'bill', amt: Number(h.amount || 0)
  })).sort((a, b) => (a.iso && b.iso && a.iso !== b.iso) ? a.iso.localeCompare(b.iso) : (b._idx - a._idx));

  const totalNetHistory = chrono.reduce((sum, r) => sum + (r.isInc ? r.amt : -r.amt), 0);
  const currentBalance = Number(entity.balance || 0);
  const openingBalance = Number((currentBalance - totalNetHistory).toFixed(2));
  const beforeRows = chrono.filter(r => fromIso && r.iso && r.iso < fromIso);
  const periodOpening = Number((openingBalance + beforeRows.reduce((sum, r) => sum + (r.isInc ? r.amt : -r.amt), 0)).toFixed(2));
  const rows = chrono.filter(r => (!fromIso || !r.iso || r.iso >= fromIso) && (!toIso || !r.iso || r.iso <= toIso));

  let running = periodOpening;
  const computedRows = rows.map(r => {
    running = Number((running + (r.isInc ? r.amt : -r.amt)).toFixed(2));
    return { ...r, runningBalance: running };
  });

  const totalInc = Number(rows.filter(r => r.isInc).reduce((s, r) => s + r.amt, 0).toFixed(2));
  const totalPaid = Number(rows.filter(r => !r.isInc).reduce((s, r) => s + r.amt, 0).toFixed(2));
  const periodNet = Number((totalInc - totalPaid).toFixed(2));
  const closingBalance = Number((periodOpening + periodNet).toFixed(2));

  return { currentBalance, openingBalance, periodOpening, totalInc, totalPaid, periodNet, closingBalance, rows: computedRows };
}

function openSoaModal(entityType, id) {
  const list = entityType === 'supplier' ? appState.suppliers : appState.customers;
  const entity = (list || []).find(x => x.id === id);
  if (!entity) return;
  const isMl = appState.lang === 'ml';
  const now = new Date();
  const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const todayIso = now.toISOString().slice(0, 10);

  openModal(`📄 ${entity.name} • SOA`, `
    <div class="space-y-3 text-xs">
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[10px] font-bold text-slate-500 mb-0.5">${isMl ? 'തീയതി മുതൽ' : 'From Date'}</label>
          <input id="soaFrom" type="date" value="${firstOfMonth}" onchange="renderSoaBody('${entityType}','${escapeHtml(id)}')" class="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-500 mb-0.5">${isMl ? 'തീയതി വരെ' : 'To Date'}</label>
          <input id="soaTo" type="date" value="${todayIso}" onchange="renderSoaBody('${entityType}','${escapeHtml(id)}')" class="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="setSoaPreset('${entityType}','${escapeHtml(id)}','month')" class="py-1.5 rounded-xl bg-slate-100 font-extrabold text-slate-800">${isMl ? 'ഈ മാസം' : 'This Month'}</button>
        <button type="button" onclick="setSoaPreset('${entityType}','${escapeHtml(id)}','all')" class="py-1.5 rounded-xl bg-slate-100 font-extrabold text-slate-800">${isMl ? 'എല്ലാം (All)' : 'All Dates'}</button>
      </div>
      <div id="soaContent"></div>
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button type="button" onclick="shareSoaImage('${entityType}','${escapeHtml(id)}', true)" class="py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">📲 WhatsApp Image</button>
        <button type="button" onclick="shareSoaImage('${entityType}','${escapeHtml(id)}', false)" class="py-2.5 rounded-xl bg-slate-800 text-white font-extrabold">📥 Download PNG</button>
      </div>
    </div>
  `);
  renderSoaBody(entityType, id);
}

function setSoaPreset(entityType, id, preset) {
  const fromEl = document.getElementById('soaFrom');
  const toEl = document.getElementById('soaTo');
  if (!fromEl || !toEl) return;
  if (preset === 'all') { fromEl.value = ''; toEl.value = ''; }
  else {
    const now = new Date();
    fromEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    toEl.value = now.toISOString().slice(0, 10);
  }
  renderSoaBody(entityType, id);
}

function renderSoaBody(entityType, id) {
  const list = entityType === 'supplier' ? appState.suppliers : appState.customers;
  const entity = (list || []).find(x => x.id === id);
  const box = document.getElementById('soaContent');
  if (!entity || !box) return;
  const isMl = appState.lang === 'ml';
  const fromIso = document.getElementById('soaFrom')?.value || '';
  const toIso = document.getElementById('soaTo')?.value || '';
  const soa = computeSoaData(entity, fromIso, toIso);

  box.innerHTML = `
    <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
      <div class="flex justify-between items-center">
        <div>
          <div class="font-black text-slate-900">${escapeHtml(entity.name)}</div>
          <div class="text-[10px] text-slate-500">${escapeHtml(appState.shopName || 'Easy Kanakk')} • ${fromIso || 'Start'} → ${toIso || 'Today'}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-slate-500 font-bold">${isMl ? 'നിലവിലെ ബാക്കി' : 'Current Due'}</div>
          <div class="font-black text-rose-600">${fmt(soa.currentBalance)}</div>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 text-[10px] font-extrabold">
        <div class="p-2 rounded-xl bg-white border border-slate-200"><div class="text-slate-400">Opening</div><div>${soa.periodOpening.toFixed(2)}</div></div>
        <div class="p-2 rounded-xl bg-white border border-slate-200"><div class="text-slate-400">Period Net</div><div class="${soa.periodNet >= 0 ? 'text-rose-600' : 'text-emerald-600'}">${soa.periodNet >= 0 ? '+' : ''}${soa.periodNet.toFixed(2)}</div></div>
        <div class="p-2 rounded-xl bg-white border border-slate-200"><div class="text-slate-400">Closing</div><div>${soa.closingBalance.toFixed(2)}</div></div>
      </div>
      <div class="max-h-48 overflow-y-auto border border-slate-200 rounded-xl bg-white">
        <table class="w-full text-[10px] text-left">
          <thead class="bg-slate-100 text-slate-600 font-extrabold">
            <tr><th class="p-1.5">Date</th><th class="p-1.5">Note</th><th class="p-1.5 text-right">Amt</th><th class="p-1.5 text-right">Bal</th></tr>
          </thead>
          <tbody>
            <tr class="bg-slate-50 font-bold text-slate-600"><td class="p-1.5" colspan="2">Opening Balance</td><td class="p-1.5 text-right">—</td><td class="p-1.5 text-right">${soa.periodOpening.toFixed(2)}</td></tr>
            ${soa.rows.length ? soa.rows.map(r => `
              <tr class="border-t border-slate-100">
                <td class="p-1.5 whitespace-nowrap">${escapeHtml(r.date || r.iso || '')}</td>
                <td class="p-1.5">${escapeHtml(r.note || r.type)}</td>
                <td class="p-1.5 text-right font-extrabold ${r.isInc ? 'text-rose-600' : 'text-emerald-600'}">${r.isInc ? '+' : '-'}${r.amt.toFixed(2)}</td>
                <td class="p-1.5 text-right font-bold text-slate-700">${r.runningBalance.toFixed(2)}</td>
              </tr>
            `).join('') : `<tr><td colspan="4" class="p-3 text-center text-slate-400">No entries in range</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function buildSoaCanvasBlob(entityType, id) {
  return new Promise((resolve, reject) => {
    const list = entityType === 'supplier' ? appState.suppliers : appState.customers;
    const entity = (list || []).find(x => x.id === id);
    if (!entity) return reject(new Error('Entity not found'));
    const fromIso = document.getElementById('soaFrom')?.value || '';
    const toIso = document.getElementById('soaTo')?.value || '';
    const soa = computeSoaData(entity, fromIso, toIso);

    const width = 760, rowH = 38, height = 310 + Math.max(1, soa.rows.length) * rowH;
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, width, 96);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px Inter, sans-serif';
    ctx.fillText(String(appState.shopName || 'Easy Kanakk'), 28, 44);
    ctx.font = '600 14px Inter, sans-serif'; ctx.fillStyle = '#a7f3d0';
    ctx.fillText(`Statement of Account • ${entity.name}`, 28, 72);

    ctx.fillStyle = '#0f172a'; ctx.font = '700 14px Inter, sans-serif';
    ctx.fillText(`Period: ${fromIso || 'Start'} to ${toIso || 'Today'}`, 28, 128);
    ctx.fillStyle = '#be123c';
    ctx.fillText(`Current Due: ${soa.currentBalance.toFixed(2)} ${appState.currency}`, 465, 128);

    let y = 208;
    ctx.font = '600 13px Inter, sans-serif'; ctx.fillStyle = '#475569';
    ctx.fillText(`Opening Balance: ${soa.periodOpening.toFixed(2)}`, 40, y - 14);
    soa.rows.forEach((r, i) => {
      if (i % 2 === 1) { ctx.fillStyle = '#f8fafc'; ctx.fillRect(28, y, width - 56, rowH); }
      ctx.fillStyle = '#0f172a';
      ctx.fillText(String(r.date || r.iso || '').slice(0, 12), 40, y + 24);
      ctx.fillText(String(r.note || r.type || '').slice(0, 32), 165, y + 24);
      ctx.fillStyle = r.isInc ? '#be123c' : '#047857';
      ctx.fillText(`${r.isInc ? '+' : '-'}${r.amt.toFixed(2)}`, 485, y + 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(`${r.runningBalance.toFixed(2)}`, 615, y + 24);
      y += rowH;
    });
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image export failed')), 'image/png');
  });
}

async function shareSoaImage(entityType, id, preferShare = true) {
  const list = entityType === 'supplier' ? appState.suppliers : appState.customers;
  const entity = (list || []).find(x => x.id === id);
  if (!entity) return;
  const blob = await buildSoaCanvasBlob(entityType, id);
  const fileName = `${String(entity.name || 'statement').replace(/[^a-zA-Z0-9_-]/g, '_')}-SOA.png`;
  const file = new File([blob], fileName, { type: 'image/png' });
  if (preferShare && navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ title: `${entity.name} - SOA`, files: [file] });
    showBanner('✅ SOA Image shared!');
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showBanner('📥 SOA PNG downloaded!');
}
