/* ══════════════════════════════════════════════
   😊 MOOD PICKER — pengganti native <select> mood harian
   Menyimpan pilihan tiap hari di memori (_moodSelections),
   plus daftar custom emoji yang pernah ditambah per-hari
   (_moodCustomOptions) — meniru perilaku <option> dinamis
   yang dulu di-insert langsung ke DOM select.
══════════════════════════════════════════════ */
const MOOD_OPTIONS = [
    { value: '✨', label: 'Inspired' },
    { value: '🌱', label: 'Balanced' },
    { value: '☁️', label: 'Stressed' },
    { value: '⚡', label: 'Impulsive' },
    { value: '😊', label: 'Happy' },
    { value: '💪', label: 'Confident' },
    { value: '🎯', label: 'Focused' },
    { value: '😌', label: 'Peaceful' },
    { value: '😰', label: 'Anxious' },
    { value: '🔥', label: 'Motivated' },
    { value: '🤔', label: 'Uncertain' },
    { value: '😔', label: 'Disappointed' },
    { value: '💸', label: 'Carefree' },
    { value: '🎉', label: 'Celebrating' }
];

let _moodSelections    = { sun:'', mon:'', tue:'', wed:'', thu:'', fri:'', sat:'' };
let _moodCustomOptions = { sun:[], mon:[], tue:[], wed:[], thu:[], fri:[], sat:[] }; // custom emoji yang pernah ditambah per hari

/** Ambil mood value untuk satu hari — pengganti document.getElementById(day+'-mood').value */
function getMoodValue(day) {
    return _moodSelections[day] || '';
}

/** Set mood value untuk satu hari — pengganti .value = '...' pada <select> lama */
function setMoodValue(day, value) {
    _moodSelections[day] = value || '';
    // Kalau value adalah custom emoji yang belum terdaftar, daftarkan supaya muncul di modal berikutnya
    if (value && !MOOD_OPTIONS.some(m => m.value === value) && !_moodCustomOptions[day].includes(value)) {
        _moodCustomOptions[day].push(value);
    }
    updateMoodButtonLabel(day);
}

function updateMoodButtonLabel(day) {
    const labelEl = document.getElementById(day + '-mood-label');
    if (!labelEl) return;
    const val = _moodSelections[day] || '';
    if (!val) { labelEl.textContent = ''; return; }   // kosong → CSS menampilkan teks "Mood" redup
    const known = MOOD_OPTIONS.find(m => m.value === val);
    labelEl.innerHTML = known ? val + ' ' + known.label : val;
}

/* ── Mood Picker Modal ── */
let _moodPickerDay = '';

function openMoodPicker(day) {
    _moodPickerDay = day;
    renderMoodPickerList();
    document.getElementById('moodPickerOverlay').classList.add('active');
}

function closeMoodPicker() {
    document.getElementById('moodPickerOverlay').classList.remove('active');
}

function closeMoodPickerOnOverlay(e) {
    if (e.target.id === 'moodPickerOverlay') closeMoodPicker();
}

function renderMoodPickerList() {
    const list = document.getElementById('moodPickerList');
    const currentVal = _moodSelections[_moodPickerDay] || '';
    let html = '';

    // "-" kosongkan pilihan
    html += `<div class="mood-picker-item empty-option${currentVal === '' ? ' selected' : ''}" onclick="selectMoodFromPicker('')">
                        <span class="mood-picker-label">— Belum ada mood —</span>
                     </div>`;

    // Daftar mood tetap
    MOOD_OPTIONS.forEach(m => {
        const isSelected = m.value === currentVal;
        html += `<div class="mood-picker-item${isSelected ? ' selected' : ''}" onclick="selectMoodFromPicker('${m.value}')">
                            <span class="mood-picker-emoji">${m.value}</span>
                            <span class="mood-picker-label">${m.label}</span>
                         </div>`;
    });

    // Custom emoji yang pernah ditambahkan untuk hari ini
    (_moodCustomOptions[_moodPickerDay] || []).forEach(emoji => {
        const isSelected = emoji === currentVal;
        html += `<div class="mood-picker-item${isSelected ? ' selected' : ''}" onclick="selectMoodFromPicker('${emoji}')">
                            <span class="mood-picker-emoji">${emoji}</span>
                            <span class="mood-picker-label">Custom</span>
                         </div>`;
    });

    // Tambah custom emoji baru
    html += `<div class="mood-picker-item add-new" onclick="addCustomMoodFromPicker()">
                        <span class="mood-picker-label"><svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg> Tambah emoji sendiri...</span>
                     </div>`;

    list.innerHTML = html;
}

