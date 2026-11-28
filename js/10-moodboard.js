/* ══════════════════════════════════════════
   🎨 FINANCIAL MOODBOARD — ENHANCED
══════════════════════════════════════════ */

// Separate localStorage keys to avoid bloating moodboardData
let mbGallery      = JSON.parse(localStorage.getItem('mbGallery'))      || [];   // array of base64
let mbPriorityIndex = JSON.parse(localStorage.getItem('mbPriorityIndex') || 'null'); // index into mbGallery marked as priority, or null
let mbMilestones   = JSON.parse(localStorage.getItem('mbMilestones'))   || [];   // [{id,text,done}]
let mbAffirmations = JSON.parse(localStorage.getItem('mbAffirmations')) || [
    'Saya layak memiliki kehidupan finansial yang damai.',
    'Setiap pilihan keuanganku adalah langkah menuju kebebasan.',
    'Uang adalah alat, bukan ukuran nilaimu.'
];
let mbValues       = JSON.parse(localStorage.getItem('mbValues'))       || [];   // array of string
let mbGratitude    = JSON.parse(localStorage.getItem('mbGratitude'))    || [];   // [{id,text,date}]
let mbBigGoalId    = localStorage.getItem('mbBigGoalId')                || '';

let _currentAffirmIdx = 0;
const MAX_GALLERY = 9;
const MAX_VALUES  = 3;

/* ── Values Compass ── */
const VALUES_LIST = [
    { key: 'freedom',    label: '<svg class="icon" aria-hidden="true"><use href="#i-bird"></use></svg> Freedom'    },
    { key: 'security',   label: '<svg class="icon" aria-hidden="true"><use href="#i-shield"></use></svg> Security'   },
    { key: 'family',     label: '<svg class="icon" aria-hidden="true"><use href="#i-users"></use></svg> Family'     },
    { key: 'adventure',  label: '<svg class="icon" aria-hidden="true"><use href="#i-sunrise"></use></svg> Adventure'  },
    { key: 'growth',     label: '<svg class="icon" aria-hidden="true"><use href="#i-sprout"></use></svg> Growth'     },
    { key: 'simplicity', label: '<svg class="icon" aria-hidden="true"><use href="#i-leaf"></use></svg> Simplicity' },
    { key: 'creativity', label: '<svg class="icon" aria-hidden="true"><use href="#i-palette"></use></svg> Creativity' },
    { key: 'impact',     label: '<svg class="icon" aria-hidden="true"><use href="#i-lightbulb"></use></svg> Impact'     }
];

function initValuesGrid() {
    const grid = document.getElementById('valuesGrid');
    grid.innerHTML = VALUES_LIST.map(v => `
                <button class="value-chip-pick ${mbValues.includes(v.key) ? 'selected' : ''}"
                        onclick="toggleValue('${v.key}', this)">
                    ${v.label}
                </button>`).join('');
    renderValuesDisplay();
}

function toggleValue(key, el) {
    if (mbValues.includes(key)) {
        mbValues = mbValues.filter(v => v !== key);
        el.classList.remove('selected');
    } else {
        if (mbValues.length >= MAX_VALUES) {
            moonAlert(`You can select up to ${MAX_VALUES} values.`, 'warning'); return;
        }
        mbValues.push(key);
        el.classList.add('selected');
    }
    localStorage.setItem('mbValues', JSON.stringify(mbValues));
    renderValuesDisplay();
    saveMoodboardData();
}

function renderValuesDisplay() {
    const disp = document.getElementById('valuesDisplay');
    if (mbValues.length === 0) { disp.innerHTML = ''; return; }
    disp.innerHTML = mbValues.map(k => {
        const v = VALUES_LIST.find(x => x.key === k);
        return v ? `<span class="value-display-pill">${v.label}</span>` : '';
    }).join('');
}

