/* ══════════════════════════════════════════
   💭 REFLECTION MEDIUM FEATURES JS
══════════════════════════════════════════ */

// Carry Forward state
let _carryForwardAnswer = ''; // 'yes' | 'partial' | 'no' | ''

const RITUAL_MOONS  = ['<svg class="icon" aria-hidden="true"><use href="#i-phase-new"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waxing-crescent"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-first-quarter"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waxing-gibbous"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waning-gibbous"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-last-quarter"></use></svg>','<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waning-crescent"></use></svg>','<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>'];
const RITUAL_QUOTES = [
    "The moonbow appears not in control, but in flow. You have flowed today.",
    "Every honest word you wrote is a seed of clarity planted in the dark.",
    "Awareness is the beginning of every transformation. You began again today.",
    "You did not just track money. You traced the shape of your own values.",
    "The light that forms a moonbow needs both rain and moon. You brought both.",
    "What you face honestly loses half its power over you. You faced it today.",
    "Financial peace is not a destination — it is a practice. You practiced.",
    "Abundance flows when we release the grip of scarcity. You loosened yours.",
    "A river does not force its way. It finds the path. So will you.",
    "Growth is not loud. It is the quiet shift from fear to curiosity.",
    "You are not behind. You are exactly where honest reflection begins.",
    "Every session is a lantern you carry into the next one. Keep walking.",
    "Your relationship with money is your relationship with yourself. Tend it gently.",
    "Small intentional choices compound into a life well-lived. You chose today.",
    "The moonbow only appears from the right angle. You found yours.",
    "Wealth is not what you accumulate. It is what you no longer need to prove.",
    "Reflection without judgment is the rarest and most powerful gift to yourself.",
    "You cannot change what you will not see. You chose to see today.",
    "Contentment is not the absence of desire — it is desire aligned with values.",
    "The most honest accounting is the one you do with your heart, not just numbers."
];

/* ── Carry Forward Check ── */
function renderCarryForwardCheck() {
    const section = document.getElementById('carryForwardSection');
    if (reflectionJournal.length === 0) { section.style.display = 'none'; return; }

    // Find the most recent session that has an intention
    const lastWithIntention = reflectionJournal.find(s => s.intention && s.intention.trim());
    if (!lastWithIntention) { section.style.display = 'none'; return; }

    // Don't show if already answered in this session
    document.getElementById('carryForwardText').textContent =
        '"' + lastWithIntention.intention + '"';
    document.getElementById('carryForwardText').dataset.sessionId = lastWithIntention.id;

    // Reset buttons
    _carryForwardAnswer = '';
    ['carryBtnYes','carryBtnPartial','carryBtnNo'].forEach(id => {
        document.getElementById(id).classList.remove('checked');
    });

    section.style.display = 'block';
}

function markCarryForward(answer) {
    _carryForwardAnswer = answer;
    ['yes','partial','no'].forEach(a => {
        const btn = document.getElementById('carryBtn' + a.charAt(0).toUpperCase() + a.slice(1));
        btn.classList.toggle('checked', a === answer);
    });
}

/* ── Achievement Pull ── */
function buildAchievementPull() {
    const section = document.getElementById('achievementPullSection');
    const content = document.getElementById('achievementPullContent');

    // Timestamp of last journal session (if any)
    const lastTs = reflectionJournal.length > 0 ? reflectionJournal[0].timestamp : 0;

    // Collect achievements since last session
    const newChallenges = challengeRewards.filter(r => !r._phantom && r.id > lastTs);
    const newPersonal   = personalRewards.filter(r => r.id > lastTs);

    if (newChallenges.length === 0 && newPersonal.length === 0) {
        section.style.display = 'none';
        return;
    }

    let html = '<div style="display:flex; flex-wrap:wrap; gap:4px;">';
    newChallenges.forEach(r => {
        html += `<span class="achievement-pill challenge"><svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg> ${r.challenge || r.reward}</span>`;
    });
    newPersonal.forEach(r => {
        html += `<span class="achievement-pill personal"><svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg> ${r.reason || r.reward}</span>`;
    });
    html += '</div>';

    const total = newChallenges.length + newPersonal.length;
    html += `<div style="font-size:0.72em; color:var(--text-tertiary); margin-top:6px; font-style:italic;">
                ${total} pencapaian${lastTs > 0 ? ' sejak reflection terakhir' : ''}
            </div>`;

    content.innerHTML = html;
    section.style.display = 'block';
}

