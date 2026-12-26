let _mediaRecorder = null, _audioChunks = [], _isRecordingVoice = false, _voiceStopTimer = null;
let _voiceParsedMeta = { type: 'cash', customerName: '' };

async function callGeminiWithFallback(_ignoredKey, payload) {
  if (sbClient && sbClient.functions) {
    const { data, error } = await sbClient.functions.invoke('gemini-proxy', { body: { payload } });
    if (error) throw new Error(error.message || 'AI server error');
    if (data?.error) throw new Error(typeof data.error === 'string' ? data.error : (data.error.message || 'AI error'));
    return data;
  }
  const res = await fetch(`${SUPABASE_URL}/functions/v1/gemini-proxy`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_ANON_KEY },
    body: JSON.stringify({ payload })
  });
  return await res.json();
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function callGeminiAudio(blob, prompt, onStage) {
  if (onStage) onStage('encoding');
  const base64 = await blobToBase64(blob);
  const mimeType = (blob.type || 'audio/mp4').split(';')[0];
  if (onStage) onStage('ai');
  const json = await callGeminiWithFallback('', {
    contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }] }]
  });
  return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

function buildCustomerDropdownOptions(selectedName = '') {
  const isMl = appState.lang === 'ml';
  const sorted = [...(appState.customers || [])].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  return [
    `<option value="">${isMl ? '-- കസ്റ്റമറെ തിരഞ്ഞെടുക്കുക --' : '-- Select Customer --'}</option>`,
    ...sorted.map(c => `<option value="${escapeHtml(c.name)}" ${selectedName && c.name.toLowerCase() === selectedName.toLowerCase() ? 'selected' : ''}>${escapeHtml(c.name)} (${fmt(c.balance)})</option>`),
    `<option value="__NEW__">${isMl ? '➕ പുതിയ കസ്റ്റമർ (+ New Customer)' : '➕ + New Customer'}</option>`
  ].join('');
}

function findCustomerMatches(name) {
  const clean = String(name || '').trim().toLowerCase();
  if (!clean) return { exact: null, matches: [] };
  const customers = appState.customers || [];
  const exact = customers.find(c => String(c.name || '').trim().toLowerCase() === clean) || null;
  const matches = customers.filter(c => {
    const cn = String(c.name || '').trim().toLowerCase();
    return cn === clean || cn.startsWith(clean + ' ') || cn.includes(clean) || clean.includes(cn);
  });
  return { exact, matches };
}

function setVoiceCustomerWarning(msg = '') {
  const warn = document.getElementById('quickCustWarning');
  if (!warn) return;
  warn.textContent = msg;
  warn.classList.toggle('hidden', !msg);
}

function handleVoiceCustomerSelect(val) {
  const input = document.getElementById('quickCustName');
  if (!input) return;
  if (val === '__NEW__') { input.value = ''; setVoiceCustomerWarning(''); input.focus(); }
  else if (val) { input.value = val; setVoiceCustomerWarning(''); }
}

function syncCustomerDropdownFromName(name) {
  const sel = document.getElementById('quickCustSelect');
  if (!sel) return;
  const clean = String(name || '').trim();
  const { exact, matches } = findCustomerMatches(clean);
  if (exact) { sel.value = exact.name; setVoiceCustomerWarning(''); }
  else if (matches.length > 1) {
    sel.value = '';
    setVoiceCustomerWarning(`⚠️ സമാനമായ പേരുകൾ ഉണ്ട്: ${matches.map(m => m.name).join(', ')}`);
  } else { sel.value = clean ? '__NEW__' : ''; setVoiceCustomerWarning(''); }
}

function openVoiceEntryModal() {
  const isMl = appState.lang === 'ml';
  _voiceParsedMeta = { type: 'cash', customerName: '' };
  openModal(isMl ? '🎤 AI വോയിസ് എൻട്രി' : '🎤 AI Voice Entry', `
    <div class="space-y-3 text-xs">
      <button type="button" id="aiVoiceRecBtn" onclick="toggleVoiceEntryRecording()" class="w-full py-3 rounded-2xl bg-indigo-600 text-white font-extrabold">🎤 ${isMl ? 'സംസാരിക്കാൻ അമർത്തുക' : 'Tap to Speak'}</button>
      <div id="aiVoiceStatus" class="hidden text-center font-bold text-indigo-600"></div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="vTypeCashBtn" onclick="setVoiceEntryType('cash')" class="py-2 rounded-xl bg-emerald-600 text-white font-extrabold">💵 Cash Sale</button>
        <button type="button" id="vTypeCreditBtn" onclick="setVoiceEntryType('credit')" class="py-2 rounded-xl bg-slate-200 text-slate-800 font-extrabold">📖 Credit Sale</button>
      </div>
      <select id="quickCustSelect" onchange="handleVoiceCustomerSelect(this.value)" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 font-bold text-slate-800">${buildCustomerDropdownOptions('')}</select>
      <div id="quickCustWarning" class="hidden px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-extrabold"></div>
      <input id="quickCustName" type="text" oninput="syncCustomerDropdownFromName(this.value)" placeholder="Customer Name" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="quickSaleAmt" type="number" step="0.01" placeholder="Amount (${appState.currency})" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <input id="quickSaleNote" type="text" placeholder="Note / Details" class="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 font-bold" />
      <button type="button" onclick="saveQuickSale()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold">Save Entry</button>
    </div>
  `);
}