function selectMoodFromPicker(value) {
    const day = _moodPickerDay;
    setMoodValue(day, value);
    closeMoodPicker();
    onCashFlowInput();
}

function addCustomMoodFromPicker() {
    const day = _moodPickerDay;
    closeMoodPicker();
    moonPrompt('Masukkan emoji mood-mu', 'misal: 😎 <svg class="icon" aria-hidden="true"><use href="#i-rainbow"></use></svg> <svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>', function(customEmoji) {
        if (customEmoji && customEmoji.trim() !== '') {
            setMoodValue(day, customEmoji.trim());
            onCashFlowInput();
        }
    });
}

/* ══════════════════════════════════════════════
   🎛️ SIMPLE PICKER MODAL
   Generik untuk daftar pilihan teks sederhana yang
   sebelumnya native <select> — Waiting Period,
   Priority Level, dan sejenisnya di masa depan.
══════════════════════════════════════════════ */
const WAITING_PERIOD_OPTIONS = [
    { value: '1',  label: '24 Hours (1 day)' },
    { value: '7',  label: '1 Week (7 days)' },
    { value: '30', label: '1 Month (30 days)' }
];
const PRIORITY_OPTIONS = [
    { value: 'low',    label: 'Low - Can wait' },
    { value: 'medium', label: 'Medium - Would like to have' },
    { value: 'high',   label: 'High - Really want' }
];

const QUOTE_CATEGORY_OPTIONS = [
    { value: 'all',        label: 'All' },
    { value: 'abundance',  label: 'Abundance' },
    { value: 'simplicity', label: 'Simplicity' },
    { value: 'courage',    label: 'Courage' },
    { value: 'gratitude',  label: 'Gratitude' },
    { value: 'freedom',    label: 'Freedom' }
];

// Menyimpan value terpilih per target — pengganti .value dari <select> lama
let _simplePickerSelections = { wantsWaitingPeriod: '7', wantsPriority: 'medium', quoteCategory: 'all' };

// Callback opsional per target — dipanggil HANYA bila pilihan benar-benar berubah
// (meniru event `change` pada <select>). Kategori Quote: langsung tampilkan quote baru.
const _simplePickerOnChange = {
    quoteCategory: () => refreshQuote()
};
let _simplePickerTarget = '';
let _simplePickerOptions = [];

function getSimplePickerValue(target) {
    return _simplePickerSelections[target] || '';
}

// Tampilan satu opsi: ikon opsional (markup SVG internal) + label yang di-escape
function _simplePickerOptionHTML(opt) {
    return (opt.emoji ? opt.emoji + ' ' : '') + escapeHTML(opt.label);
}

function setSimplePickerValue(target, value, options) {
    _simplePickerSelections[target] = value;
    const labelEl = document.getElementById(target + 'Label');
    if (labelEl) {
        const opt = (options || []).find(o => o.value === value);
        labelEl.innerHTML = opt ? _simplePickerOptionHTML(opt) : escapeHTML(value);
    }
}

