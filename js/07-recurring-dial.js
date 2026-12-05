// ══ Recurring Template — pilihan hari berformasi lingkaran (8 fase bulan) ══
// Urutan = siklus bulan searah jarum jam dari atas. Sun–Sat memakai fase yang sama dengan tabel
// minggu di Cash Flow; New Moon (fase ke-8 yang tersisa) dipakai untuk "Setiap hari".
// Konsep interaksi sama dengan grid Saving Tracker: tap = pilih, tahan = intip (di sini: nama hari).
const _ph = id => '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-' + id + '"></use></svg>';
const RT_DAY_OPTIONS = [
    { value: 'everyday', name: 'Setiap hari', note: 'load ke semua hari', icon: '<svg class="icon" aria-hidden="true"><use href="#i-phase-new"></use></svg>' },
    { value: 'sun', name: 'Sunday',    note: 'hanya hari itu', icon: _ph('waxing-crescent') },
    { value: 'mon', name: 'Monday',    note: 'hanya hari itu', icon: _ph('first-quarter') },
    { value: 'tue', name: 'Tuesday',   note: 'hanya hari itu', icon: _ph('waxing-gibbous') },
    { value: 'wed', name: 'Wednesday', note: 'hanya hari itu', icon: _ph('full') },
    { value: 'thu', name: 'Thursday',  note: 'hanya hari itu', icon: _ph('waning-gibbous') },
    { value: 'fri', name: 'Friday',    note: 'hanya hari itu', icon: _ph('last-quarter') },
    { value: 'sat', name: 'Saturday',  note: 'hanya hari itu', icon: _ph('waning-crescent') }
];
const RT_DIAL_RADIUS = 38;     // jarak pusat bulan ke pusat cincin, dalam % lebar dial
const RT_HOLD_MS     = 500;    // sama dengan hold di grid Saving Tracker
let _rtDay = 'everyday';
let _rtHoldTimer = null, _rtHoldShown = false, _rtSuppressClickUntil = 0, _rtPeekBtn = null;

function getRtDay() { return _rtDay; }

function setRtDay(value, opts) {
    const opt = RT_DAY_OPTIONS.find(o => o.value === value) || RT_DAY_OPTIONS[0];
    const changed = opt.value !== _rtDay;
    _rtDay = opt.value;
    syncRtDial(!!(opts && opts.animate) && changed);
}

// Selaraskan tampilan dial dengan _rtDay (bulan terpilih, teks tengah, aksesibilitas)
function syncRtDial(animate) {
    const dial = document.getElementById('rtDial');
    if (!dial) return;
    dial.querySelectorAll('.rt-moon').forEach(btn => {
        const on = btn.dataset.value === _rtDay;
        btn.classList.toggle('is-selected', on);
        btn.setAttribute('aria-checked', on ? 'true' : 'false');
        btn.tabIndex = on ? 0 : -1;
        if (on && animate) {
            btn.classList.remove('is-burst');
            void btn.offsetWidth;                         // restart animasi
            btn.classList.add('is-burst');
        }
    });
    const opt   = RT_DAY_OPTIONS.find(o => o.value === _rtDay) || RT_DAY_OPTIONS[0];
    const title = document.getElementById('rtDialTitle');
    const note  = document.getElementById('rtDialNote');
    title.textContent = opt.name;
    note.textContent  = opt.note;
    if (animate) {
        [title, note].forEach(el => { el.classList.remove('swap'); });
        void title.offsetWidth;
        [title, note].forEach(el => { el.classList.add('swap'); });
    }
}

// Tooltip nama hari saat bulan ditahan — tampilan sama dengan tooltip nominal Saving Tracker
function showRtPeek(btn) {
    const opt = RT_DAY_OPTIONS.find(o => o.value === btn.dataset.value);
    if (!opt) return;
    hideTooltip();
    const tip = document.createElement('div');
    tip.className = 'moon-tooltip show rt-day-tip';
    tip.textContent = opt.name;
    document.body.appendChild(tip);

    const r = btn.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    let top  = r.top - t.height - 10;
    let left = r.left + r.width / 2 - t.width / 2;
    if (top < 8) top = r.bottom + 10;
    left = Math.max(10, Math.min(left, window.innerWidth - t.width - 10));
    tip.style.top  = top + 'px';
    tip.style.left = left + 'px';

    btn.classList.add('is-peek');
    _rtPeekBtn = btn;
    _rtHoldShown = true;
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
}

function hideRtPeek() {
    clearTimeout(_rtHoldTimer);
    _rtHoldTimer = null;
    if (_rtPeekBtn) { _rtPeekBtn.classList.remove('is-peek'); _rtPeekBtn = null; }
    hideTooltip();
    if (_rtHoldShown) {
        _rtHoldShown = false;
        _rtSuppressClickUntil = performance.now() + 500;  // tahan = hanya mengintip, jangan ikut memilih
    }
}