function setVoiceEntryType(type) {
  _voiceParsedMeta.type = type === 'credit' ? 'credit' : 'cash';
  document.getElementById('vTypeCashBtn').className = _voiceParsedMeta.type === 'cash' ? 'py-2 rounded-xl bg-emerald-600 text-white font-extrabold' : 'py-2 rounded-xl bg-slate-200 text-slate-800 font-extrabold';
  document.getElementById('vTypeCreditBtn').className = _voiceParsedMeta.type === 'credit' ? 'py-2 rounded-xl bg-rose-600 text-white font-extrabold' : 'py-2 rounded-xl bg-slate-200 text-slate-800 font-extrabold';
}

function stopVoiceRecordingNow() {
  clearTimeout(_voiceStopTimer); _voiceStopTimer = null;
  if (_mediaRecorder && _mediaRecorder.state === 'recording') try { _mediaRecorder.stop(); } catch (e) {}
}

async function toggleVoiceEntryRecording() {
  const btn = document.getElementById('aiVoiceRecBtn');
  const status = document.getElementById('aiVoiceStatus');
  if (_isRecordingVoice) { if (btn) btn.textContent = '⚡ Processing...'; stopVoiceRecordingNow(); return; }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  _audioChunks = [];
  const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
  _mediaRecorder = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 16000 } : { audioBitsPerSecond: 16000 });
  _isRecordingVoice = true;
  if (btn) btn.textContent = '⏹️ Stop Recording';
  if (status) { status.classList.remove('hidden'); status.textContent = '🎤 സംസാരിക്കൂ...'; }
  _mediaRecorder.ondataavailable = e => { if (e.data?.size > 0) _audioChunks.push(e.data); };
  _mediaRecorder.onstop = async () => {
    _isRecordingVoice = false; stream.getTracks().forEach(t => t.stop());
    if (btn) btn.textContent = '🎤 Tap to Speak';
    const blob = new Blob(_audioChunks, { type: _mediaRecorder.mimeType || mime || 'audio/mp4' });
    const t0 = performance.now();
    const raw = await callGeminiAudio(blob, 'JSON only: {"amount":0,"type":"cash|credit","customerName":"","note":""}.', s => {
      if (status) status.textContent = `⚡ ${s} (${((performance.now() - t0) / 1000).toFixed(1)}s)`;
    });
    const match = String(raw).replace(/```json|```/g, '').trim().match(/\{[\s\S]*\}/);
    if (!match) return;
    const parsed = JSON.parse(match[0]);
    if (Number(parsed.amount || 0) > 0) document.getElementById('quickSaleAmt').value = Number(parsed.amount).toFixed(2);
    const custName = String(parsed.customerName || '').replace(/[\u0D00-\u0D7F]/g, '').trim();
    if (custName) { document.getElementById('quickCustName').value = custName; syncCustomerDropdownFromName(custName); }
    const note = matchSpecialItemNote(String(parsed.note || '').replace(/[\u0D00-\u0D7F]/g, '').trim());
    document.getElementById('quickSaleNote').value = note || (parsed.type === 'credit' ? 'Credit purchase' : 'Cash sale');
    setVoiceEntryType(parsed.type === 'credit' ? 'credit' : 'cash');
    if (status) status.textContent = `✅ Done (${((performance.now() - t0) / 1000).toFixed(1)}s)`;
  };
  _mediaRecorder.start();
  _voiceStopTimer = setTimeout(stopVoiceRecordingNow, 10000);
}

function saveQuickSale() {
  stopVoiceRecordingNow();
  const amt = parseFloat(document.getElementById('quickSaleAmt')?.value || '0') || 0;
  const note = document.getElementById('quickSaleNote')?.value?.trim() || '';
  const custInput = document.getElementById('quickCustName')?.value?.trim() || '';
  if (amt <= 0) return showBanner('Enter valid amount', true);
  const now = new Date(), dateStr = now.toLocaleDateString('en-GB'), isoDate = now.toISOString().slice(0, 10);
  if (_voiceParsedMeta.type === 'credit') {
    const name = custInput || 'Credit Customer';
    let cust = appState.customers.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (!cust) { cust = { id: 'c-' + Date.now(), name, phone: '', balance: 0, history: [] }; appState.customers.push(cust); }
    const prev = Number(cust.balance || 0);
    cust.balance = prev + amt;
    cust.history.unshift({ type: 'credit', amount: amt, note: note || 'Credit purchase', prevBalance: prev, newBalance: cust.balance, date: dateStr, isoDate });
    appState.recentEntries.unshift({ title: cust.name, details: note || 'Credit purchase', type: 'credit', amount: amt, date: dateStr });
  } else {
    appState.todaySales = Number(appState.todaySales || 0) + amt;
    appState.recentEntries.unshift({ title: 'Cash Sale', details: note || 'Cash sale', type: 'paid', amount: amt, date: dateStr });
  }
  saveState(); closeModal(); renderAll(); showBanner('✅ Saved!');
}