/* ── Goal Progress Snapshot ── */
function buildGoalProgressSnapshot() {
    const section = document.getElementById('goalProgressSection');
    const content = document.getElementById('goalProgressContent');

    const activeGoals = savingGoals.filter(g => g.purpose || g.target);
    if (activeGoals.length === 0) { section.style.display = 'none'; return; }

    content.innerHTML = activeGoals.map(g => {
        const saved   = Object.values(g.amounts || {}).reduce((s, a) => s + a, 0);
        const target  = parseFloat(g.target) || 0;
        const pct     = target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;
        const name    = escapeHTML(g.purpose || 'Tujuan Menabung');
        return `
                <div class="goal-bar-row">
                    <div class="goal-bar-name">${name}</div>
                    <div class="goal-bar-track">
                        <div class="goal-bar-fill" style="width:${pct}%"></div>
                    </div>
                    <div class="goal-bar-meta">
                        <span>Rp ${formatRupiah(saved)}</span>
                        <span>${target > 0 ? pct + '% dari Rp ' + formatRupiah(target) : 'No target'}</span>
                    </div>
                </div>`;
    }).join('');

    section.style.display = 'block';
}

/* ── Closing Ritual ── */
function triggerClosingRitual() {
    const grateful  = document.getElementById('reflectionGrateful').value.trim();
    const progress  = document.getElementById('reflectionProgress').value.trim();
    const difficult = document.getElementById('reflectionDifficult').value.trim();
    const mindset   = document.getElementById('reflectionMindset').value.trim();
    const intention = document.getElementById('reflectionIntentionInput').value.trim();

    if (!grateful && !progress && !difficult && !mindset) {
        moonAlert('Please fill in at least one field before sealing this reflection.', 'warning');
        return;
    }

    // Save the session first
    saveReflectionSession(intention);

    // Pick random closing elements
    const moon  = RITUAL_MOONS[Math.floor(Math.random() * RITUAL_MOONS.length)];
    const quote = RITUAL_QUOTES[Math.floor(Math.random() * RITUAL_QUOTES.length)];
    const modeLabel = MODE_META[currentReflectionMode].label;

    document.getElementById('ritualMoon').innerHTML  = moon;
    document.getElementById('ritualQuote').textContent = quote;
    document.getElementById('ritualSub').textContent   = `${modeLabel} reflection sealed — ${new Date().toLocaleDateString('en-US', {day:'numeric', month:'long', year:'numeric'})}`;

    document.getElementById('ritualOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeRitualOverlay() {
    document.getElementById('ritualOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

function saveReflectionSession(intentionOverride) {
    const grateful  = document.getElementById('reflectionGrateful').value.trim();
    const progress  = document.getElementById('reflectionProgress').value.trim();
    const difficult = document.getElementById('reflectionDifficult').value.trim();
    const mindset   = document.getElementById('reflectionMindset').value.trim();
    const intention = intentionOverride !== undefined
        ? intentionOverride
        : document.getElementById('reflectionIntentionInput').value.trim();

    if (!grateful && !progress && !difficult && !mindset) {
        moonAlert('Please fill in at least one field before saving this reflection.', 'warning');
        return;
    }

    const bank = PROMPT_BANKS[currentReflectionMode];
    const session = {
        id:               Date.now(),
        date:             new Date().toLocaleDateString('en-US', { day:'numeric', month:'long', year:'numeric' }),
        timestamp:        Date.now(),
        mode:             currentReflectionMode,
        mood:             currentReflectionMood,
        prompts:          currentPromptIndices.map((idx, i) => bank[i][idx]),
        intention:        intention,
        carryForward:     _carryForwardAnswer,
        entries:          { grateful, progress, difficult, mindset }
    };

    reflectionJournal.unshift(session);
    localStorage.setItem('reflectionJournal', JSON.stringify(reflectionJournal));

    // Clear draft & form
    ['reflectionGrateful','reflectionProgress','reflectionDifficult',
     'reflectionMindset','reflectionIntentionInput'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    reflectionData = {};
    saveToLocalStorage();

    // Reset UI state
    currentReflectionMood = '';
    _carryForwardAnswer   = '';
    document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));

    // Refresh all dynamic sections
    initPromptIndices();
    applyReflectionGlow();
    renderReflectionJournal();
    renderCarryForwardCheck();
    buildAchievementPull();
    buildGoalProgressSnapshot();
}

/* ── Journal render (updated to show intention + carry forward) ── */
const MOOD_LABELS = {
    'tenang':      '<svg class="icon" aria-hidden="true"><use href="#i-wind"></use></svg> Tenang',
    'bersyukur':   '<svg class="icon" aria-hidden="true"><use href="#i-hand-heart"></use></svg> Bersyukur',
    'campur-aduk': '<svg class="icon" aria-hidden="true"><use href="#i-waves"></use></svg> Campur aduk',
    'lelah':       '<svg class="icon" aria-hidden="true"><use href="#i-battery-low"></use></svg> Lelah',
    'bersemangat': '<svg class="icon" aria-hidden="true"><use href="#i-flame"></use></svg> Bersemangat'
};

const CARRY_LABELS = {
    'yes':     { icon: '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>', color: '#4d8f7c', label: 'Terpenuhi' },
    'partial': { icon: '<svg class="icon" aria-hidden="true"><use href="#i-circle-dashed"></use></svg>', color: '#d4af37', label: 'Sebagian'  },
    'no':      { icon: '<svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>', color: '#c9825f', label: 'Belum'     }
};

// Tanggal sesi tersimpan sebagai teks en-US ("November 18, 2026") — ditampilkan gaya Indonesia ("18 Nov 2026")
function formatReflectionDate(str) {
    if (!str) return '';
    const d = new Date(str);
    if (isNaN(d.getTime())) return escapeHTML(String(str));
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function renderReflectionJournal() {
    const container = document.getElementById('reflectionJournalList');
    const countEl   = document.getElementById('journalCount');

    countEl.textContent = reflectionJournal.length > 0
        ? `${reflectionJournal.length} session${reflectionJournal.length > 1 ? 's' : ''} saved` : '';

    if (reflectionJournal.length === 0) {
        container.innerHTML = `
                    <div style="text-align:center; padding:30px 20px; color:var(--text-tertiary); font-style:italic;">
                        <div style="font-size:2.5em; margin-bottom:10px;"><svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg></div>
                        <div>No reflections saved yet.<br>Start your first session above.</div>
                    </div>`;
        return;
    }

    container.innerHTML = reflectionJournal.map(session => {
        const preview  = escapeHTML(session.entries.grateful || session.entries.progress
            || session.entries.difficult || session.entries.mindset || '—');
        const moodStr  = session.mood ? (MOOD_LABELS[session.mood] || escapeHTML(session.mood)) : '';
        const modeMeta = MODE_META[session.mode || 'monthly'];

        // Intention
        const intentionStr = session.intention
            ? `<div class="journal-session-intention"><svg class="icon" aria-hidden="true"><use href="#i-sprout"></use></svg> <span>${escapeHTML(session.intention)}</span></div>`
            : '';

        // Carry forward result badge
        const cf = session.carryForward ? CARRY_LABELS[session.carryForward] : null;
        const cfStr = cf
            ? `<span class="journal-chip" style="color:${cf.color}; border-color:${cf.color}55;">${cf.icon} ${cf.label}</span>`
            : '';
        const chipsStr = (moodStr || cfStr)
            ? `<div class="journal-session-chips">${moodStr ? `<span class="journal-chip">${moodStr}</span>` : ''}${cfStr}</div>`
            : '';

        return `
                <div class="journal-session">
                    <div class="journal-session-top">
                        <div class="journal-session-date"><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg> ${formatReflectionDate(session.date)}</div>
                        <span class="journal-mode-badge ${modeMeta.badgeClass}">${modeMeta.icon} ${modeMeta.label}</span>
                    </div>
                    ${chipsStr}
                    <div class="journal-session-preview">${preview}</div>
                    ${intentionStr}
                    <div class="journal-session-actions">
                        <button type="button" class="journal-action-btn primary" onclick="openReflectionDetail(${session.id})">Baca <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></button>
                        <button type="button" class="journal-action-btn danger" onclick="deleteReflectionSession(${session.id})"><svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg> Hapus</button>
                    </div>
                </div>`;
    }).join('');
}

/* ── Detail modal (updated to show intention) ── */
function openReflectionDetail(id) {
    const session = reflectionJournal.find(s => s.id === id);
    if (!session) return;
    const modeMeta = MODE_META[session.mode || 'monthly'];

    document.getElementById('detailModalDate').innerHTML =
        `${modeMeta.icon} ${modeMeta.label} · ${formatReflectionDate(session.date)}`;
    // MOOD_LABELS berisi markup ikon → harus lewat innerHTML (dulu textContent: SVG tampil sebagai teks mentah)
    const moodStr = session.mood ? (MOOD_LABELS[session.mood] || escapeHTML(session.mood)) : '';
    document.getElementById('detailModalMood').innerHTML = moodStr;

    const fields = [
        { label: session.prompts?.[0] || 'Gratitude', value: session.entries.grateful  },
        { label: session.prompts?.[1] || 'Progress',  value: session.entries.progress  },
        { label: session.prompts?.[2] || 'Challenge', value: session.entries.difficult },
        { label: session.prompts?.[3] || 'Mindset',   value: session.entries.mindset   }
    ].filter(f => f.value && f.value.trim());

    let body = fields.map(f => `
                <div class="reflection-detail-section">
                    <div class="reflection-detail-label">${escapeHTML(f.label)}</div>
                    <div class="reflection-detail-text">${escapeHTML(f.value)}</div>
                </div>`).join('');

    if (session.intention) {
        const cf = session.carryForward ? CARRY_LABELS[session.carryForward] : null;
        body += `
                <div class="reflection-detail-section" style="border-top:1px solid var(--border-color); padding-top:14px; margin-top:4px;">
                    <div class="reflection-detail-label"><svg class="icon" aria-hidden="true"><use href="#i-sprout"></use></svg> Intention</div>
                    <div class="reflection-detail-text">${escapeHTML(session.intention)}</div>
                    ${cf ? `<div style="margin-top:6px; font-size:0.78em; color:${cf.color};">${cf.icon} ${cf.label} in the next session</div>` : ''}
                </div>`;
    }

    document.getElementById('reflectionDetailBody').innerHTML = body;
    document.getElementById('reflectionDetailModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeReflectionDetail() {
    document.getElementById('reflectionDetailModal').classList.remove('active');
    document.body.style.overflow = '';
}

document.addEventListener('click', function(e) {
    const modal = document.getElementById('reflectionDetailModal');
    if (modal && e.target === modal) closeReflectionDetail();
});

function deleteReflectionSession(id) {
    moonConfirm('This reflection will be permanently removed.', function() {
        reflectionJournal = reflectionJournal.filter(s => s.id !== id);
        localStorage.setItem('reflectionJournal', JSON.stringify(reflectionJournal));
        renderReflectionJournal();
        renderCarryForwardCheck();
    }, { danger: true, title: 'Hapus refleksi ini?', okLabel: 'Hapus' });
}

/* ── Glow effect ── */
function applyReflectionGlow() {
    ['reflectionGrateful','reflectionProgress','reflectionDifficult','reflectionMindset'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const has = el.value.trim().length > 0;
        if (has) {
            if (!el.classList.contains('reflection-filled')) {
                el.classList.add('reflection-filled', 'reflection-glow-pulse');
                setTimeout(() => el.classList.remove('reflection-glow-pulse'), 6000);
            }
        } else {
            el.classList.remove('reflection-filled', 'reflection-glow-pulse');
        }
    });
}

// Saving Data Functions
function saveSavingData(goalId) {
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal) return;
    const prevTarget = parseFloat(goal.target) || 0;   // untuk mendeteksi perubahan harga (Visual Goals)

    // Validasi purpose: batasi panjang meski maxlength di HTML bisa di-bypass
    let purpose = document.getElementById(`savingPurpose-${goalId}`).value || '';
    purpose = purpose.slice(0, 80);
    goal.purpose = purpose;

    // Validasi target: harus angka non-negatif, clamp ke batas wajar
    let targetRaw = document.getElementById(`targetAmount-${goalId}`).value;
    let target = parseFloat(targetRaw);
    if (isNaN(target) || target < 0) target = 0;
    if (target > 999999999999) target = 999999999999;
    goal.target = target || '';

    // Goal yang berasal dari Visual Goals: catat kapan harganya terakhir diubah/dicek
    if (typeof vgOnGoalSaved === 'function') vgOnGoalSaved(goal, prevTarget);

    saveToLocalStorage();
}

function resetSaving(goalId) {
    moonConfirm('This will clear all moon entries, purpose, and target amount for this goal.', function() {
        const goal = savingGoals.find(g => g.id === goalId);
        if (!goal) return;
        goal.amounts = {};
        goal.purpose = '';
        goal.target = '';
        document.getElementById(`savingPurpose-${goalId}`).value = '';
        document.getElementById(`targetAmount-${goalId}`).value = '';
        document.querySelectorAll(`#savingGrid-${goalId} .moon`).forEach(moon => {
            moon.classList.remove('filled');
        });
        if (typeof vgUnlinkGoal === 'function') vgUnlinkGoal(goalId);
        updateSavingProgress(goalId);
        saveToLocalStorage();
        moonAlert('All savings data has been reset for this goal.', 'success');
    }, { danger: true, title: 'Reset tujuan ini?', okLabel: 'Reset' });
}

function addNewSavingGoal() {
    const newGoal = {
        id: Date.now(),
        purpose: '',
        target: '',
        amounts: {}
    };
    
    savingGoals.push(newGoal);
    saveToLocalStorage();
    renderSavingGoal(newGoal);
    
    // Scroll to new goal
    setTimeout(() => {
        const newBlock = document.getElementById(`saving-block-${newGoal.id}`);
        if (newBlock) {
            newBlock.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, 100);
}

function deleteSavingGoal(goalId) {
    if (savingGoals.length === 1) {
        moonAlert('You must have at least one saving goal.', 'warning');
        return;
    }
    moonConfirm('This will permanently delete the saving purpose, target amount, and all moon entries.', function() {
        savingGoals = savingGoals.filter(g => g.id !== goalId);
        if (typeof vgOnGoalRemoved === 'function') vgOnGoalRemoved(goalId);
        saveToLocalStorage();
        renderAllSavingGoals();
        moonAlert('Saving goal deleted.', 'success');
    }, { danger: true, title: 'Hapus tujuan ini?', okLabel: 'Hapus' });
}

function renderSavingGoal(goal) {
    const container = document.getElementById('savingGoalsContainer');
    const goalIndex = savingGoals.findIndex(g => g.id === goal.id);
    
    const blockDiv = document.createElement('div');
    blockDiv.id = `saving-block-${goal.id}`;
    blockDiv.className = 'saving-goal-block';
    
    blockDiv.innerHTML = `
                <div class="saving-goal-header">
                    <div class="saving-goal-title"><svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg> Saving Goal ${goalIndex + 1}</div>
                    ${savingGoals.length > 1 ? `<button class="delete-goal-btn" onclick="deleteSavingGoal(${goal.id})"><svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg> Delete</button>` : ''}
                </div>

                <!-- Visual Goals: gambar impian + catatan kapan harga terakhir dicek (kosong kalau goal ini bukan dari Visual Goals) -->
                <div id="vgGoalVisual-${goal.id}"></div>
                
                <div class="input-group">
                    <label>Tujuan Menabung:</label>
                    <input type="text" id="savingPurpose-${goal.id}" placeholder="Kamu nabung buat apa?" maxlength="80" oninput="debounced('savingData${goal.id}', function(){saveSavingData(${goal.id})})" value="${escapeAttr(goal.purpose || '')}">
                </div>
                
                <div class="input-group">
                    <label>Target:</label>
                    <input type="number" id="targetAmount-${goal.id}" placeholder="0" min="0" max="999999999999" step="1000" oninput="saveSavingData(${goal.id}); updateSavingProgress(${goal.id})" value="${goal.target || ''}">
                </div>
                
                <p class="quote">Usahamu menumpuk diam-diam — dan itu sudah lebih dari cukup.</p>
                
                <div class="moon-grid" id="savingGrid-${goal.id}"></div>
                
                <div class="total-row" style="margin-top: 20px;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: center;">
                        <div>
                            <div style="font-size: 0.9em; opacity: 0.8; margin-bottom: 5px;">Total Terkumpul</div>
                            <div id="totalSaved-${goal.id}" style="font-size: 1.3em; color: #4d8f7c; word-break: break-word;">Rp 0</div>
                        </div>
                        <div>
                            <div style="font-size: 0.9em; opacity: 0.8; margin-bottom: 5px;">Progress</div>
                            <div id="savingProgress-${goal.id}" style="font-size: 1.3em; word-break: break-word;">0%</div>
                        </div>
                    </div>
                    <!-- S2: Sisa yang perlu dicapai -->
                    <div id="savingRemaining-${goal.id}"
                         style="display:none; margin-top:10px; text-align:center;
                                font-size:0.78em; color:var(--text-tertiary); font-style:italic;"></div>
                </div>

                <!-- Linked Rewards Panel — populated by renderLinkedRewardsOnGoal() -->
                <div id="linkedRewards-${goal.id}"></div>

                <button class="btn btn-secondary" onclick="resetSaving(${goal.id})" style="margin-top: 20px;"><svg class="icon" aria-hidden="true"><use href="#i-refresh-cw"></use></svg> Reset Tujuan Ini</button>
            `;
    
    container.appendChild(blockDiv);

    // Visual Goals: tampilkan gambar impian kalau goal ini berasal dari sana
    if (typeof vgRenderGoalVisual === 'function') vgRenderGoalVisual(goal.id);
    
    // Initialize moons for this goal
    initSavingMoons(goal.id);
    
    // Load saved moons
    loadSavedMoons(goal.id);

    // Render any rewards linked to this goal
    renderLinkedRewardsOnGoal(goal.id);
}

function initSavingMoons(goalId) {
    const savingGrid = document.getElementById(`savingGrid-${goalId}`);
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal) return;
    
    const moonPhases = ['<svg class="icon" aria-hidden="true"><use href="#i-phase-new"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waxing-crescent"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-first-quarter"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waxing-gibbous"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waning-gibbous"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-last-quarter"></use></svg>', '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waning-crescent"></use></svg>'];
    for (let i = 0; i < 40; i++) {
        const moon = document.createElement('div');
        moon.className = 'moon';
        moon.innerHTML = moonPhases[i % 8];
        moon.dataset.index = i;
        moon.dataset.goalId = goalId;
        
        // Add random delay for floating animation variety
        const randomDelay = Math.random() * 6; // 0-6 seconds
        moon.style.animationDelay = randomDelay + 's';
        
        // Long press handling
        let pressTimer;
        
        moon.addEventListener('touchstart', function(e) {
            if (this.classList.contains('filled')) {
                pressTimer = setTimeout(() => {
                    showTooltip(e, this, goalId);
                }, 500);
            }
        });
        
        moon.addEventListener('touchend', function(e) {
            clearTimeout(pressTimer);
            hideTooltip();
        });
        
        moon.addEventListener('touchmove', function(e) {
            clearTimeout(pressTimer);
            hideTooltip();
        });
        
        moon.addEventListener('mousedown', function(e) {
            if (this.classList.contains('filled')) {
                pressTimer = setTimeout(() => {
                    showTooltip(e, this, goalId);
                }, 500);
            }
        });
        
        moon.addEventListener('mouseup', function(e) {
            clearTimeout(pressTimer);
            hideTooltip();
        });
        
        moon.addEventListener('mouseleave', function(e) {
            clearTimeout(pressTimer);
            hideTooltip();
        });
        
        moon.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const gId = parseInt(this.dataset.goalId);
            const idx = this.dataset.index;
            const currentGoal = savingGoals.find(g => g.id === gId);
            const moonEl = this;

            if (!moonEl.classList.contains('filled')) {
                moonPrompt('How much did you save for this moon?', 'Enter amount (e.g. 50000)', function(amount) {
                    if (!amount) return;
                    const numAmount = parseFloat(amount.replace(/[^0-9]/g, ''));
                    if (!isNaN(numAmount) && numAmount > 0) {
                        moonEl.classList.add('filled');
                        if (!currentGoal.amounts) currentGoal.amounts = {};
                        currentGoal.amounts[idx] = numAmount;
                        updateSavingProgress(gId);
                        saveToLocalStorage();
                    } else {
                        moonAlert('Please enter a valid amount.', 'warning');
                    }
                });
            } else {
                moonConfirm('This saving entry will be removed.', function() {
                    moonEl.classList.remove('filled');
                    if (currentGoal.amounts) delete currentGoal.amounts[idx];
                    updateSavingProgress(gId);
                    saveToLocalStorage();
                }, { danger: true, title: 'Remove this entry?', okLabel: 'Remove' });
            }
        });
        savingGrid.appendChild(moon);
    }
}

function loadSavedMoons(goalId) {
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal || !goal.amounts) return;
    
    Object.keys(goal.amounts).forEach(index => {
        const moon = document.querySelector(`#savingGrid-${goalId} .moon[data-index="${index}"]`);
        if (moon) {
            moon.classList.add('filled');
        }
    });
    updateSavingProgress(goalId, true); // isLoading=true <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> skip milestone modal
}