function buildRtDial() {
    const dial = document.getElementById('rtDial');
    if (!dial || dial.dataset.built) return;
    dial.dataset.built = '1';

    RT_DAY_OPTIONS.forEach((opt, i) => {
        const a = i * Math.PI / 4;                        // 45° per fase, searah jarum jam dari atas
        const slot = document.createElement('div');
        slot.className = 'rt-slot';
        slot.style.setProperty('--x', (50 + RT_DIAL_RADIUS * Math.sin(a)).toFixed(3) + '%');
        slot.style.setProperty('--y', (50 - RT_DIAL_RADIUS * Math.cos(a)).toFixed(3) + '%');
        slot.style.setProperty('--i', i);
        slot.innerHTML = '<div class="rt-moon-wrap"><button type="button" class="rt-moon" role="radio" aria-checked="false" tabindex="-1"'
                       + ' data-value="' + opt.value + '" aria-label="' + escapeHTML(opt.name) + '">' + opt.icon + '</button></div>';
        dial.appendChild(slot);
    });

    // Hold-to-peek: touch + mouse, mengikuti pola grid Saving Tracker
    let startX = 0, startY = 0;
    const begin = (btn, x, y) => {
        _rtHoldShown = false; startX = x; startY = y;
        clearTimeout(_rtHoldTimer);
        _rtHoldTimer = setTimeout(() => showRtPeek(btn), RT_HOLD_MS);
    };
    const moved = (x, y) => { if (_rtHoldTimer && Math.hypot(x - startX, y - startY) > 10) hideRtPeek(); };

    dial.addEventListener('touchstart',  e => { const b = e.target.closest('.rt-moon'); if (b) begin(b, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    dial.addEventListener('touchmove',   e => moved(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    dial.addEventListener('touchend',    hideRtPeek);
    dial.addEventListener('touchcancel', hideRtPeek);
    dial.addEventListener('mousedown',   e => { const b = e.target.closest('.rt-moon'); if (b && e.button === 0) begin(b, e.clientX, e.clientY); });
    dial.addEventListener('mousemove',   e => moved(e.clientX, e.clientY));
    dial.addEventListener('mouseup',     hideRtPeek);
    dial.addEventListener('mouseleave',  hideRtPeek);

    dial.addEventListener('click', e => {
        const btn = e.target.closest('.rt-moon');
        if (!btn || performance.now() < _rtSuppressClickUntil) return;
        setRtDay(btn.dataset.value, { animate: true });
    });

    // Keyboard: panah menggeser pilihan mengikuti siklus bulan
    dial.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const cur  = RT_DAY_OPTIONS.findIndex(o => o.value === _rtDay);
        const next = RT_DAY_OPTIONS[(cur + step + RT_DAY_OPTIONS.length) % RT_DAY_OPTIONS.length];
        setRtDay(next.value, { animate: true });
        const nb = dial.querySelector('.rt-moon[data-value="' + next.value + '"]');
        if (nb) nb.focus();
    });

    // Bersihkan penanda animasi sekali-jalan
    dial.addEventListener('animationend', e => {
        if (e.animationName === 'rtBurst')   e.target.classList.remove('is-burst');
        if (e.animationName === 'rtTitleIn') e.target.classList.remove('swap');
    });
}

function openRecurringModal() {
    loadRecurringTemplates();
    renderTemplateList();
    buildRtDial();
    syncRtDial(false);
    document.getElementById('recurringModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeRecurringModal() {
    document.getElementById('recurringModal').classList.remove('active');
    document.body.style.overflow = '';
}

function setRtType(type) {
    rtCurrentType = type;
    const incBtn = document.getElementById('rtTypeIncome');
    const expBtn = document.getElementById('rtTypeExpense');
    if (type === 'income') {
        incBtn.style.background  = 'var(--bg-beige-dark)';
        incBtn.style.color       = 'var(--text-primary)';
        incBtn.style.fontWeight  = 'bold';
        expBtn.style.background  = 'var(--bg-white)';
        expBtn.style.color       = 'var(--text-secondary)';
        expBtn.style.fontWeight  = 'normal';
    } else {
        expBtn.style.background  = 'var(--bg-beige-dark)';
        expBtn.style.color       = 'var(--text-primary)';
        expBtn.style.fontWeight  = 'bold';
        incBtn.style.background  = 'var(--bg-white)';
        incBtn.style.color       = 'var(--text-secondary)';
        incBtn.style.fontWeight  = 'normal';
    }
}

function renderTemplateList() {
    const container = document.getElementById('recurringList');
    if (recurringTemplates.length === 0) {
        container.innerHTML = '<div style="text-align:center; font-size:0.82em; color:var(--text-tertiary); font-style:italic; padding:10px 0;">Belum ada template. Tambahkan di bawah!</div>';
        return;
    }
    const DAY_LABELS = { sun:'Sun', mon:'Mon', tue:'Tue', wed:'Wed', thu:'Thu', fri:'Fri', sat:'Sat', everyday:'Setiap Hari' };
    container.innerHTML = recurringTemplates.map(t => `
                <div style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:var(--bg-white); border:1.5px solid var(--border-color); border-radius:10px; margin-bottom:8px;">
                    <span style="font-size:1.3em; flex-shrink:0;">${t.emoji || (t.type==='income'?'<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>':'<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>')}</span>
                    <div style="flex:1; min-width:0;">
                        <div style="font-size:0.88em; font-weight:bold; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHTML(t.name)}</div>
                        <div style="font-size:0.75em; color:var(--text-tertiary); margin-top:2px;">
                            Rp ${t.amount.toLocaleString('en-US')} &middot; ${t.type === 'income' ? '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg> Income' : '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg> Expense'} &middot; ${DAY_LABELS[t.day] || t.day}
                        </div>
                    </div>
                    <button onclick="applyTemplate('${t.id}')"
                        style="padding:6px 10px; border:1.5px solid var(--border-color); border-radius:7px; background:var(--bg-beige-dark); font-family:Georgia,serif; font-size:0.75em; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                        <svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg> Load
                    </button>
                    <button onclick="deleteTemplate('${t.id}')"
                        style="padding:6px 8px; border:1.5px solid var(--border-color); border-radius:7px; background:var(--bg-white); font-family:Georgia,serif; font-size:0.75em; cursor:pointer; color:var(--text-tertiary); flex-shrink:0;">
                        <svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg>
                    </button>
                </div>
            `).join('');
}

function submitNewTemplate() {
    const name   = (document.getElementById('rtName').value || '').trim().slice(0, 60);
    const emoji  = (document.getElementById('rtEmoji').value || '').trim().slice(0, 10);
    let amount   = parseFloat(document.getElementById('rtAmount').value);
    const day    = getRtDay();

    if (!name)         { moonAlert('Masukkan nama template.', 'warning'); return; }
    if (!amount || amount <= 0) { moonAlert('Masukkan jumlah yang valid.', 'warning'); return; }
    if (amount > 999999999) amount = 999999999;

    const template = {
        id:     'rt_' + Date.now(),
        emoji:  emoji || (rtCurrentType === 'income' ? '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>'),
        name:   name,
        amount: amount,
        type:   rtCurrentType,
        day:    day
    };

    recurringTemplates.push(template);
    saveRecurringTemplates();
    renderTemplateList();

    // Reset form
    document.getElementById('rtName').value   = '';
    document.getElementById('rtEmoji').value  = '';
    document.getElementById('rtAmount').value = '';
    setRtDay('everyday', { animate: true });
}

function _injectTemplateEntry(t, targetDay) {
    const entry = {
        id:            Date.now() + Math.random(),
        amount:        t.amount,
        type:          'category',
        category:      'recurring',
        categoryEmoji: t.emoji || (t.type === 'income' ? '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>'),
        categoryName:  t.name,
        timestamp:     new Date().toISOString()
    };
    if (t.type === 'income') {
        window.cashflowEntries[targetDay].income.push(entry);
    } else {
        window.cashflowEntries[targetDay].expense.push(entry);
    }
}

function applyTemplate(id) {
    const t = recurringTemplates.find(r => r.id === id);
    if (!t) return;
    const DAYS = ['sun','mon','tue','wed','thu','fri','sat'];
    if (t.day === 'everyday') {
        DAYS.forEach(d => _injectTemplateEntry(t, d));
        DAYS.forEach(d => updateDayDisplay(d));
    } else {
        _injectTemplateEntry(t, t.day);
        updateDayDisplay(t.day);
    }
    calculateTotal();
    saveWeekData();
    moonAlert('✅ "' + t.name + '" berhasil di-load!', 'success');
}

function applyAllTemplates() {
    if (recurringTemplates.length === 0) {
        moonAlert('Belum ada template yang disimpan.', 'warning');
        return;
    }
    moonConfirm(
        recurringTemplates.length + ' template akan ditambahkan ke minggu ini.',
        function() {
            const DAYS = ['sun','mon','tue','wed','thu','fri','sat'];
            recurringTemplates.forEach(t => {
                if (t.day === 'everyday') {
                    DAYS.forEach(d => _injectTemplateEntry(t, d));
                } else {
                    _injectTemplateEntry(t, t.day);
                }
            });
            DAYS.forEach(d => updateDayDisplay(d));
            calculateTotal();
            saveWeekData();
            closeRecurringModal();
            moonAlert('✅ Semua template berhasil di-load!', 'success');
        },
        { icon: '<svg class="icon" aria-hidden="true"><use href="#i-repeat"></use></svg>', title: 'Load All Templates?', okLabel: 'Load' }
    );
}

function deleteTemplate(id) {
    moonConfirm('Template ini akan dihapus permanen.', function() {
        recurringTemplates = recurringTemplates.filter(r => r.id !== id);
        saveRecurringTemplates();
        renderTemplateList();
    }, { danger: true, title: 'Hapus template?', okLabel: 'Hapus' });
}

// Close recurring modal on outside tap
document.addEventListener('click', function(event) {
    const modal = document.getElementById('recurringModal');
    if (event.target === modal) closeRecurringModal();
});

// ── Spend with Intention System ──

// Global intention data storage
window.intentionData = {
    needs: [],
    wants: [],
    joys: []
};

let currentIntentionType = null;
let currentJoysRating = 3;

// Load intention data from localStorage
function loadIntentionData() {
    const saved = localStorage.getItem('moonbow_intention');
    if (saved) {
        try { window.intentionData = JSON.parse(saved); } catch (e) { /* data rusak → mulai dari kosong */ }
    }
    // Bentuk data dipastikan lengkap (cadangan lama / data rusak tidak boleh membuat halaman gagal digambar)
    const d = window.intentionData || {};
    window.intentionData = Object.assign({}, d, {
        needs: Array.isArray(d.needs) ? d.needs : [],
        wants: Array.isArray(d.wants) ? d.wants : [],
        joys:  Array.isArray(d.joys)  ? d.joys  : []
    });
    // Selalu digambar — termasuk saat masih kosong, supaya keterangan "belum ada" dan lencana jumlah tampil
    renderIntentionLists();
}

// Save intention data to localStorage
function saveIntentionDataToStorage() {
    localStorage.setItem('moonbow_intention', JSON.stringify(window.intentionData));
}

// Open intention modal
function openIntentionModal(type) {
    currentIntentionType = type;
    
    // Close all modals first
    document.querySelectorAll('.intention-modal').forEach(m => m.classList.remove('active'));
    
    // IMPORTANT: Clear ALL selected classes from ALL radio options globally
    document.querySelectorAll('.intention-radio-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    
    // Reset forms
    if (type === 'needs') {
        document.getElementById('needsItemName').value = '';
        document.getElementById('needsItemPrice').value = '';
        
        // Clear all radio selections and remove selected classes
        document.querySelectorAll('input[name="needsType"]').forEach(r => {
            r.checked = false;
            const option = r.closest('.intention-radio-option');
            if (option) option.classList.remove('selected');
        });
        document.querySelectorAll('input[name="needsAfford"]').forEach(r => {
            r.checked = false;
            const option = r.closest('.intention-radio-option');
            if (option) option.classList.remove('selected');
        });
        document.querySelectorAll('input[name="needsHave"]').forEach(r => {
            r.checked = false;
            const option = r.closest('.intention-radio-option');
            if (option) option.classList.remove('selected');
        });
        
        document.getElementById('needsProblem').value = '';
        
        document.getElementById('intentionNeedsModal').classList.add('active');
    } else if (type === 'wants') {
        document.getElementById('wantsItemName').value = '';
        document.getElementById('wantsItemPrice').value = '';
        setSimplePickerValue('wantsWaitingPeriod', '7', WAITING_PERIOD_OPTIONS);
        document.getElementById('wantsReason').value = '';
        setSimplePickerValue('wantsPriority', 'medium', PRIORITY_OPTIONS);
        
        document.getElementById('intentionWantsModal').classList.add('active');
    } else if (type === 'joys') {
        document.getElementById('joysItemName').value = '';
        document.getElementById('joysItemPrice').value = '';
        document.getElementById('joysRating').value = '3';
        document.getElementById('joysNotes').value = '';
        setTriggerValue('need');
        
        // Clear all radio selections and remove selected classes
        document.querySelectorAll('input[name="joysWorth"]').forEach(r => {
            r.checked = false;
            const option = r.closest('.intention-radio-option');
            if (option) option.classList.remove('selected');
        });
        
        currentJoysRating = 3;
        updateStarDisplay();
        
        document.getElementById('intentionJoysModal').classList.add('active');
    }
    
    document.body.style.overflow = 'hidden';
}

// Close intention modal
function closeIntentionModal() {
    document.querySelectorAll('.intention-modal').forEach(m => m.classList.remove('active'));
    document.body.style.overflow = '';
}

function submitNeedsItem() {
    const name = document.getElementById('needsItemName').value.trim().slice(0, 80);
    let price = parseFloat(document.getElementById('needsItemPrice').value);
    const type = document.querySelector('input[name="needsType"]:checked')?.value;
    const afford = document.querySelector('input[name="needsAfford"]:checked')?.value;
    const have = document.querySelector('input[name="needsHave"]:checked')?.value;
    const problem = document.getElementById('needsProblem').value.trim().slice(0, 500);
    
    if (!name || !price || price <= 0) {
        moonAlert('Please fill in item name and a valid price.', 'warning');
        return;
    }
    if (price > 999999999) price = 999999999;
    
    if (!type || !afford || !have) {
        moonAlert('Please answer all checklist questions.', 'warning');
        return;
    }
    
    if (type === 'want') {
        const wantItem = {
            id: Date.now(),
            name: name,
            price: price,
            waitingPeriod: 7,
            reason: problem || 'Moved from needs checklist',
            priority: 'medium',
            addedDate: new Date().toISOString(),
            status: 'waiting'
        };
        window.intentionData.wants.push(wantItem);
        saveIntentionDataToStorage();
        renderIntentionLists();
        closeIntentionModal();
        moonAlert(`"${name}" moved to Wants with a 7-day waiting period.`, 'success');
        return;
    }
    
    const isApproved = type === 'need' && afford === 'yes';
    const item = {
        id: Date.now(),
        name: name, price: price, type: type,
        afford: afford, have: have, problem: problem,
        cfCategory: getCategoryPickerValue('needsCfCategory') || 'other',
        approved: isApproved, synced: false, date: new Date().toISOString()
    };
    window.intentionData.needs.push(item);
    saveIntentionDataToStorage();
    renderIntentionLists();
    closeIntentionModal();
}

function submitWantsItem() {
    const name = document.getElementById('wantsItemName').value.trim().slice(0, 80);
    let price = parseFloat(document.getElementById('wantsItemPrice').value);
    const waitingPeriod = parseInt(getSimplePickerValue('wantsWaitingPeriod') || '7');
    const reason = document.getElementById('wantsReason').value.trim().slice(0, 500);
    const priority = getSimplePickerValue('wantsPriority') || 'medium';
    if (!name || !price || price <= 0) { moonAlert('Please fill in item name and a valid price.', 'warning'); return; }
    if (price > 999999999) price = 999999999;
    const item = {
        id: Date.now(), name, price, waitingPeriod, reason, priority,
        cfCategory: getCategoryPickerValue('wantsCfCategory') || 'other',
        addedDate: new Date().toISOString(), status: 'waiting', synced: false
    };
    window.intentionData.wants.push(item);
    saveIntentionDataToStorage(); renderIntentionLists(); closeIntentionModal();
}

function submitJoysItem() {
    const name = document.getElementById('joysItemName').value.trim().slice(0, 80);
    let price = parseFloat(document.getElementById('joysItemPrice').value);
    const rating = parseInt(document.getElementById('joysRating').value);
    const worth = document.querySelector('input[name="joysWorth"]:checked')?.value;
    const trigger = getTriggerValue();
    const notes = document.getElementById('joysNotes').value.trim().slice(0, 500);
    if (!name || !price || price <= 0) { moonAlert('Please fill in item name and a valid price.', 'warning'); return; }
    if (price > 999999999) price = 999999999;
    if (!worth) { moonAlert('Please indicate if it was worth it.', 'warning'); return; }
    const item = {
        id: Date.now(), name, price, rating, worth, trigger, notes,
        date: new Date().toISOString()
    };
    window.intentionData.joys.push(item);
    saveIntentionDataToStorage(); renderIntentionLists(); closeIntentionModal();
}

// Set joys rating
function setJoysRating(rating) {
    currentJoysRating = rating;
    document.getElementById('joysRating').value = rating;
    updateStarDisplay();
}

// Update star display
function updateStarDisplay() {
    document.querySelectorAll('.star-rating').forEach((star, index) => {
        if (index < currentJoysRating) {
            star.style.opacity = '1';
            star.style.fontSize = '2em';
        } else {
            star.style.opacity = '0.3';
            star.style.fontSize = '1.5em';
        }
    });
}

// Render all intention lists
function renderIntentionLists() {
    renderNeedsList();
    renderWantsList();
    renderJoysList();
}

/* ── Spend with Intention: tampilan kartu ──
   Dulu setiap kartu punya tinggi minimum 200px sehingga keadaan kosong menyisakan ruang besar yang
   mubazir, harga memakai pemisah koma (Rp 1,250,000) padahal bagian lain app memakai titik,
   bintang rating terisi & kosong sama persis, dan catatan/pemicu di Joys ditampilkan tanpa di-escape
   (kunci mentah seperti "need" / teks bebas user langsung masuk ke HTML). */
function _intIcon(id, extra) {
    return '<svg class="icon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="#' + id + '"></use></svg>';
}
function _intPrice(n) { return 'Rp ' + (parseFloat(n) || 0).toLocaleString('id-ID'); }
function _intEmpty(text) { return '<div class="intention-empty">' + text + '</div>'; }
function _intSetCount(id, n) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = n;
    el.classList.toggle('is-zero', n === 0);
}

// Render NEEDS list
function renderNeedsList() {
    const container = document.getElementById('needsList');
    const items = window.intentionData.needs;
    _intSetCount('needsCount', items.length);

    if (items.length === 0) {
        container.innerHTML = _intEmpty('Belum ada kebutuhan yang dicek.');
        return;
    }

    container.innerHTML = items.map(item => {
        const isWant     = item.type === 'want';
        const isApproved = item.approved;
        const isSynced   = item.synced;

        let badgeHtml = '';
        if (isSynced) {
            badgeHtml = `<div class="intention-item-status synced">${_intIcon('i-check-circle')} Synced to CF</div>`;
        } else if (isApproved) {
            badgeHtml = `<div class="intention-item-status approved-tap" role="button" tabindex="0" onclick="syncNeedToCashFlow(${item.id})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}" title="Tap untuk catat ke Cash Flow">${_intIcon('i-check-circle')} Approved — tap to sync</div>`;
        } else {
            badgeHtml = `<div class="intention-item-status waiting">${_intIcon('i-pause')} Review Needed</div>`;
        }

        return `
            <div class="intention-item${isSynced ? ' is-synced' : ''}">
                <div class="intention-item-header">
                    <div class="intention-item-name">${escapeHTML(item.name)}</div>
                    <div class="intention-item-price">${_intPrice(item.price)}</div>
                </div>
                <div class="intention-item-meta">
                    <span class="intention-chip">${item.type === 'need' ? _intIcon('i-check-circle') + ' Essential' : _intIcon('i-target') + ' Want'}</span>
                    <span class="intention-chip">${item.afford === 'yes' ? _intIcon('i-wallet') + ' Affordable' : _intIcon('i-triangle-alert') + ' Costly'}</span>
                </div>
                ${badgeHtml}
                <div class="intention-item-actions">
                    ${isWant && !isSynced ? `<button class="intention-item-btn primary" onclick="moveNeedToWishlist(${item.id})">Move to Wishlist</button>` : ''}
                    <button class="intention-item-btn danger" onclick="deleteIntentionItem('needs', ${item.id})">${_intIcon('i-trash-2')} Delete</button>
                </div>
            </div>`;
    }).join('');
}

// Render WANTS list
function renderWantsList() {
    const container = document.getElementById('wantsList');
    const items = window.intentionData.wants;
    _intSetCount('wantsCount', items.length);

    if (items.length === 0) {
        container.innerHTML = _intEmpty('Wishlist masih kosong.');
        updateWantsBadge();
        return;
    }

    const now = new Date();

    container.innerHTML = items.map(item => {
        const addedDate = new Date(item.addedDate);
        const readyDate = new Date(addedDate);
        readyDate.setDate(readyDate.getDate() + item.waitingPeriod);

        const daysLeft = Math.ceil((readyDate - now) / (1000 * 60 * 60 * 24));
        const isReady = daysLeft <= 0;
        // Seberapa jauh masa tunggu sudah berjalan (bilah tipis di bawah status)
        const total = Math.max(1, parseInt(item.waitingPeriod) || 1);
        const pct = isReady ? 100 : Math.max(4, Math.min(100, Math.round((total - daysLeft) / total * 100)));
        const priority = item.priority === 'high' ? _intIcon('i-flame') + ' High'
                       : item.priority === 'medium' ? _intIcon('i-pin') + ' Medium'
                       : _intIcon('i-bed') + ' Low';

        return `
            <div class="intention-item">
                <div class="intention-item-header">
                    <div class="intention-item-name">${escapeHTML(item.name)}</div>
                    <div class="intention-item-price">${_intPrice(item.price)}</div>
                </div>
                <div class="intention-item-meta">
                    <span class="intention-chip">${priority} Priority</span>
                </div>
                <div class="intention-item-status ${isReady ? 'ready' : 'waiting'}">
                    ${isReady ? _intIcon('i-check-circle') + ' Ready to decide!' : _intIcon('i-hourglass') + ` ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}
                </div>
                <div class="intention-wait" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
                ${isReady ? `
                    <div class="intention-item-actions">
                        <button class="intention-item-btn primary" onclick="buyWantItem(${item.id})">Buy Now</button>
                        <button class="intention-item-btn" onclick="extendWaitItem(${item.id})">Wait More</button>
                        <button class="intention-item-btn danger" onclick="deleteIntentionItem('wants', ${item.id})">${_intIcon('i-trash-2')} Remove</button>
                    </div>
                ` : `
                    <div class="intention-item-actions">
                        <button class="intention-item-btn danger" onclick="deleteIntentionItem('wants', ${item.id})">${_intIcon('i-trash-2')} Remove</button>
                    </div>
                `}
            </div>`;
    }).join('');

    // ③ Keep sidebar badge in sync
    updateWantsBadge();
}

// Render JOYS list
function renderJoysList() {
    const container = document.getElementById('joysList');
    const items = window.intentionData.joys;
    _intSetCount('joysCount', items.length);

    if (items.length === 0) {
        container.innerHTML = _intEmpty('Belum ada catatan pembelian.');
        return;
    }

    container.innerHTML = items.map(item => {
        const rating = Math.max(0, Math.min(5, parseInt(item.rating) || 0));
        const stars = _intIcon('i-star', 'intention-star on').repeat(rating) + _intIcon('i-star', 'intention-star off').repeat(5 - rating);
        const worthIcon = item.worth === 'yes' ? _intIcon('i-check-circle') : item.worth === 'no' ? _intIcon('i-circle-x') : _intIcon('i-brain');
        const worthText = item.worth === 'yes' ? 'Worth it' : item.worth === 'no' ? 'Regret' : 'Unsure';
        const worthCls  = item.worth === 'yes' ? 'good' : item.worth === 'no' ? 'bad' : '';
        // Pemicu: tampilkan ikon + label ramah, bukan kunci mentah ("need", "fomo", …)
        const opt = (typeof TRIGGER_OPTIONS !== 'undefined') ? TRIGGER_OPTIONS.find(o => o.value === item.trigger) : null;
        const triggerHtml = opt ? opt.emoji + ' ' + escapeHTML(opt.label) : escapeHTML(item.trigger || 'Other');

        return `
            <div class="intention-item">
                <div class="intention-item-header">
                    <div class="intention-item-name">${escapeHTML(item.name)}</div>
                    <div class="intention-item-price">${_intPrice(item.price)}</div>
                </div>
                <div class="intention-rating" role="img" aria-label="Rating ${rating} dari 5">${stars}</div>
                <div class="intention-item-meta">
                    <span class="intention-chip worth ${worthCls}">${worthIcon} ${worthText}</span>
                    <span class="intention-chip">${triggerHtml}</span>
                </div>
                ${item.notes ? `<div class="intention-note">“${escapeHTML(item.notes)}”</div>` : ''}
                <div class="intention-item-actions">
                    <button class="intention-item-btn danger" onclick="deleteIntentionItem('joys', ${item.id})">${_intIcon('i-trash-2')} Delete</button>
                </div>
            </div>`;
    }).join('');
}

function deleteIntentionItem(type, itemId) {
    moonConfirm('This item will be permanently removed.', function() {
        const index = window.intentionData[type].findIndex(item => item.id === itemId);
        if (index !== -1) {
            window.intentionData[type].splice(index, 1);
            saveIntentionDataToStorage();
            renderIntentionLists();
        }
    }, { danger: true, title: 'Hapus item ini?', okLabel: 'Hapus' });
}

function moveNeedToWishlist(itemId) {
    const item = window.intentionData.needs.find(i => i.id === itemId);
    if (!item) return;
    if (item.type !== 'want') {
        moonAlert('Only "Want" items can be moved to the wishlist.', 'warning');
        return;
    }
    moonConfirm(`Move "${item.name}" to Wants with a 7-day waiting period?`, function() {
        const wishlistItem = {
            id: Date.now(),
            name: item.name,
            price: item.price,
            waitingPeriod: 7,
            reason: item.problem || 'Moved from Needs checklist',
            priority: 'medium',
            addedDate: new Date().toISOString(),
            status: 'waiting'
        };
        window.intentionData.wants.push(wishlistItem);
        const index = window.intentionData.needs.findIndex(i => i.id === itemId);
        window.intentionData.needs.splice(index, 1);
        saveIntentionDataToStorage();
        renderIntentionLists();
        moonAlert('Item moved to Wants. Now waiting 7 days before deciding.', 'success');
    }, { title: 'Move to Wants?', okLabel: 'Move' });
}

function buyWantItem(itemId) {
    const item = window.intentionData.wants.find(i => i.id === itemId);
    if (!item) return;
    moonConfirm(`Buy "${item.name}" for Rp ${item.price.toLocaleString('en-US')}?`, function() {
        // ── Sync to Cash Flow ──
        syncIntentionToCashFlow(item.name, item.price, item.cfCategory || 'other', 'Want');

        const joyItem = {
            id: Date.now(),
            name: item.name,
            price: item.price,
            rating: 0,
            worth: 'yes',
            trigger: 'planned',
            notes: `Bought after ${item.waitingPeriod} days waiting period`,
            date: new Date().toISOString()
        };
        window.intentionData.joys.push(joyItem);
        const index = window.intentionData.wants.findIndex(i => i.id === itemId);
        window.intentionData.wants.splice(index, 1);
        saveIntentionDataToStorage();
        renderIntentionLists();
        moonAlert(`"${item.name}" tercatat di Cash Flow sebagai pengeluaran ${item.cfCategory || 'other'} · Want. ✅`, 'success');
    }, { title: 'Confirm purchase?', okLabel: 'Buy' });
}

// ── Sync a NEEDS item to Cash Flow (tap Approved badge) ──────────
function syncNeedToCashFlow(itemId) {
    const item = window.intentionData.needs.find(i => i.id === itemId);
    if (!item || item.synced) return;

    syncIntentionToCashFlow(item.name, item.price, item.cfCategory || 'other', 'Need');
    item.synced = true;
    saveIntentionDataToStorage();
    renderNeedsList();
    moonAlert(`"${item.name}" tercatat di Cash Flow sebagai pengeluaran ${item.cfCategory || 'other'} · Need. ✅`, 'success');
}

// ── Core helper: write one expense entry to today's CF day ───────
function syncIntentionToCashFlow(name, price, cfCategory, intentionType) {
    var today    = new Date();
    var pad      = n => String(n).padStart(2,'0');
    var todayStr = today.getFullYear() + '-' + pad(today.getMonth()+1) + '-' + pad(today.getDate());
    var weekKey  = getWeekKey(todayStr);
    var DAYS     = ['sun','mon','tue','wed','thu','fri','sat'];
    var dayKey   = DAYS[today.getDay()];

    // Ensure week slot exists
    if (!weeklyCashFlow[weekKey]) weeklyCashFlow[weekKey] = {};
    if (!weeklyCashFlow[weekKey][dayKey]) {
        weeklyCashFlow[weekKey][dayKey] = { incomeEntries: [], expenseEntries: [], mood: '' };
    }

    // Cari emoji kategori yang sudah dikenal sistem, fallback ke ikon netral
    var catInfo  = (typeof getCategoryName === 'function') ? null : null;
    var catEmoji = '<svg class="icon" aria-hidden="true"><use href="#i-tag"></use></svg>';
    var catName  = cfCategory ? (cfCategory.charAt(0).toUpperCase() + cfCategory.slice(1)) : 'Other';

    // Label asal — bagian "From Spend With Intention" akan di-render sebagai link di history
    var needWantLabel = intentionType === 'Want' ? 'Want' : 'Need';
    var fullCategoryName = name + ' — ' + catName + ' (' + needWantLabel + ')';

    // ── Guard idempotency: cegah entry duplikat kalau fungsi ini
    //    terpanggil dua kali untuk item yang sama (mis. double-tap
    //    tombol Buy sebelum state 'synced' sempat ter-update).
    //    Bandingkan kombinasi nama+harga+sumber di hari yang sama —
    //    kalau sudah ada dalam 5 detik terakhir, anggap duplikat.
    var alreadyExists = (weeklyCashFlow[weekKey][dayKey].expenseEntries || []).some(function(e) {
        return e.source === 'intention' &&
               e.categoryName === fullCategoryName &&
               e.amount === price &&
               (Date.now() - (e.id || 0)) < 5000;
    });
    if (alreadyExists) return;

    var entry = {
        id:           Date.now(),
        amount:       price,
        type:         'category',
        category:     cfCategory + ' - ' + intentionType,  // e.g. "shopping - Want"
        categoryEmoji: catEmoji,
        categoryName: fullCategoryName,
        timestamp:    new Date().toISOString(),
        source:       'intention',
        sourceTag:    'From Spend With Intention'
    };

    weeklyCashFlow[weekKey][dayKey].expenseEntries.push(entry);

    // If we're on the current week, also refresh the live UI + in-memory cache
    if (weekKey === currentWeekKey) {
        if (!window.cashflowEntries[dayKey]) window.cashflowEntries[dayKey] = { income: [], expense: [] };
        // Guard yang sama juga diterapkan ke cache in-memory, supaya kedua
        // struktur data selalu konsisten satu sama lain.
        var existsInCache = window.cashflowEntries[dayKey].expense.some(function(e) {
            return e.source === 'intention' &&
                   e.categoryName === fullCategoryName &&
                   e.amount === price &&
                   (Date.now() - (e.id || 0)) < 5000;
        });
        if (!existsInCache) {
            window.cashflowEntries[dayKey].expense.push(entry);
        }
        updateDayDisplay(dayKey);
        calculateTotal();
    }

    // Persist
    localStorage.setItem('weeklyCashFlow', JSON.stringify(weeklyCashFlow));
}

function extendWaitItem(itemId) {
    const item = window.intentionData.wants.find(i => i.id === itemId);
    if (!item) return;
    moonPrompt('How many more days would you like to wait?', '7', function(val) {
        if (!val || isNaN(val)) return;
        item.waitingPeriod += parseInt(val);
        saveIntentionDataToStorage();
        renderWantsList();
    });
}

/* ── Cashflow reflection — dynamic list system ── */

// in-memory array for the current week's reflections
var weekReflections = [];

// moon icons that cycle across cards (gives each one gentle variety)
var moonIcons = ['<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-first-quarter"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-last-quarter"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>'];

// 28 mindful reflection prompts - rotates randomly
var reflectionPrompts = [
    "What was the most intentional purchase I made this week?",
    "Which expense felt most aligned with my true values?",
    "Is there a purchase I made out of boredom or stress?",
    "How did I feel when I said 'no' to an impulsive urge?",
    "What is one financial win, no matter how small, that I'm proud of?",
    "Did my spending this week bring me lasting joy or temporary thrill?",
    "How does my current balance reflect my inner peace?",
    "What can I release next week to create more financial space?",
    "How did I practice gratitude with the money I spent today?",
    "What did I learn about my triggers from this week's expenses?",
    "Was I mindful of my breath before I clicked 'buy'?",
    "Di area mana aku cenderung boros untuk mengkompensasi sesuatu yang lain?",
    "How has my relationship with money shifted this week?",
    "What 'invisible' value did I receive from a non-essential purchase?",
    "Am I holding onto any guilt about my spending? Can I let it go?",
    "What would 'future me' say about my spending choices today?",
    "How does it feel to track my flow instead of just counting coins?",
    "Which subscription or recurring cost no longer serves my growth?",
    "Where did I choose connection over consumption this week?",
    "How did I honor my financial boundaries today?",
    "What 'luxury' do I already have that costs nothing?",
    "If my bank statement told a story, what would the theme be?",
    "How can I be more gentle with myself regarding my financial slips?",
    "What small adjustment would make my cash flow more peaceful?",
    "Is there a fear I'm trying to soothe with my spending?",
    "How did I invest in my well-being without spending money?",
    "What does 'enough' look like for me right now?",
    "How can I carry this mindfulness into my first purchase next week?"
];

// Track current prompt to avoid immediate duplicates
var currentReflectionPrompt = '';

/**
 * Set a random reflection prompt as the label question.
 * Ensures the new prompt is different from the previous one.
 * Called on page load and after adding a reflection item.
 */
function setRandomReflectionPrompt() {
    var newPrompt;
    var attempts = 0;
    var maxAttempts = 50; // safety limit to avoid infinite loops
    
    // Keep picking until we get a different prompt (or hit max attempts)
    do {
        var randomIndex = Math.floor(Math.random() * reflectionPrompts.length);
        newPrompt = reflectionPrompts[randomIndex];
        attempts++;
    } while (newPrompt === currentReflectionPrompt && attempts < maxAttempts);
    
    // Update current prompt and label
    currentReflectionPrompt = newPrompt;
    document.getElementById('cashflowNotesLabel').textContent = newPrompt;
}



/**
 * Format a Date (or timestamp number) → "27 Jan, 19:41"
 */
function formatReflectionTimestamp(input) {
    var d = input instanceof Date ? input : new Date(input);
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var h = d.getHours();
    var m = d.getMinutes();
    return d.getDate() + ' ' + months[d.getMonth()] + ', ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

/**
 * Full render of the reflection list into #reflectionList.
 * Called on page load, week-switch, add, delete, and edit-save.
 */
function renderReflectionList() {
    var container = document.getElementById('reflectionList');
    container.innerHTML = '';

    weekReflections.forEach(function(item, index) {
        var card = document.createElement('div');
        card.className = 'reflection-item';
        card.setAttribute('data-id', item.id);

        // stagger the fade-in so cards don't all pop at once
        card.style.animationDelay = (index * 0.06) + 's';

        card.innerHTML =
            '<span class="moon-icon">' + moonIcons[index % moonIcons.length] + '</span>' +
            '<div class="item-body">' +
                '<div class="item-text" onclick="startEditItem(' + item.id + ')">' + escapeHTML(item.text) + '</div>' +
                '<div class="item-timestamp">' + formatReflectionTimestamp(item.timestamp) + '</div>' +
            '</div>' +
            '<button class="item-delete" onclick="deleteReflectionItem(' + item.id + ')" title="Hapus refleksi"><svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg></button>';

        container.appendChild(card);
    });
}

/**
 * Escape user text so it renders safely as innerHTML.
 */
/**
 * Add a new reflection card from the textarea value.
 */
function addReflectionItem(text) {
    if (!text) return;

    var item = {
        id: Date.now(),            // unique-enough ID
        text: text,
        timestamp: Date.now()
    };

    weekReflections.push(item);
    renderReflectionList();
    saveWeekData();

    // clear textarea + hide hint
    document.getElementById('cashflowNotes').value = '';
    document.getElementById('reflectionEnterHint').classList.remove('visible');
    
    // refresh with a new random prompt
    setRandomReflectionPrompt();
}

/**
 * Delete a reflection card by its id.
 */
function deleteReflectionItem(id) {
    weekReflections = weekReflections.filter(function(item) { return item.id !== id; });
    renderReflectionList();
    saveWeekData();
}

/**
 * Switch a card's text span into an inline textarea for editing.
 */
function startEditItem(id) {
    var item = weekReflections.find(function(r) { return r.id === id; });
    if (!item) return;

    var card = document.querySelector('.reflection-item[data-id="' + id + '"]');
    if (!card) return;

    var textEl = card.querySelector('.item-text');
    if (!textEl) return;                          // already in edit mode

    // create inline textarea
    var input = document.createElement('textarea');
    input.className = 'item-edit-input';
    input.value = item.text;

    // Enter → save  |  Escape → cancel  |  blur → save
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); saveEditItem(id, input.value); }
        if (e.key === 'Escape') { e.preventDefault(); renderReflectionList(); }
    });
    input.addEventListener('blur', function() { saveEditItem(id, input.value); });

    // swap
    textEl.parentNode.replaceChild(input, textEl);
    input.focus();
    // place cursor at end
    input.setSelectionRange(input.value.length, input.value.length);
}

/**
 * Persist an edited value back into the array and re-render.
 */
function saveEditItem(id, newText) {
    var trimmed = newText.trim();
    if (!trimmed) {
        // if user emptied the field completely, just delete it
        deleteReflectionItem(id);
        return;
    }
    var item = weekReflections.find(function(r) { return r.id === id; });
    if (item) item.text = trimmed;
    renderReflectionList();
    saveWeekData();
}

/* ── Attach Enter listener to the cashflow textarea ── */
document.addEventListener('DOMContentLoaded', function() {
    // Initialize cashflow input tap handlers
    initializeCashflowInputs();
    
    // Reflection Enter key handler
    document.getElementById('cashflowNotes').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addReflectionItem(this.value.trim());
        }
    });

    // Event delegation for intention radio buttons
    document.addEventListener('click', function(e) {
        // Check if clicked element is within intention-radio-option
        const radioOption = e.target.closest('.intention-radio-option');
        if (radioOption) {
            const radio = radioOption.querySelector('input[type="radio"]');
            if (radio) {
                // Remove selected from all radio options in the same group
                const groupName = radio.name;
                document.querySelectorAll(`input[name="${groupName}"]`).forEach(r => {
                    r.closest('.intention-radio-option').classList.remove('selected');
                });
                
                // Add selected to clicked option
                radio.checked = true;
                radioOption.classList.add('selected');
            }
        }
    });
});