/* ── Multi-Image Gallery ── */
function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    const addBtn = document.getElementById('galleryAddBtn');

    // Priority index bisa jadi tidak valid lagi kalau gambarnya sudah dihapus
    if (mbPriorityIndex !== null && (mbPriorityIndex < 0 || mbPriorityIndex >= mbGallery.length)) {
        mbPriorityIndex = null;
        localStorage.setItem('mbPriorityIndex', JSON.stringify(mbPriorityIndex));
    }

    // Urutan tampil: gambar prioritas duluan (biar dapat slot besar di kiri-atas), sisanya menyusul apa adanya.
    // Index asli (origIdx) tetap dipakai untuk delete/tap-hold, supaya tidak ketuker walau urutan tampil berubah.
    let order = mbGallery.map((_, i) => i);
    if (mbPriorityIndex !== null) {
        order = [mbPriorityIndex, ...order.filter(i => i !== mbPriorityIndex)];
    }

    // Build 9 cells: filled (prioritas dulu) + empty
    let html = '';
    for (let slot = 0; slot < MAX_GALLERY; slot++) {
        if (slot < order.length) {
            const origIdx = order[slot];
            const isPriority = origIdx === mbPriorityIndex;
            html += `<div class="gallery-cell${isPriority ? ' priority' : ''}" style="border:none; cursor:pointer;"
                            ontouchstart="galleryPressStart(${origIdx})" ontouchend="galleryPressEnd()" ontouchmove="galleryPressEnd()"
                            onmousedown="galleryPressStart(${origIdx})" onmouseup="galleryPressEnd()" onmouseleave="galleryPressEnd()">
                        <img src="${mbGallery[origIdx]}" alt="gallery ${origIdx+1}" oncontextmenu="return false" onselectstart="return false" draggable="false">
                        ${isPriority ? '<span class="cell-priority-badge"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg></span>' : ''}
                        ${typeof vgTileExtras === 'function' ? vgTileExtras(origIdx, isPriority) : ''}
                        <button class="cell-del" ontouchstart="event.stopPropagation()" onmousedown="event.stopPropagation()" onclick="event.stopPropagation(); deleteGalleryImage(${origIdx})"><svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg></button>
                    </div>`;
        } else if (slot === mbGallery.length) {
            // Upload slot
            html += `<div class="gallery-cell" onclick="document.getElementById('galleryUpload').click()">
                        <span class="cell-plus">+</span>
                    </div>`;
        } else {
            html += `<div class="gallery-cell" style="opacity:0.25; cursor:default;">
                        <span class="cell-plus" style="font-size:1em;"><svg class="icon" aria-hidden="true"><use href="#i-camera"></use></svg></span>
                    </div>`;
        }
    }
    grid.innerHTML = html;
    addBtn.style.display = mbGallery.length >= MAX_GALLERY ? 'none' : 'none'; // handled in grid
}

/* ── Gallery priority (tap & hold) ── */
let _galleryPressTimer = null;

function galleryPressStart(idx) {
    clearTimeout(_galleryPressTimer);
    _galleryPressTimer = setTimeout(() => toggleGalleryPriority(idx), 500);
}

function galleryPressEnd() {
    clearTimeout(_galleryPressTimer);
}

function toggleGalleryPriority(idx) {
    mbPriorityIndex = (mbPriorityIndex === idx) ? null : idx;
    localStorage.setItem('mbPriorityIndex', JSON.stringify(mbPriorityIndex));
    renderGallery();
    // Visual Goals → Saving Tracker: gambar yang baru jadi prioritas hanya DITAWARKAN, tidak dikirim otomatis
    if (mbPriorityIndex === idx && typeof vgOfferSendToSaving === 'function') vgOfferSendToSaving(idx);
}

function addGalleryImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (mbGallery.length >= MAX_GALLERY) {
        moonAlert('Gallery is full — maximum 9 images.', 'warning'); return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
        moonAlert('Image too large. Please use an image under 1.5 MB.', 'warning'); return;
    }
    const reader = new FileReader();
    reader.onload = e => {
        mbGallery.push(e.target.result);
        if (typeof vgOnImageAdded === 'function') vgOnImageAdded(file.name);   // meta Visual Goals tetap sejajar dengan mbGallery
        localStorage.setItem('mbGallery', JSON.stringify(mbGallery));
        renderGallery();
        saveMoodboardData();
    };
    reader.readAsDataURL(file);
    event.target.value = '';
}