function updateSavingProgress(goalId, isLoading) {
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal) return;
    
    const amounts    = goal.amounts || {};
    const totalSaved = Object.values(amounts).reduce((sum, a) => sum + a, 0);

    const targetEl = document.getElementById(`targetAmount-${goalId}`);
    const target   = targetEl ? (parseFloat(targetEl.value) || parseFloat(goal.target) || 0)
                              : (parseFloat(goal.target) || 0);
    const percentage = target > 0 ? Math.round((totalSaved / target) * 100) : 0;
    
    const savedEl    = document.getElementById(`totalSaved-${goalId}`);
    const progressEl = document.getElementById(`savingProgress-${goalId}`);
    if (savedEl)    savedEl.textContent    = `Rp ${formatRupiah(totalSaved)}`;
    if (progressEl) progressEl.textContent = `${percentage}%`;

    // S2: Sisa yang perlu dicapai
    const remainEl = document.getElementById(`savingRemaining-${goalId}`);
    if (remainEl) {
        if (target > 0 && totalSaved < target) {
            const remaining = target - totalSaved;
            remainEl.innerHTML   = `<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg> Tersisa Rp ${formatRupiah(remaining)} lagi menuju tujuanmu`;
            remainEl.style.display = 'block';
        } else if (target > 0 && totalSaved >= target) {
            remainEl.innerHTML   = '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg> Tujuanmu sudah tercapai <svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>';
            remainEl.style.display = 'block';
        } else {
            remainEl.style.display = 'none';
        }
    }

    // S8: Completed state visual pada card Saving Tracker
    const cardEl   = document.getElementById(`saving-block-${goalId}`);
    const bannerId = `saving-complete-banner-${goalId}`;
    if (cardEl) {
        const isComplete = target > 0 && totalSaved >= target;
        cardEl.classList.toggle('goal-completed', isComplete);

        // Inject atau hapus banner arsip
        let banner = document.getElementById(bannerId);
        if (isComplete && !banner) {
            banner = document.createElement('div');
            banner.id        = bannerId;
            banner.className = 'saving-complete-banner';
            banner.innerHTML =
                '<span><svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg> Tujuan ini sudah selesai. Arsipkan untuk memberi ruang bagi impian baru.</span>' +
                `<button onclick="_offerArchive(${goalId})">Arsipkan</button>`;
            // Sisipkan setelah elemen remainEl atau di akhir card sebelum tombol reset
            const resetBtn = cardEl.querySelector('.btn-secondary');
            if (resetBtn) resetBtn.before(banner);
            else cardEl.appendChild(banner);
        } else if (!isComplete && banner) {
            banner.remove();
        }
    }

    // G1 + S7: milestone — skip saat initial page load
    if (!isLoading && target > 0) checkSavingMilestones(goalId, percentage);

    // Real-time sync ke Moodboard
    if (String(goalId) === String(mbBigGoalId)) updateBigGoalDisplay();
}