function openSimplePicker(target, title, options) {
    _simplePickerTarget = target;
    _simplePickerOptions = options;
    document.getElementById('simplePickerTitle').textContent = title;

    const currentVal = _simplePickerSelections[target] || '';
    const list = document.getElementById('simplePickerList');
    list.innerHTML = options.map(opt => {
        const isSelected = opt.value === currentVal;
        return `
                    <div class="goal-picker-item${isSelected ? ' selected' : ''}" onclick="selectSimplePickerOption('${opt.value}')">
                        <span>${_simplePickerOptionHTML(opt)}</span>
                        <span class="goal-picker-radio"><span class="goal-picker-radio-dot"></span></span>
                    </div>`;
    }).join('');

    document.getElementById('simplePickerOverlay').classList.add('active');
}

function selectSimplePickerOption(value) {
    const target  = _simplePickerTarget;
    const changed = value !== _simplePickerSelections[target];
    setSimplePickerValue(target, value, _simplePickerOptions);
    closeSimplePicker();
    if (changed && typeof _simplePickerOnChange[target] === 'function') _simplePickerOnChange[target](value);
}

function closeSimplePicker() {
    document.getElementById('simplePickerOverlay').classList.remove('active');
}

function closeSimplePickerOnOverlay(e) {
    if (e.target.id === 'simplePickerOverlay') closeSimplePicker();
}

