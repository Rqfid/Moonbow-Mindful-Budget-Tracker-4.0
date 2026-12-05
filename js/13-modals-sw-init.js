/* ═══════════════════════════════════════════════
   MOONBOW MODAL SYSTEM
   moonAlert(msg, type)          — replaces alert()
   moonConfirm(msg, onOk, opts)  — replaces confirm()
   moonPrompt(msg, placeholder, onOk) — replaces prompt()
═══════════════════════════════════════════════ */
const _moonOverlay = () => document.getElementById('moonOverlay');
const _moonDialog  = () => document.getElementById('moonDialog');
let _moonCallback  = null;
let _moonPromptMode = false;

/* Teks dialog & toast tetap dipasang sebagai TEKS (aman untuk nama item buatan user), tapi potongan ikon
   bawaan Moonbow — <svg class="icon" aria-hidden="true"><use href="#i-…"></use></svg> — diubah menjadi
   ikon sungguhan. Sebelumnya markup itu tampil sebagai kode mentah di judul dialog. Hanya pola ikon yang
   persis cocok yang diubah; HTML lain apa pun tetap tampil sebagai tulisan biasa dan tidak pernah dijalankan. */
const _MOON_ICON_RE = /<svg class="icon[a-z -]*" aria-hidden="true"><use href="#i-[a-z0-9-]+"><\/use><\/svg>/g;

function _moonRichText(el, str) {
    el.textContent = '';
    str = String(str == null ? '' : str);
    let last = 0, m;
    _MOON_ICON_RE.lastIndex = 0;
    while ((m = _MOON_ICON_RE.exec(str)) !== null) {
        if (m.index > last) el.appendChild(document.createTextNode(str.slice(last, m.index)));
        const tpl = document.createElement('template');
        tpl.innerHTML = m[0];                                   // aman: cocok persis dengan pola ikon tepercaya
        el.appendChild(tpl.content.firstChild);
        last = m.index + m[0].length;
    }
    if (last < str.length) el.appendChild(document.createTextNode(str.slice(last)));
}

// Untuk atribut seperti placeholder yang tidak bisa memuat ikon: buang markup ikon, rapikan spasi
function _moonPlainText(str) {
    return String(str == null ? '' : str).replace(_MOON_ICON_RE, '').replace(/\s{2,}/g, ' ').trim();
}

function _moonOpen(icon, title, msg, actions, promptMode) {
    document.getElementById('moonDialogIcon').innerHTML  = icon;
    _moonRichText(document.getElementById('moonDialogTitle'), title);
    _moonRichText(document.getElementById('moonDialogMsg'), msg);
    const inp = document.getElementById('moonDialogInput');
    inp.style.display = promptMode ? 'block' : 'none';
    inp.value = '';
    _moonPromptMode = !!promptMode;
    const actEl = document.getElementById('moonDialogActions');
    actEl.innerHTML = '';
    actions.forEach(a => {
        const b = document.createElement('button');
        b.className = 'moon-btn ' + (a.cls || '');
        b.innerHTML = a.label;
        // Guard: disable SEMUA tombol modal begitu salah satu diklik,
        // supaya double-tap (umum terjadi di layar sentuh) tidak
        // memicu callback dua kali sebelum modal sempat tertutup —
        // ini mencegah duplikasi data di seluruh alur yang memakai
        // modal ini (termasuk sync Spend With Intention → Cash Flow).
        b.onclick = function(ev) {
            if (b.disabled) return;
            Array.from(actEl.children).forEach(btn => btn.disabled = true);
            a.fn(ev);
        };
        actEl.appendChild(b);
    });
    _moonOverlay().classList.add('active');
    if (promptMode) setTimeout(() => inp.focus(), 80);
}

function _moonClose() {
    _moonOverlay().classList.remove('active');
    _moonCallback = null;
}

function moonAlert(msg, type) {
    /* type: 'success' | 'warning' | 'error' | default */
    const icons  = { success:'<svg class="icon" aria-hidden="true"><use href="#i-check-circle"></use></svg>', warning:'<svg class="icon" aria-hidden="true"><use href="#i-triangle-alert"></use></svg>', error:'<svg class="icon" aria-hidden="true"><use href="#i-circle-x"></use></svg>' };
    const titles = { success:'Selesai!', warning:'Perhatian', error:'Ups' };
    const icon   = icons[type]  || '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>';
    const title  = titles[type] || 'Moonbow';
    const wrap = document.getElementById('moonToastWrap');
    const t = document.createElement('div');
    t.className = 'moon-toast ' + (type || '');
    _moonRichText(t, msg);
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3200);
}

function moonConfirm(msg, onOk, opts) {
    opts = opts || {};
    // opts.icon: ikon khusus untuk dialog ini (ditaruh di slot ikon, bukan di dalam judul)
    const icon  = opts.icon || (opts.danger ? '<svg class="icon" aria-hidden="true"><use href="#i-triangle-alert"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>');
    const title = opts.title  || 'Yakin?';
    const okLbl = opts.okLabel || 'Ya';
    const okCls = opts.danger  ? 'danger' : 'primary';
    _moonOpen(icon, title, msg, [
        { label: 'Batal', cls: '', fn: _moonClose },
        { label: okLbl, cls: okCls, fn: function() { _moonClose(); onOk(); } }
    ]);
}