function deleteGalleryImage(idx) {
    moonConfirm('Remove this image from your vision board?', function() {
        mbGallery.splice(idx, 1);
        if (typeof vgOnImageDeleted === 'function') vgOnImageDeleted(idx);
        localStorage.setItem('mbGallery', JSON.stringify(mbGallery));
        if (mbPriorityIndex !== null) {
            if (idx === mbPriorityIndex) mbPriorityIndex = null;
            else if (idx < mbPriorityIndex) mbPriorityIndex--;
            localStorage.setItem('mbPriorityIndex', JSON.stringify(mbPriorityIndex));
        }
        renderGallery();
        saveMoodboardData();
    }, { danger: true, title: 'Remove image?', okLabel: 'Remove' });
}

/* ── Milestone Checklist ── */
function renderMilestones() {
    const list  = document.getElementById('milestoneList');
    const prog  = document.getElementById('milestoneProgress');
    if (mbMilestones.length === 0) {
        list.innerHTML = '<div style="font-size:0.8em; color:var(--text-tertiary); font-style:italic; padding:4px 0;">No milestones yet — add one below!</div>';
        prog.textContent = '';
        return;
    }
    const done  = mbMilestones.filter(m => m.done).length;
    prog.textContent = `${done}/${mbMilestones.length} reached`;
    list.innerHTML = mbMilestones.map(m => `
                <div class="milestone-item ${m.done ? 'done' : ''}">
                    <div class="milestone-checkbox ${m.done ? 'checked' : ''}"
                         onclick="toggleMilestone(${m.id})">
                         ${m.done ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>' : ''}
                    </div>
                    <span class="milestone-text">${escapeHTML(m.text)}</span>
                    <button class="milestone-del-btn" onclick="deleteMilestone(${m.id})"><svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg></button>
                </div>`).join('');
}

function addMilestone() {
    const input = document.getElementById('milestoneInput');
    const text  = input.value.trim();
    if (!text) return;
    mbMilestones.push({ id: Date.now(), text, done: false });
    localStorage.setItem('mbMilestones', JSON.stringify(mbMilestones));
    input.value = '';
    renderMilestones();
    saveMoodboardData();
}

function toggleMilestone(id) {
    const m = mbMilestones.find(x => x.id === id);
    if (!m) return;
    m.done = !m.done;
    localStorage.setItem('mbMilestones', JSON.stringify(mbMilestones));
    renderMilestones();
}

function deleteMilestone(id) {
    mbMilestones = mbMilestones.filter(m => m.id !== id);
    localStorage.setItem('mbMilestones', JSON.stringify(mbMilestones));
    renderMilestones();
}

/* ── Personal Affirmations ── */
function renderAffirmationDisplay() {
    const disp = document.getElementById('affirmationDisplay');
    const dots = document.getElementById('affirmationDots');
    if (mbAffirmations.length === 0) {
        disp.textContent = 'Add your first affirmation...';
        dots.innerHTML = '';
        return;
    }
    if (_currentAffirmIdx >= mbAffirmations.length) _currentAffirmIdx = 0;
    disp.style.opacity = '0';
    setTimeout(() => {
        disp.textContent = mbAffirmations[_currentAffirmIdx];
        disp.style.opacity = '1';
    }, 180);
    dots.innerHTML = mbAffirmations.map((_, i) =>
        `<div class="affirmation-dot ${i === _currentAffirmIdx ? 'active' : ''}"
                      onclick="jumpAffirmation(${i})"></div>`
    ).join('');
}

function jumpAffirmation(idx) {
    _currentAffirmIdx = idx;
    renderAffirmationDisplay();
}