/* ══════════════════════════════════════════════
   🏷️ CATEGORY PICKER MODAL
   Dipakai bersama oleh form Needs & Wants untuk
   memilih Cash Flow Category (pengganti native
   <select> dengan 15 opsi + emoji).
══════════════════════════════════════════════ */
const CF_CATEGORY_OPTIONS = [
    { value: 'shopping',      emoji: '<svg class="icon" aria-hidden="true"><use href="#i-shopping-bag"></use></svg>', label: 'Shopping' },
    { value: 'food',          emoji: '<svg class="icon" aria-hidden="true"><use href="#i-utensils"></use></svg>', label: 'Food' },
    { value: 'transport',     emoji: '<svg class="icon" aria-hidden="true"><use href="#i-car"></use></svg>', label: 'Transport' },
    { value: 'housing',       emoji: '<svg class="icon" aria-hidden="true"><use href="#i-home"></use></svg>', label: 'Housing' },
    { value: 'utilities',     emoji: '<svg class="icon" aria-hidden="true"><use href="#i-lightbulb"></use></svg>', label: 'Utilities' },
    { value: 'health',        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-pill"></use></svg>', label: 'Health' },
    { value: 'education',     emoji: '<svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg>', label: 'Education' },
    { value: 'fashion',       emoji: '<svg class="icon" aria-hidden="true"><use href="#i-shirt"></use></svg>', label: 'Fashion' },
    { value: 'entertainment', emoji: '<svg class="icon" aria-hidden="true"><use href="#i-clapperboard"></use></svg>', label: 'Entertainment' },
    { value: 'travel',        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-plane"></use></svg>', label: 'Travel' },
    { value: 'pets',          emoji: '<svg class="icon" aria-hidden="true"><use href="#i-paw-print"></use></svg>', label: 'Pets' },
    { value: 'gifts',         emoji: '<svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg>', label: 'Gifts' },
    { value: 'debt',          emoji: '<svg class="icon" aria-hidden="true"><use href="#i-credit-card"></use></svg>', label: 'Debt' },
    { value: 'subscription',  emoji: '<svg class="icon" aria-hidden="true"><use href="#i-smartphone"></use></svg>', label: 'Subscription' },
    { value: 'other',         emoji: '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>', label: 'Other' }
];

// Menyimpan value terpilih per form — needsCfCategory & wantsCfCategory
let _categorySelections = { needsCfCategory: 'shopping', wantsCfCategory: 'shopping' };
let _categoryPickerTarget = '';

function getCategoryPickerValue(target) {
    return _categorySelections[target] || '';
}

function openCategoryPicker(target) {
    _categoryPickerTarget = target;
    const currentVal = _categorySelections[target] || '';
    const list = document.getElementById('categoryPickerList');
    list.innerHTML = CF_CATEGORY_OPTIONS.map(opt => {
        const isSelected = opt.value === currentVal;
        return `
                    <div class="mood-picker-item${isSelected ? ' selected' : ''}" onclick="selectCategoryPickerOption('${opt.value}')">
                        <span class="mood-picker-emoji">${opt.emoji}</span>
                        <span class="mood-picker-label">${opt.label}</span>
                    </div>`;
    }).join('');
    document.getElementById('categoryPickerOverlay').classList.add('active');
}

function selectCategoryPickerOption(value) {
    _categorySelections[_categoryPickerTarget] = value;
    const labelEl = document.getElementById(_categoryPickerTarget + 'Label');
    if (labelEl) {
        const opt = CF_CATEGORY_OPTIONS.find(o => o.value === value);
        labelEl.innerHTML = opt ? (opt.emoji + ' ' + opt.label) : value;
    }
    closeCategoryPicker();
}

function closeCategoryPicker() {
    document.getElementById('categoryPickerOverlay').classList.remove('active');
}

function closeCategoryPickerOnOverlay(e) {
    if (e.target.id === 'categoryPickerOverlay') closeCategoryPicker();
}

/* ══════════════════════════════════════════════
   💭 TRIGGER PICKER MODAL
   "Apa yang memicu pembelian ini?" di Purchase
   Journal (Joys). Sengaja dibuat berbeda dari Simple
   Picker generik — tiap opsi punya emoji, aksen warna,
   dan satu kalimat hint reflektif, karena field ini
   tentang kejujuran emosional, bukan cuma pilihan
   administratif seperti Waiting Period/Priority.
══════════════════════════════════════════════ */
const TRIGGER_OPTIONS = [
    { value: 'need',   emoji: '<svg class="icon" aria-hidden="true"><use href="#i-target"></use></svg>', label: 'Practical Need',        hint: 'Memang dibutuhkan, bukan sekadar diinginkan',  color: '#2A3F54', colorDark: '#1E2A38' },
    { value: 'stress', emoji: '<svg class="icon" aria-hidden="true"><use href="#i-battery-low"></use></svg>', label: 'Stress Relief',        hint: 'Mencari kelegaan dari tekanan',                 color: '#7d5ba6', colorDark: '#5c4280' },
    { value: 'bored',  emoji: '<svg class="icon" aria-hidden="true"><use href="#i-yawn"></use></svg>', label: 'Boredom',               hint: 'Mengisi waktu kosong',                          color: '#5c7a8a', colorDark: '#41616f' },
    { value: 'happy',  emoji: '<svg class="icon" aria-hidden="true"><use href="#i-party-popper"></use></svg>', label: 'Celebration',           hint: 'Merayakan sesuatu yang baik',                   color: '#c9964f', colorDark: '#a67a3a' },
    { value: 'social', emoji: '<svg class="icon" aria-hidden="true"><use href="#i-smartphone"></use></svg>', label: 'Social Media Influence',hint: 'Terpengaruh yang dilihat di media sosial',     color: '#c05c6e', colorDark: '#9c4757' },
    { value: 'sale',   emoji: '<svg class="icon" aria-hidden="true"><use href="#i-tag"></use></svg>', label: 'Sale/Discount',         hint: 'Tergoda karena harga sedang turun',            color: '#4d8f7c', colorDark: '#3a705f' },
    { value: 'fomo',   emoji: '<svg class="icon" aria-hidden="true"><use href="#i-users"></use></svg>', label: 'Ikut-ikutan / FOMO',    hint: 'Orang sekitar punya, jadi ikut tertarik',      color: '#b8763f', colorDark: '#935e30' },
    { value: 'other',  emoji: '<svg class="icon" aria-hidden="true"><use href="#i-sparkles"></use></svg>', label: 'Other',                 hint: 'Alasan lain yang belum tercantum di sini',     color: '#6b6b6b', colorDark: '#525252' }
];

let _triggerSelection = 'need';

let _triggerClosing = false;

// Pudar di tepi daftar hanya muncul bila memang masih ada isi di atas/bawah
function updateTriggerScrollHints() {
    const g = document.getElementById('triggerPickerList');
    if (!g) return;
    g.classList.toggle('has-top',    g.scrollTop > 4);
    g.classList.toggle('has-bottom', g.scrollTop + g.clientHeight < g.scrollHeight - 4);
}

function openTriggerPicker() {
    const list = document.getElementById('triggerPickerList');
    _triggerClosing = false;
    list.innerHTML = TRIGGER_OPTIONS.map((opt, idx) => {
        const isSelected = opt.value === _triggerSelection;
        const isLastOdd  = (idx === TRIGGER_OPTIONS.length - 1) && (TRIGGER_OPTIONS.length % 2 !== 0);
        return `
                    <button type="button" class="trigger-picker-item${isSelected ? ' selected' : ''}${isLastOdd ? ' full-width' : ''}"
                            role="radio" aria-checked="${isSelected}" data-value="${opt.value}"
                            style="--tc:${opt.color}; --tcd:${opt.colorDark}; --i:${idx};"
                            onclick="selectTriggerOption('${opt.value}')">
                        <span class="trigger-picker-badge">${opt.emoji}</span>
                        <span class="trigger-picker-check" aria-hidden="true"><svg class="icon"><use href="#i-check"></use></svg></span>
                        <span class="trigger-picker-label">${opt.label}</span>
                        <span class="trigger-picker-hint">${opt.hint}</span>
                    </button>`;
    }).join('');
    if (!list.dataset.bound) {
        list.addEventListener('scroll', updateTriggerScrollHints, { passive: true });
        list.dataset.bound = '1';
    }
    list.scrollTop = 0;
    document.getElementById('triggerPickerOverlay').classList.add('active');
    // Setelah layout final: pastikan pilihan saat ini terlihat, lalu tampilkan petunjuk scroll bila perlu
    requestAnimationFrame(() => {
        const sel = list.querySelector('.trigger-picker-item.selected');
        if (sel && list.scrollHeight > list.clientHeight) {
            list.scrollTop = Math.max(0, sel.offsetTop - (list.clientHeight - sel.offsetHeight) / 2);
        }
        updateTriggerScrollHints();
    });
}

function selectTriggerOption(value) {
    if (_triggerClosing) return;
    _triggerSelection = value;
    const labelEl = document.getElementById('joysTriggerLabel');
    const opt = TRIGGER_OPTIONS.find(o => o.value === value);
    if (labelEl && opt) labelEl.innerHTML = opt.emoji + ' ' + opt.label;
    // Tandai pilihan sekarang juga, lalu beri jeda singkat supaya centang + warna terpilih sempat terlihat
    document.querySelectorAll('#triggerPickerList .trigger-picker-item').forEach(el => {
        const on = el.dataset.value === value;
        el.classList.toggle('selected', on);
        el.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    _triggerClosing = true;
    setTimeout(() => { closeTriggerPicker(); _triggerClosing = false; }, 170);
}

function getTriggerValue() {
    return _triggerSelection || 'need';
}

function setTriggerValue(value) {
    _triggerSelection = value;
    const labelEl = document.getElementById('joysTriggerLabel');
    const opt = TRIGGER_OPTIONS.find(o => o.value === value);
    if (labelEl && opt) labelEl.innerHTML = opt.emoji + ' ' + opt.label;
}

function closeTriggerPicker() {
    document.getElementById('triggerPickerOverlay').classList.remove('active');
}

function closeTriggerPickerOnOverlay(e) {
    if (e.target.id === 'triggerPickerOverlay') closeTriggerPicker();
}