function moonPrompt(msg, placeholder, onOk) {
    document.getElementById('moonDialogInput').placeholder = _moonPlainText(placeholder || '');
    _moonOpen('<svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg>', 'Masukkan nilai', msg, [
        { label: 'Batal', cls: '', fn: _moonClose },
        { label: 'Simpan', cls: 'gold', fn: function() {
            const val = document.getElementById('moonDialogInput').value.trim();
            _moonClose();
            onOk(val);
        }}
    ], true);
}

// Close on overlay click
document.getElementById('moonOverlay').addEventListener('click', function(e) {
    if (e.target === this) _moonClose();
});

/* ══════════════════════════════════════════════
   📦 SERVICE WORKER — app tetap terbuka saat offline
   Didaftarkan dari berkas sungguhan (sw.js di folder yang sama dengan index.html).
   Sebelumnya service worker dibuat sebagai Blob — itu ditolak semua browser (script
   service worker wajib berupa alamat http/https), jadi sebenarnya tidak pernah aktif.

   Hanya jalan lewat HTTPS atau localhost; di file:// browser menolaknya, dan itu tidak
   apa-apa: semua fitur inti tetap offline-first lewat localStorage.
   Strategi cache dan alasannya ada di sw.js.
══════════════════════════════════════════════ */
if ('serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('sw.js').catch(function(err) {
            // Tidak mengganggu app; hanya mode offline-nya yang tidak aktif
            console.warn('Moonbow: service worker tidak terdaftar —', err && err.message);
        });
    });
}

// Init
window.onload = function() {
    // Migrate old saving data if exists
    migrateOldSavingData();

    // Load Auto-Tag Rules — pasangan nama kategori custom yang pernah diketik user
    loadAutoTagRules();

    // Load No Spend data FIRST — initMoons() needs challengeDays value to build correct grid size
    loadNoSpendData();
    initMoons();
    initAnnualTable();
    
    // Initialize cash flow with today's date
    const today = new Date();
    const dateInput = document.getElementById('weekDate');
    dateInput.valueAsDate = today;
    
    // Load the week range and data (this will set currentWeekKey and sync year)
    updateWeekRange();
    
    // Load annual target for current year
    const initYear = document.getElementById('yearInput').value || currentYear;
    const initTarget = annualTarget[initYear] || 0;
    if (initTarget) document.getElementById('annualTargetInput').value = initTarget;
    
    // Render saved rewards
    renderChallengeRewards();
    renderPersonalRewards();
    
    // Init reward budget input & display
    if (rewardBudgetMonthly) {
        document.getElementById('challengeRewardBudgetInput').value = rewardBudgetMonthly;
    }
    updateBudgetDisplay();
    updatePersonalCostTracker();
    syncActiveChallengeTracker();
    updateStreakDisplay();
    refreshLinkSelectors();
    refreshAllLinkedRewards();
    
    // Render all saving goals
    renderAllSavingGoals();
    
    // Load no spend moons (grid already sized correctly from loadNoSpendData + initMoons above)
    loadNoSpendMoons();
    
    // Load moodboard data (image, milestone, quote)
    loadMoodboardData();
    // Populate big goal select (needs savingGoals to be loaded first)
    populateBigGoalSelect();
    
    // Load intention data
    loadIntentionData();
    
    // Initialize auto-bullet for intention textareas
    initIntentionAutoBullet();
    
    // Load reflection data
    loadReflectionData();
    
    // Init reflection prompts (random per pool)
    initPromptIndices();
    renderAllPrompts();

    // Build financial snapshot for reflection page
    buildFinancialSnapshot();

    // Render journal history
    renderReflectionJournal();

    // Render carry forward, achievement pull, goal progress
    renderCarryForwardCheck();
    buildAchievementPull();
    buildGoalProgressSnapshot();

    // Set initial random reflection prompt (cashflow notes)
    setRandomReflectionPrompt();
    
    // Year input change handler
    document.getElementById('yearInput').addEventListener('change', function() {
        loadAnnualData(this.value);
    });

    // ── Tier 1 Automation ──
    checkWeekRollover();   // ① Detect new week & prompt rollover
    checkMonthRollover();  // ② Detect new month & prompt Annual sync
    checkYearRollover();   // ②b Detect new year & offer Growth Note
    updateWantsBadge();    // ③ Flag ready Wants in sidebar

    // ── Tier 2 Automation ──
    checkMoonbowMoment();        // ④ Detect & archive Moonbow Moment weeks
    checkWeeklyReflectionSeed(); // ⑤ Sun/Mon seed modal for Reflection

    // ── Onboarding ──
    renderOnboardChecklist();  // Render current progress on load
    checkFirstTimeWelcome();   // ⑥ Auto-welcome for first-time users
};