function showTooltip(e, moon, goalId) {
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal || !goal.amounts) return;
    
    const index = moon.dataset.index;
    const amount = goal.amounts[index];
    if (!amount) return;
    
    hideTooltip();
    
    const tooltip = document.createElement('div');
    tooltip.className = 'moon-tooltip show';
    tooltip.textContent = 'Rp ' + formatRupiah(amount);
    document.body.appendChild(tooltip);
    
    const rect = moon.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    
    let top = rect.top - tooltipRect.height - 10;
    let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
    
    if (top < 0) {
        top = rect.bottom + 10;
    }
    if (left < 10) {
        left = 10;
    }
    if (left + tooltipRect.width > window.innerWidth - 10) {
        left = window.innerWidth - tooltipRect.width - 10;
    }
    
    tooltip.style.top = top + 'px';
    tooltip.style.left = left + 'px';
    
    moon._tooltip = tooltip;
}

function renderAllSavingGoals() {
    const container = document.getElementById('savingGoalsContainer');
    container.innerHTML = '';

    const active   = savingGoals.filter(g => !g.archived);
    const archived = savingGoals.filter(g =>  g.archived);

    // Render active goals — buat minimal satu kalau kosong
    if (active.length === 0 && archived.length === 0) {
        addNewSavingGoal();
    } else if (active.length === 0) {
        // Semua sudah diarsip — tampilkan placeholder
        container.innerHTML = '<p style="text-align:center; color:var(--text-tertiary); font-style:italic; font-size:0.85em; padding:20px 0;">Semua tujuanmu sudah tercapai <svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg><br>Mau memulai perjalanan baru?</p>';
    } else {
        active.forEach(goal => renderSavingGoal(goal));
    }

    // S8: Render arsip
    const archiveWrap = document.getElementById('savingArchiveWrap');
    const archiveCont = document.getElementById('savingArchiveContainer');
    const archiveCount = document.getElementById('savingArchiveCount');
    if (archiveCont) archiveCont.innerHTML = '';

    if (archived.length > 0) {
        archiveWrap.style.display = 'block';
        if (archiveCount) archiveCount.textContent = archived.length;
        archived.forEach(goal => renderArchivedGoal(goal));
    } else {
        archiveWrap.style.display = 'none';
    }
}