function openAffirmationSheet() {
    renderAffirmationEditList();
    document.getElementById('affirmationSheet').classList.add('open');
    document.getElementById('affirmationOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeAffirmationSheet() {
    document.getElementById('affirmationSheet').classList.remove('open');
    document.getElementById('affirmationOverlay').classList.remove('open');
    document.body.style.overflow = '';
    renderAffirmationDisplay();
}

function renderAffirmationEditList() {
    document.getElementById('affirmationEditList').innerHTML =
        mbAffirmations.map((a, i) => `
                    <div class="milestone-item">
                        <span class="milestone-text">${escapeHTML(a)}</span>
                        <button class="milestone-del-btn" onclick="deleteAffirmation(${i})"><svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg></button>
                    </div>`).join('') || '<div style="font-size:0.8em; color:var(--text-tertiary); padding:6px 0;">No affirmations yet.</div>';
}

function addAffirmation() {
    const input = document.getElementById('affirmationInput');
    const text  = input.value.trim();
    if (!text) return;
    mbAffirmations.push(text);
    localStorage.setItem('mbAffirmations', JSON.stringify(mbAffirmations));
    input.value = '';
    renderAffirmationEditList();
}

function deleteAffirmation(idx) {
    mbAffirmations.splice(idx, 1);
    if (_currentAffirmIdx >= mbAffirmations.length) _currentAffirmIdx = 0;
    localStorage.setItem('mbAffirmations', JSON.stringify(mbAffirmations));
    renderAffirmationEditList();
}

// Auto-rotate affirmations every 8 seconds when page is visible
setInterval(() => {
    if (document.getElementById('moodboard').classList.contains('active') &&
        mbAffirmations.length > 1) {
        _currentAffirmIdx = (_currentAffirmIdx + 1) % mbAffirmations.length;
        renderAffirmationDisplay();
    }
}, 8000);

/* ── Gratitude Jar ── */
function addGratitude() {
    const input = document.getElementById('gratitudeInput');
    const text  = input.value.trim();
    if (!text) return;
    mbGratitude.unshift({
        id:   Date.now(),
        text,
        date: new Date().toLocaleDateString('en-US', {day:'numeric', month:'long', year:'numeric'})
    });
    localStorage.setItem('mbGratitude', JSON.stringify(mbGratitude));
    input.value = '';
    renderGratitudeList();
}

function renderGratitudeList() {
    const list = document.getElementById('gratitudeList');
    if (mbGratitude.length === 0) {
        list.innerHTML = '<div style="font-size:0.8em; color:var(--text-tertiary); font-style:italic; padding:4px 0;">No gratitude notes yet.</div>';
        return;
    }
    // Show latest 5
    list.innerHTML = mbGratitude.slice(0, 5).map(g => `
                <div class="gratitude-item">
                    <div>${escapeHTML(g.text)}</div>
                    <div class="gratitude-item-date"><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg> ${g.date}</div>
                </div>`).join('');
    if (mbGratitude.length > 5) {
        list.innerHTML += `<div style="font-size:0.75em; color:var(--text-tertiary); text-align:center; padding:5px;">+${mbGratitude.length - 5} catatan lainnya</div>`;
    }
}

/* ── One Big Goal ── */
function populateBigGoalSelect() {
    // Validasi: kalau goal yang tersimpan sudah dihapus, reset pilihan
    if (mbBigGoalId && !savingGoals.find(g => String(g.id) === mbBigGoalId)) {
        mbBigGoalId = '';
        localStorage.setItem('mbBigGoalId', '');
    }
    updateBigGoalSelectLabel();
    updateBigGoalDisplay();
}

function updateBigGoalSelectLabel() {
    const labelEl = document.getElementById('bigGoalSelectLabel');
    if (!labelEl) return;
    const goal = savingGoals.find(g => String(g.id) === mbBigGoalId);
    labelEl.textContent = goal
        ? (goal.purpose || `Tujuan Menabung #${savingGoals.indexOf(goal)+1}`)
        : '— Pilih saving goal —';
}

function updateBigGoalDisplay() {
    const id     = mbBigGoalId;
    const content = document.getElementById('bigGoalContent');
    if (!id) { content.style.display = 'none'; return; }
    const goal   = savingGoals.find(g => String(g.id) === id);
    if (!goal) { content.style.display = 'none'; return; }
    const saved  = Object.values(goal.amounts || {}).reduce((s, a) => s + a, 0);
    const target = parseFloat(goal.target) || 0;
    const pct    = target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;
    document.getElementById('bigGoalName').textContent  = goal.purpose || 'Tujuan Menabung';
    document.getElementById('bigGoalFill').style.width  = pct + '%';
    document.getElementById('bigGoalSaved').textContent = 'Rp ' + formatRupiah(saved);
    document.getElementById('bigGoalPct').textContent   = target > 0 ? pct + '% of Rp ' + formatRupiah(target) : 'No target set';
    content.style.display = 'block';
}

/* ── Goal Picker Modal ── */
function openGoalPicker() {
    renderGoalPickerList();
    document.getElementById('goalPickerOverlay').classList.add('active');
}

function closeGoalPicker() {
    document.getElementById('goalPickerOverlay').classList.remove('active');
}

function closeGoalPickerOnOverlay(e) {
    if (e.target.id === 'goalPickerOverlay') closeGoalPicker();
}

function renderGoalPickerList() {
    const list = document.getElementById('goalPickerList');
    const items = [{ id: '', label: '— Pilih saving goal —' }].concat(
        savingGoals.map((g, i) => ({
            id: String(g.id),
            label: g.purpose || `Tujuan Menabung #${i+1}`
        }))
    );

    list.innerHTML = items.map(item => {
        const isSelected = item.id === mbBigGoalId;
        return `
                    <div class="goal-picker-item${isSelected ? ' selected' : ''}" onclick="selectGoalFromPicker('${item.id}')">
                        <span>${escapeHTML(item.label)}</span>
                        <span class="goal-picker-radio"><span class="goal-picker-radio-dot"></span></span>
                    </div>`;
    }).join('');
}

function selectGoalFromPicker(id) {
    mbBigGoalId = id;
    localStorage.setItem('mbBigGoalId', id);
    updateBigGoalSelectLabel();
    updateBigGoalDisplay();
    closeGoalPicker();
}

/* ── Tap progress bar di Moodboard → micro-modal mindful ── */
function onBigGoalTap() {
    const goal = savingGoals.find(g => String(g.id) === String(mbBigGoalId));
    if (!goal) return;

    const saved  = Object.values(goal.amounts || {}).reduce((s, a) => s + a, 0);
    const target = parseFloat(goal.target) || 0;
    const pct    = target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;
    const name   = goal.purpose || 'Tujuan Menabung';

    // Kalimat reflektif berdasarkan progress
    let reflection;
    if (pct === 0)        reflection = 'Setiap perjalanan dimulai dari langkah pertama. Impian ini menunggumu.';
    else if (pct < 25)    reflection = 'Kamu sudah memulai — dan itu bukan hal kecil.';
    else if (pct < 50)    reflection = 'Satu langkah demi satu langkah, dan kamu sudah sampai di sini.';
    else if (pct < 75)    reflection = 'Lebih dari separuh jalan. Konsistensimu berbicara sendiri.';
    else if (pct < 100)   reflection = 'Hampir tiba. Kamu sudah membuktikan bahwa kamu bisa.';
    else                  reflection = 'Impian ini sudah menjadi nyata. 🌕';

    // Undangan lembut berdasarkan progress
    let invitation;
    if (pct === 100)      invitation = 'Mau mencatat momen ini di perjalananmu?';
    else if (pct >= 75)   invitation = 'Mau melanjutkan perjalanan ini?';
    else                  invitation = 'Mau melihat perjalananmu lebih dekat?';

    const progressLine = 'Sudah tercapai: Rp ' + formatRupiah(saved) +
        (target > 0 ? '  ·  ' + pct + '% dari Rp ' + formatRupiah(target) : '');

    _moonOpen(
        '<svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg>',
        name,
        reflection + '\n\n' + progressLine + '\n\n' + invitation,
        [
            { label: 'Nanti saja', cls: '', fn: _moonClose },
            {
                label: 'Lihat Perjalananku <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>',
                cls: 'primary',
                fn: function() {
                    _moonClose();
                    showPage('saving');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            }
        ]
    );
}

/* ── Board Last Updated ── */
function updateBoardMeta() {
    const meta    = document.getElementById('boardMeta');
    const lastUpd = moodboardData.lastUpdated;
    if (!lastUpd) { meta.textContent = ''; return; }
    const days    = Math.floor((Date.now() - lastUpd) / 86400000);
    if (days >= 30) {
        meta.innerHTML = `Last updated ${days} day${days !== 1 ? 's' : ''} ago — it's been a while. Is your vision still the same? <svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>`;
        meta.classList.add('stale');
    } else {
        meta.textContent = `Last updated ${days === 0 ? 'today' : days + ' day' + (days !== 1 ? 's' : '') + ' ago'}`;
        meta.classList.remove('stale');
    }
}

/* ── Quote — now with categories ── */
const mindfulQuotes = {
    abundance: [
        "Wealth is the ability to fully experience life.",
        "Abundance flows when we release the grip of scarcity.",
        "The rich invest in assets; the wise invest in experiences.",
        "True wealth is time and freedom, not possessions.",
        "What you appreciate, appreciates.",
        "Abundance is not something we acquire — it is something we tune into.",
        "Wealth whispers; scarcity shouts. Listen to the whisper.",
        "Contentment is the greatest wealth.",
        "You are already enough. What you have is already enough.",
        "The more you are grateful for what you have, the more you will have to be grateful for."
    ],
    simplicity: [
        "Let go of what you don't need to make space for what matters.",
        "Financial freedom is living below your means, not above your status.",
        "The less you need, the more you have.",
        "Owning less is better than organizing more.",
        "Simplicity is the ultimate sophistication.",
        "What can you subtract today to add more meaning?",
        "The best things in life aren't things.",
        "A simple life is not seeing how little we can get by with — it's about making room for what matters most.",
        "He who buys what he does not need steals from himself.",
        "Live simply so that others may simply live."
    ],
    courage: [
        "Financial mindfulness begins with asking: 'Does this serve my highest good?'",
        "Every purchase is a vote for the life you want to create.",
        "Your value is not defined by your net worth.",
        "Face your finances with curiosity, not fear.",
        "The hardest step is looking honestly at where you are.",
        "Courage is not the absence of fear — it is taking action in spite of it.",
        "What you face honestly loses half its power over you.",
        "The only way out is through — and through is always worth it.",
        "Do the brave thing, and bravery will follow.",
        "The moment you commit to your financial truth, everything begins to shift."
    ],
    gratitude: [
        "Gratitude turns what we have into enough.",
        "Small intentional choices compound into a life well-lived.",
        "Contentment is not the absence of desire — it is desire aligned with values.",
        "Peace of mind is worth more than any price tag.",
        "Appreciate what you have before life teaches you to appreciate what you had.",
        "Gratitude is the foundation of all abundance.",
        "When you are grateful, fear disappears and abundance appears.",
        "Count your blessings, not your problems.",
        "Gratitude is the healthiest of all human emotions.",
        "The soul that gives thanks can find comfort in everything; the soul that complains can find comfort in nothing."
    ],
    freedom: [
        "Money is a tool, not a measure of worth.",
        "Intentional spending is an act of self-love.",
        "Financial peace is not the acquisition of stuff, but the absence of worry.",
        "The best investment you can make is in yourself.",
        "Your relationship with money reflects your relationship with yourself.",
        "The moonbow appears not in control, but in flow.",
        "Financial freedom is a mental, emotional, and educational process.",
        "Don't work for money — make money work for you.",
        "The goal isn't more money — the goal is living life on your own terms.",
        "Freedom is the oxygen of the soul — and financial peace is what makes freedom breathable."
    ]
};

// Flat array for backward compatibility
const allMindfulQuotes = Object.values(mindfulQuotes).flat();
let currentQuoteIndex  = -1;

function getQuotePool() {
    const cat = getSimplePickerValue('quoteCategory') || 'all';
    return cat === 'all' ? allMindfulQuotes : (mindfulQuotes[cat] || allMindfulQuotes);
}

function refreshQuote() {
    const quoteTextarea = document.getElementById('quoteText');
    quoteTextarea.classList.add('fade-out');
    setTimeout(() => {
        const pool = getQuotePool();
        let newIndex;
        do { newIndex = Math.floor(Math.random() * pool.length); }
        while (newIndex === currentQuoteIndex && pool.length > 1);
        currentQuoteIndex = newIndex;
        quoteTextarea.value = pool[currentQuoteIndex];
        saveMoodboardData();
        quoteTextarea.classList.remove('fade-out');
        quoteTextarea.classList.add('fade-in');
        setTimeout(() => quoteTextarea.classList.remove('fade-in'), 400);
    }, 400);
}

function loadRandomQuote() {
    const quoteTextarea = document.getElementById('quoteText');
    if (!quoteTextarea.value || !quoteTextarea.value.trim()) {
        const pool = allMindfulQuotes;
        const idx  = Math.floor(Math.random() * pool.length);
        currentQuoteIndex  = idx;
        quoteTextarea.value = pool[idx];
        saveMoodboardData();
    }
}

/* ── Save / Load ── */
function saveMoodboardData() {
    moodboardData = {
        image:       moodboardData.image || null,       // kept for migration
        milestone:   '',                                 // deprecated — now mbMilestones
        quote:       document.getElementById('quoteText').value,
        vision:      document.getElementById('visionStatementInput').value,
        lastUpdated: Date.now()
    };
    saveToLocalStorage();
    updateBoardMeta();
}

function loadMoodboardData() {
    // Restore quote
    if (document.getElementById('quoteText')) {
        document.getElementById('quoteText').value = moodboardData.quote || '';
    }
    // Restore vision
    if (document.getElementById('visionStatementInput') && moodboardData.vision) {
        document.getElementById('visionStatementInput').value = moodboardData.vision;
    }
    // Load random quote if empty
    if (!document.getElementById('quoteText').value) loadRandomQuote();

    // Render all dynamic sections
    renderGallery();
    renderMilestones();
    renderAffirmationDisplay();
    renderValuesDisplay();
    renderGratitudeList();
    initValuesGrid();
    populateBigGoalSelect();
    updateBoardMeta();
    renderMoonbowMoments();
}

// Backward compat stubs (old loadImage/deleteImage kept for any lingering calls)
function loadImage(event) { addGalleryImage(event); }
function deleteImage(event) {
    event.stopPropagation();
    if (mbGallery.length > 0) {
        moonConfirm('All images will be removed from your vision board.', function() {
            mbGallery = [];
            mbPriorityIndex = null;
            if (typeof vgOnGalleryCleared === 'function') vgOnGalleryCleared();
            localStorage.setItem('mbGallery', JSON.stringify(mbGallery));
            localStorage.setItem('mbPriorityIndex', JSON.stringify(mbPriorityIndex));
            renderGallery();
        }, { danger: true, title: 'Clear all images?', okLabel: 'Clear' });
    }
}

// Moons
function initMoons() {
    const moonGrid = document.getElementById('moonGrid');
    moonGrid.innerHTML = ''; // clear existing (needed for re-init on day count change)

    const daysInput = document.getElementById('challengeDays');
    const totalDays = (daysInput && parseInt(daysInput.value) > 0) ? parseInt(daysInput.value) : 30;

    for (let i = 0; i < totalDays; i++) {
        const moon = document.createElement('div');
        moon.className = 'moon';
        moon.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>';
        
        // Add random delay for floating animation variety
        const randomDelay = Math.random() * 6; // 0-6 seconds
        moon.style.animationDelay = randomDelay + 's';
        
        moon.onclick = function() {
            this.classList.toggle('filled');
            saveNoSpendMoons();
            checkChallengeCompletion();
        };
        moonGrid.appendChild(moon);
    }
}

function hideTooltip() {
    const tooltips = document.querySelectorAll('.moon-tooltip');
    tooltips.forEach(t => t.remove());
}