// No Spend Data Functions
function saveNoSpendData() {
    noSpendData = {
        category:  document.getElementById('noSpendCategory').value,
        days:      document.getElementById('challengeDays').value,
        dailyCost: document.getElementById('noSpendDailyCost').value
    };
    saveToLocalStorage();
}

function loadNoSpendData() {
    if (noSpendData.category !== undefined) {
        document.getElementById('noSpendCategory').value  = noSpendData.category || '';
        document.getElementById('challengeDays').value    = noSpendData.days || '';
        document.getElementById('noSpendDailyCost').value = noSpendData.dailyCost || '';
    }
}

// Dipanggil saat user mengubah jumlah hari challenge.
// Kalau sudah ada progress terisi, konfirmasi dulu karena grid akan re-render.
function onChallengeDaysChange() {
    var filledCount = document.querySelectorAll('#moonGrid .moon.filled').length;
    if (filledCount > 0) {
        moonConfirm(
            'Mengubah jumlah hari akan mereset progress moon yang sudah diisi. Lanjutkan?',
            function() {
                saveNoSpendData();
                noSpendMoons = [];
                initMoons();
                saveToLocalStorage();
            },
            { title: 'Ubah jumlah hari?', okLabel: 'Ya, ubah', danger: true }
        );
    } else {
        saveNoSpendData();
        initMoons();
    }
}

function saveNoSpendMoons() {
    noSpendMoons = [];
    document.querySelectorAll('#moonGrid .moon').forEach((moon, index) => {
        if (moon.classList.contains('filled')) {
            noSpendMoons.push(index);
        }
    });
    saveToLocalStorage();
    calcNoSpendSavingsEstimate(); // G8: update estimate on every tap
}
