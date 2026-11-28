/* ══════════════════════════════════════════════
   ℹ️ INFO TOOLTIP SYSTEM
   Dipanggil dari ikon "ⓘ" manapun via:
   onclick="showInfoTip(event, 'Teks penjelasan singkat')"
══════════════════════════════════════════════ */
function showInfoTip(event, text) {
    event.stopPropagation();
    hideInfoTip(); // tutup tooltip lain yang mungkin masih terbuka

    const popup = document.createElement('div');
    popup.className = 'info-tip-popup';
    popup.id = '_activeInfoTip';
    popup.textContent = text;
    document.body.appendChild(popup);

    const iconRect = event.currentTarget.getBoundingClientRect();
    const popupRect = popup.getBoundingClientRect();

    let top  = iconRect.bottom + 8;
    let left = iconRect.left + (iconRect.width / 2) - (popupRect.width / 2);

    // Jaga agar tidak keluar dari tepi layar
    if (left < 10) left = 10;
    if (left + popupRect.width > window.innerWidth - 10) {
        left = window.innerWidth - popupRect.width - 10;
    }
    // Kalau tidak cukup ruang di bawah, tampilkan di atas ikon
    if (top + popupRect.height > window.innerHeight - 10) {
        top = iconRect.top - popupRect.height - 8;
    }

    popup.style.top  = top + 'px';
    popup.style.left = left + 'px';

    requestAnimationFrame(() => popup.classList.add('show'));

    // Tutup otomatis kalau tap di luar popup
    setTimeout(() => {
        document.addEventListener('click', _infoTipOutsideClick, { once: true });
    }, 10);
}

function _infoTipOutsideClick(e) {
    if (!e.target.closest('.info-tip-popup')) hideInfoTip();
}

function hideInfoTip() {
    const popup = document.getElementById('_activeInfoTip');
    if (popup) popup.remove();
}

// Load saved moons on page load
function loadNoSpendMoons() {
    noSpendMoons.forEach(index => {
        const moon = document.querySelectorAll('#moonGrid .moon')[index];
        if (moon) {
            moon.classList.add('filled');
        }
    });
    checkChallengeCompletion(true); // isLoading=true <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> skip celebration modal
    calcNoSpendSavingsEstimate(); // G8: show estimate on load
}

function checkChallengeCompletion(isLoading) {
    const filled = document.querySelectorAll('#moonGrid .moon.filled').length;
    const total  = document.querySelectorAll('#moonGrid .moon').length;
    const isComplete = total > 0 && filled === total;
    document.getElementById('completionMessage').classList.toggle('show', isComplete);

    // Auto-trigger celebration pop-up — sekali per challenge, seperti Saving Tracker
    if (isComplete && !isLoading && !noSpendData.completionSeen) {
        noSpendData.completionSeen = true;
        saveToLocalStorage();

        const category = document.getElementById('noSpendCategory').value.trim() || 'tantangan ini';
        setTimeout(function() {
            _moonOpen(
                '<svg class="icon" aria-hidden="true"><use href="#i-party-popper"></use></svg>',
                'Challenge Selesai!',
                'Kamu berhasil menyelesaikan ' + total + ' hari tanpa ' + category + '.\n\n' +
                'Konsistensimu selama ini adalah buktinya — sekarang saatnya memberi dirimu penghargaan.',
                [
                    { label: 'Nanti saja', cls: '', fn: _moonClose },
                    {
                        label: 'Tambah Reward <svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg>',
                        cls: 'primary',
                        fn: function() {
                            _moonClose();
                            completeChallenge();
                        }
                    }
                ]
            );
        }, 300);
    } else if (!isComplete && noSpendData.completionSeen) {
        // Reset guard kalau progress turun lagi (moon di-unfill)
        noSpendData.completionSeen = false;
        saveToLocalStorage();
    }
}

function resetMoons() {
    moonConfirm('This will clear all filled moons, category, and challenge days.', function() {
        document.getElementById('noSpendCategory').value  = '';
        document.getElementById('challengeDays').value    = '';
        document.getElementById('noSpendDailyCost').value = '';
        document.getElementById('completionMessage').classList.remove('show');
        noSpendMoons = [];
        noSpendData  = {};
        saveToLocalStorage();
        initMoons(); // rebuild grid back to default 30
        calcNoSpendSavingsEstimate();
        moonAlert('Challenge has been reset.', 'success');
    }, { danger: true, title: 'Reset challenge?', okLabel: 'Reset' });
}

function completeChallenge() {
    const category = document.getElementById('noSpendCategory').value;
    const days     = document.getElementById('challengeDays').value;
    if (!category || !days) {
        moonAlert('Please fill in challenge category and number of days first.', 'warning');
        return;
    }
    const filled = document.querySelectorAll('#moonGrid .moon.filled').length;
    if (filled === 0) {
        moonAlert('Start your challenge first by coloring the moons!', 'warning');
        return;
    }
    document.getElementById('challengeCompleted').value = `${days} days - No ${category}`;
    syncActiveChallengeTracker();
    switchRewardTab('challenge');
    showPage('reward');
    window.scrollTo(0, 0);
    moonAlert('Congratulations! Now add your reward on this page. 🎉', 'success');
}

/* ══════════════════════════════════════════
   🔗 LINK TO HABIT / GOAL SYSTEM
══════════════════════════════════════════ */

/**
 * Build options for a <select> element.
 * mode: 'saving' → only saving goals
 *       'all'    → saving goals + challenge rewards
 */
// Menyimpan value terpilih untuk tiap form link (pengganti .value dari <select> lama)
let _linkSelections = { challengeLinkedGoal: '', personalLinkedSource: '' };

function buildLinkOptions(selectId, mode) {
    // Data disiapkan di memori; render sesungguhnya terjadi saat modal dibuka (renderLinkPickerList)
    // Fungsi ini dipertahankan sebagai no-op supaya semua pemanggil lama tetap aman.
}

/** Ambil value terpilih untuk sebuah form link — pengganti document.getElementById(id).value */
function getLinkValue(selectId) {
    return _linkSelections[selectId] || '';
}

/** Set ulang value form link ke kosong — pengganti .value = '' pada <select> lama */
function resetLinkValue(selectId) {
    _linkSelections[selectId] = '';
    updateLinkButtonLabel(selectId);
}

function updateLinkButtonLabel(selectId) {
    const labelEl = document.getElementById(selectId + 'Label');
    if (!labelEl) return;
    const val    = _linkSelections[selectId] || '';
    const parsed = parseLinkValue(val);
    labelEl.textContent = parsed
        ? (parsed.type === 'new' ? '➕ Tujuan Baru' : parsed.label)
        : '— No link —';
}

/** Parse a linked value string → { type, id, label } or null */
function parseLinkValue(val) {
    if (!val) return null;
    const [type, idStr] = val.split('::');
    const id = parseInt(idStr);
    if (type === 'new') {
        // Signal to create a new goal — actual creation happens in add functions
        return { type: 'new', id: null, label: 'New Saving Goal' };
    }
    if (type === 'saving') {
        const goal = savingGoals.find(g => g.id === id);
        return goal
            ? { type: 'saving', id, label: goal.purpose || `Tujuan Menabung #${savingGoals.indexOf(goal) + 1}` }
            : null;
    }
    if (type === 'challenge') {
        const ch = challengeRewards.find(c => c.id === id);
        return ch ? { type: 'challenge', id, label: ch.challenge } : null;
    }
    return null;
}

/**
 * Create a brand-new saving goal pre-filled with reward data.
 * Returns the new goal object (with its id) so callers can link to it.
 */
function createSavingGoalFromLink(purpose, target) {
    const newGoal = {
        id:      Date.now(),
        purpose: purpose || '',
        target:  target  || '',
        amounts: {}
    };
    savingGoals.push(newGoal);
    saveToLocalStorage();
    // Render the new card in Saving Tracker (it will be there when user navigates)
    renderSavingGoal(newGoal);
    refreshLinkSelectors();
    return newGoal;
}

/** Rebuild link options whenever pages are visited or data changes */
function refreshLinkSelectors() {
    updateLinkButtonLabel('challengeLinkedGoal');
    updateLinkButtonLabel('personalLinkedSource');
    onPersonalLinkChange();
}

function onPersonalLinkChange() {
    const val     = getLinkValue('personalLinkedSource');
    const preview = document.getElementById('personalLinkPreview');
    const parsed  = parseLinkValue(val);
    if (parsed && parsed.type !== 'new') {
        const icon = parsed.type === 'saving' ? '<svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>';
        preview.innerHTML = `<span class="link-badge ${parsed.type}">${icon} ${escapeHTML(parsed.label)}</span>`;
    } else {
        preview.innerHTML = '';
    }
}

/* ── Link Picker Modal — dipakai bersama Challenge Reward & Personal Reward ── */
let _linkPickerTarget = ''; // selectId yang sedang dibuka: 'challengeLinkedGoal' atau 'personalLinkedSource'
let _linkPickerMode   = ''; // 'saving' (hanya Saving Goals) atau 'all' (+ Challenge Rewards)

function openLinkPicker(selectId, mode, title) {
    _linkPickerTarget = selectId;
    _linkPickerMode   = mode;
    document.getElementById('linkPickerTitle').textContent = title;
    renderLinkPickerList();
    document.getElementById('linkPickerOverlay').classList.add('active');
}

function closeLinkPicker() {
    document.getElementById('linkPickerOverlay').classList.remove('active');
}

function closeLinkPickerOnOverlay(e) {
    if (e.target.id === 'linkPickerOverlay') closeLinkPicker();
}

function renderLinkPickerList() {
    const list = document.getElementById('linkPickerList');
    const currentVal = _linkSelections[_linkPickerTarget] || '';
    let html = '';

    // — No link —
    html += renderLinkPickerItem('', '— No link —', currentVal, false);

    // ➕ Tambah Tujuan Menabung Baru
    html += renderLinkPickerItem('new::saving', '➕ Tambah Tujuan Menabung Baru', currentVal, true);

    // 💎 Saving Goals
    if (savingGoals && savingGoals.length > 0) {
        html += `<div class="goal-picker-group-label"><svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg> Saving Goals</div>`;
        savingGoals.forEach((g, i) => {
            const label = g.purpose || `Tujuan Menabung #${i + 1}`;
            html += renderLinkPickerItem(`saving::${g.id}`, '💎 ' + label, currentVal, false);
        });
    }

    // 🎉 Challenge Rewards (hanya untuk mode 'all', dipakai Personal Reward)
    if (_linkPickerMode === 'all' && challengeRewards && challengeRewards.filter(c => !c._phantom).length > 0) {
        html += `<div class="goal-picker-group-label"><svg class="icon" aria-hidden="true"><use href="#i-party-popper"></use></svg> Challenge Rewards</div>`;
        challengeRewards.filter(c => !c._phantom).forEach(c => {
            html += renderLinkPickerItem(`challenge::${c.id}`, '🏆 ' + c.challenge, currentVal, false);
        });
    }

    list.innerHTML = html;
}

function renderLinkPickerItem(value, label, currentVal, isAddNew) {
    const isSelected = value === currentVal;
    const cls = 'goal-picker-item' + (isSelected ? ' selected' : '') + (isAddNew ? ' add-new' : '');
    return `
                <div class="${cls}" onclick="selectLinkFromPicker('${value}')">
                    <span>${escapeHTML(label)}</span>
                    ${isAddNew ? '' : '<span class="goal-picker-radio"><span class="goal-picker-radio-dot"></span></span>'}
                </div>`;
}

function selectLinkFromPicker(value) {
    _linkSelections[_linkPickerTarget] = value;
    updateLinkButtonLabel(_linkPickerTarget);
    if (_linkPickerTarget === 'personalLinkedSource') onPersonalLinkChange();
    closeLinkPicker();
}

/** Navigate to linked item page when badge is tapped on a card */
function openLinkedPage(type) {
    if (type === 'saving')    showPage('saving');
    if (type === 'challenge') { switchRewardTab('challenge'); showPage('reward'); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Toggle dua tab di halaman Reward: 'challenge' | 'personal' */
function switchRewardTab(tab) {
    const isPersonal = (tab === 'personal');
    document.getElementById('rewardChallengeSection').classList.toggle('active', !isPersonal);
    document.getElementById('rewardPersonalSection').classList.toggle('active', isPersonal);
    document.getElementById('rewardTabChallengeBtn').classList.toggle('active', !isPersonal);
    document.getElementById('rewardTabPersonalBtn').classList.toggle('active', isPersonal);
}

/**
 * Render all rewards (Personal + Challenge) linked to a specific saving goal
 * into the #linkedRewards-{goalId} placeholder inside the goal card.
 */
function renderLinkedRewardsOnGoal(goalId) {
    const panel = document.getElementById(`linkedRewards-${goalId}`);
    if (!panel) return;

    // Collect personal rewards linked to this goal
    const linkedPersonal = (personalRewards || []).filter(
        r => r.linkedType === 'saving' && r.linkedId === goalId
    );
    // Collect challenge rewards linked to this goal
    const linkedChallenge = (challengeRewards || []).filter(
        r => r.linkedType === 'saving' && r.linkedId === goalId
    );

    const all = [
        ...linkedPersonal.map(r => ({
            name:   r.reward,
            reason: r.reason || '',
            cost:   r.cost   || 0,
            source: 'personal',
            label:  '<svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg> Personal'
        })),
        ...linkedChallenge.map(r => ({
            name:   r.reward,
            reason: r.challenge || '',
            cost:   r.cost      || 0,
            source: 'challenge',
            label:  '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg> Challenge'
        }))
    ];

    if (all.length === 0) {
        panel.innerHTML = '';
        return;
    }

    const rows = all.map(item => {
        const costStr = item.cost
            ? `<div class="linked-reward-cost">Rp ${formatRupiah(item.cost)}</div>`
            : `<div class="linked-reward-cost" style="color:var(--text-tertiary); font-size:0.78em;">Gratis</div>`;
        return `
                <div class="linked-reward-row">
                    <div class="linked-reward-info">
                        <div class="linked-reward-name"><svg class="icon" aria-hidden="true"><use href="#i-ribbon"></use></svg> ${escapeHTML(item.name)}</div>
                        ${item.reason ? `<div class="linked-reward-reason"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg> ${escapeHTML(item.reason)}</div>` : ''}
                    </div>
                    <div class="linked-reward-right">
                        ${costStr}
                        <span class="linked-reward-source ${item.source}">${item.label}</span>
                    </div>
                </div>`;
    }).join('');

    panel.innerHTML = `
                <div class="linked-rewards-panel">
                    <div class="linked-rewards-title"><svg class="icon" aria-hidden="true"><use href="#i-link"></use></svg> Linked Rewards (${all.length})</div>
                    ${rows}
                </div>`;
}

/**
 * Refresh linked rewards panels on ALL currently-rendered saving goal cards.
 * Called after any personal/challenge reward is added or deleted.
 */
function refreshAllLinkedRewards() {
    savingGoals.forEach(g => renderLinkedRewardsOnGoal(g.id));
}

/**
 * Auto-fill Saving Purpose & Target Amount from reward data,
 * but ONLY if the fields are currently empty — never overwrite existing data.
 */
function autoFillSavingGoal(goalId, rewardName, cost) {
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal) return;

    let changed = false;

    // Fill purpose only if empty
    if (!goal.purpose || goal.purpose.trim() === '') {
        goal.purpose = rewardName;
        const purposeEl = document.getElementById(`savingPurpose-${goalId}`);
        if (purposeEl) {
            purposeEl.value = rewardName;
            // Brief highlight to signal auto-fill
            purposeEl.style.transition = 'background 0.4s';
            purposeEl.style.background = 'rgba(212,175,55,0.18)';
            setTimeout(() => { purposeEl.style.background = ''; }, 1200);
        }
        changed = true;
    }

    // Fill target only if empty or zero
    const currentTarget = parseFloat(goal.target) || 0;
    if (cost > 0 && currentTarget === 0) {
        goal.target = cost;
        const targetEl = document.getElementById(`targetAmount-${goalId}`);
        if (targetEl) {
            targetEl.value = cost;
            targetEl.style.transition = 'background 0.4s';
            targetEl.style.background = 'rgba(212,175,55,0.18)';
            setTimeout(() => { targetEl.style.background = ''; }, 1200);
            // Trigger progress recalculation
            updateSavingProgress(goalId);
        }
        changed = true;
    }

    if (changed) saveToLocalStorage();
}

let selectedChallengeType = 'nospend';
let activeChallengeTypeFilter = 'all';

const challengeTypeLabels = {
    nospend:  { icon: '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>', label: 'No-Spend' },
    saving:   { icon: '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>', label: 'Saving' },
    mindful:  { icon: '<svg class="icon" aria-hidden="true"><use href="#i-feather"></use></svg>', label: 'Mindful' },
    custom:   { icon: '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>', label: 'Custom' }
};

function selectChallengeType(type, el) {
    selectedChallengeType = type;
    document.querySelectorAll('#newChallengeTypeSelector .challenge-type-chip').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
}

function filterChallengeType(type, el) {
    activeChallengeTypeFilter = type;
    document.querySelectorAll('#challengeTypeFilter .challenge-type-chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    renderChallengeRewards();
}

/* ── Reward Budget Calculator ── */

function saveRewardBudget() {
    let budgetVal = parseFloat(document.getElementById('challengeRewardBudgetInput').value) || 0;
    if (budgetVal < 0) budgetVal = 0;
    if (budgetVal > 999999999) budgetVal = 999999999;
    rewardBudgetMonthly = budgetVal;
    saveToLocalStorage();
    updateBudgetDisplay();
}

function updateBudgetDisplay() {
    const used = challengeRewards.filter(r => !r._phantom).reduce((sum, r) => sum + (parseFloat(r.cost) || 0), 0);
    const remaining = rewardBudgetMonthly - used;
    document.getElementById('budgetAmount').textContent    = 'Rp ' + formatRupiah(rewardBudgetMonthly);
    document.getElementById('budgetUsed').textContent      = 'Rp ' + formatRupiah(used);
    document.getElementById('budgetRemaining').textContent = 'Rp ' + formatRupiah(remaining);

    // Ringkasan visual: meter "terpakai" + status. Warna aksen mengikuti atribut data-state pada kartu.
    const card   = document.getElementById('rewardBudgetCard');
    const fill   = document.getElementById('budgetMeterFill');
    const meter  = document.getElementById('budgetMeter');
    const status = document.getElementById('budgetStatus');
    if (!card || !fill || !status) return;
    const hasBudget = rewardBudgetMonthly > 0;
    const pct = hasBudget ? Math.min(100, Math.round(used / rewardBudgetMonthly * 100)) : (used > 0 ? 100 : 0);
    let state, text;
    if (!hasBudget)         { state = used > 0 ? 'over' : 'empty'; text = 'Belum ada anggaran'; }
    else if (remaining < 0) { state = 'over'; text = 'Melebihi anggaran'; }
    else if (pct >= 80)     { state = 'warn'; text = pct + '% terpakai'; }
    else                    { state = 'ok';   text = pct + '% terpakai'; }
    card.dataset.state = state;
    status.textContent = text;
    fill.style.width   = pct + '%';
    if (meter) meter.setAttribute('aria-valuenow', String(pct));
}

/* ── Active Challenge Tracker Sync ── */
function syncActiveChallengeTracker() {
    const tracker = document.getElementById('activeChallengeTracker');
    const cat  = document.getElementById('noSpendCategory') ? document.getElementById('noSpendCategory').value : '';
    const days = document.getElementById('challengeDays')   ? document.getElementById('challengeDays').value   : '';
    const filledCount = document.querySelectorAll('#moonGrid .moon.filled').length;

    if (cat || days) {
        tracker.style.display = 'block';
        document.getElementById('activeChallengeCategory').textContent = cat ? '🚫 No Spend: ' + cat : '🔥 Challenge Active';
        document.getElementById('activeChallengePeriod').textContent   = days ? '⏳ Target: ' + days + ' hari' : '';
        document.getElementById('activeChallengeProgress').textContent = filledCount + ' day(s) completed';
    } else {
        tracker.style.display = 'none';
    }
}

/* ══════════════════════════════════════════
   🔥 STREAK SYSTEM
══════════════════════════════════════════ */

const STREAK_MILESTONES = [
    { count: 3,  icon: '<svg class="icon" aria-hidden="true"><use href="#i-medal"></use></svg>', label: '3×'  },
    { count: 5,  icon: '<svg class="icon" aria-hidden="true"><use href="#i-medal"></use></svg>', label: '5×'  },
    { count: 10, icon: '<svg class="icon" aria-hidden="true"><use href="#i-medal"></use></svg>', label: '10×' },
    { count: 20, icon: '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>', label: '20×' },
    { count: 30, icon: '<svg class="icon" aria-hidden="true"><use href="#i-crown"></use></svg>', label: '30×' }
];

function updateStreakDisplay() {
    // Only count real (non-deleted) challenge rewards
    const realRewards = challengeRewards.filter(r => !r._phantom);
    const total = realRewards.length;

    // ── Persist to dedicated key — survives if challengeRewards key ever gets cleared ──
    try { localStorage.setItem('moonbow_streak', total); } catch(e) {}

    document.getElementById('streakNumber').textContent = total;

    // Build milestone badges
    const milestonesEl = document.getElementById('streakMilestones');
    milestonesEl.innerHTML = STREAK_MILESTONES.map(m => {
        const unlocked = total >= m.count;
        return `<span class="milestone-badge ${unlocked ? 'unlocked' : 'locked'}">${m.icon} ${m.label}</span>`;
    }).join('');

    // Next milestone hint
    const next = STREAK_MILESTONES.find(m => total < m.count);
    const nextEl = document.getElementById('streakNext');
    if (next) {
        nextEl.innerHTML = `${next.count - total} more to ${next.icon} ${next.label}`;
    } else {
        nextEl.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-crown"></use></svg> All milestones unlocked!';
        nextEl.style.color = '#f4d03f';
    }
}

/* ── Rewards ── */
function addChallengeReward() {
    const challenge  = document.getElementById('challengeCompleted').value.trim().slice(0, 100);
    const reward     = document.getElementById('challengeReward').value.trim().slice(0, 100);
    let cost         = parseFloat(document.getElementById('challengeRewardCost').value) || 0;
    if (cost < 0) cost = 0;
    if (cost > 999999999) cost = 999999999;
    const linkVal    = getLinkValue('challengeLinkedGoal');
    if (!challenge || !reward) {
        moonAlert('Please fill in both challenge and reward fields.', 'warning');
        return;
    }
    const typeInfo = challengeTypeLabels[selectedChallengeType] || challengeTypeLabels.custom;
    let linked = parseLinkValue(linkVal);

    // If user chose "Create New Saving Goal", create it now
    if (linked && linked.type === 'new') {
        const newGoal = createSavingGoalFromLink(reward, cost);
        linked = { type: 'saving', id: newGoal.id, label: newGoal.purpose || `Tujuan Menabung #${savingGoals.length}` };
    }

    challengeRewards.push({
        id:          Date.now(),
        date:        new Date().toLocaleDateString('en-US'),
        challenge:   challenge,
        reward:      reward,
        cost:        cost,
        type:        selectedChallengeType,
        typeIcon:    typeInfo.icon,
        typeLabel:   typeInfo.label,
        linkedType:  linked ? linked.type  : null,
        linkedId:    linked ? linked.id    : null,
        linkedLabel: linked ? linked.label : null
    });
    renderChallengeRewards();
    saveToLocalStorage();
    updateBudgetDisplay();
    updateStreakDisplay();
    refreshLinkSelectors();
    refreshAllLinkedRewards();
    // Auto-fill saving goal if linked to one
    if (linked && linked.type === 'saving') {
        autoFillSavingGoal(linked.id, reward, cost);
    }
    document.getElementById('challengeCompleted').value   = '';
    document.getElementById('challengeReward').value      = '';
    document.getElementById('challengeRewardCost').value  = '';
    resetLinkValue('challengeLinkedGoal');
    const total   = challengeRewards.filter(r => !r._phantom).length;
    const justHit = STREAK_MILESTONES.find(m => m.count === total);
    if (justHit) {
        moonAlert(`${justHit.icon} Milestone reached — ${justHit.label} Challenge Streak! You're amazing! 🎉`, 'success');
    } else {
        moonAlert('Reward added. Great job! ✨', 'success');
    }
}

// Tanggal tersimpan dalam format en-US ("11/13/2026") — ditampilkan dengan gaya Indonesia ("13 Nov 2026")
function formatRewardDate(str) {
    if (!str) return '';
    const d = new Date(str);
    if (isNaN(d.getTime())) return escapeHTML(String(str));
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function renderChallengeRewards() {
    const list = document.getElementById('challengeRewardsList');
    // Filter out phantom/recovery entries — only show real rewards
    let items = challengeRewards.filter(i => !i._phantom);

    if (activeChallengeTypeFilter !== 'all') {
        items = items.filter(i => (i.type || 'nospend') === activeChallengeTypeFilter);
    }

    if (items.length === 0) {
        list.innerHTML = `<div style="text-align: center; padding: 40px 20px; color: var(--text-tertiary); font-style: italic;"><div style="font-size: 3em; margin-bottom: 10px;"><svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg></div><div>${activeChallengeTypeFilter === 'all' ? 'No rewards yet. Complete a challenge to add your first reward!' : 'No rewards in this category yet.'}</div></div>`;
        return;
    }

    list.innerHTML = items.map((item) => {
        const typeInfo     = challengeTypeLabels[item.type || 'nospend'] || challengeTypeLabels.custom;
        const costStr      = item.cost ? `<span class="reward-cost"><svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg> Rp ${formatRupiah(item.cost)}</span>` : '';
        const pos          = challengeRewards.filter(i => !i._phantom).indexOf(item) + 1;
        const hitMilestone = STREAK_MILESTONES.find(m => m.count === pos);
        const milestoneStr = hitMilestone ? `<span class="reward-milestone">${hitMilestone.icon} ${hitMilestone.label}</span>` : '';
        const linkStr = item.linkedLabel
            ? `<div class="reward-item-tags"><div class="link-badge saving" onclick="openLinkedPage('saving')"><svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg> ${escapeHTML(item.linkedLabel)} <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></div></div>`
            : '';
        const isClaimed  = item.claimed === true;
        const claimedStr = isClaimed ? `<span class="claimed-stamp"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg> Claimed</span>` : '';
        return `
                <div class="reward-item${isClaimed ? ' claimed-item' : ''}">
                    <div class="reward-item-top">
                        <div class="reward-item-chips"><span class="reward-type-chip">${typeInfo.icon} ${typeInfo.label}</span></div>
                        <div class="reward-item-no">#${pos}${milestoneStr}</div>
                    </div>
                    <div class="reward-field">
                        <div class="reward-field-label">Challenge</div>
                        <div class="reward-field-text">${escapeHTML(item.challenge)}</div>
                    </div>
                    <div class="reward-field">
                        <div class="reward-field-label">Reward</div>
                        <div class="reward-field-row">
                            <div class="reward-field-text reward-field-text--strong">${escapeHTML(item.reward)}</div>
                            ${costStr}
                        </div>
                    </div>
                    ${linkStr}
                    <div class="reward-item-meta">
                        <span class="reward-meta-status"><svg class="icon" aria-hidden="true"><use href="#i-party-popper"></use></svg> Completed</span>
                        <span class="reward-meta-dot">·</span>
                        <span class="reward-date">${formatRewardDate(item.date)}</span>
                        ${claimedStr}
                    </div>
                    <div class="reward-item-actions">
                        <button type="button" class="done-btn${isClaimed ? ' claimed' : ''}" onclick="toggleClaimedChallenge(${item.id})">${isClaimed ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg> Done' : 'Mark Done'}</button>
                        <button type="button" class="delete-btn" onclick="deleteChallengeReward(${item.id})"><svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg> Delete</button>
                    </div>
                </div>`;
    }).join('');
}

function deleteChallengeReward(id) {
    moonConfirm('This reward will be permanently removed.', function() {
        challengeRewards = challengeRewards.filter(item => item.id !== id);
        renderChallengeRewards();
        updateBudgetDisplay();
        updateStreakDisplay();
        refreshLinkSelectors();
        refreshAllLinkedRewards();
        saveToLocalStorage();
    }, { danger: true, title: 'Hapus reward ini?', okLabel: 'Hapus' });
}

function toggleClaimedChallenge(id) {
    const item = challengeRewards.find(r => r.id === id);
    if (!item) return;
    item.claimed = !item.claimed;
    renderChallengeRewards();
    saveToLocalStorage();
}

function toggleClaimedPersonal(id) {
    const item = personalRewards.find(r => r.id === id);
    if (!item) return;
    item.claimed = !item.claimed;
    renderPersonalRewards();
    saveToLocalStorage();
}

/* ══════════════════════════════════════════
   🏅 REWARD TIER SYSTEM + 😊 EMOTION TAG
══════════════════════════════════════════ */

// Tier thresholds (Rupiah)
function getRewardTier(cost) {
    const c = parseFloat(cost) || 0;
    if (c === 0)       return { key: 'micro',  label: 'Micro',  icon: '<svg class="icon" aria-hidden="true"><use href="#i-sprout"></use></svg>', desc: 'Gratis / Tanpa biaya' };
    if (c < 10000)     return { key: 'micro',  label: 'Micro',  icon: '<svg class="icon" aria-hidden="true"><use href="#i-sprout"></use></svg>', desc: '< Rp 10.000' };
    if (c < 100000)    return { key: 'small',  label: 'Small',  icon: '<svg class="icon" aria-hidden="true"><use href="#i-star"></use></svg>', desc: 'Rp 10k – 99k' };
    if (c < 500000)    return { key: 'medium', label: 'Medium', icon: '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>', desc: 'Rp 100k – 499k' };
    return               { key: 'big',    label: 'Big',    icon: '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>', desc: '≥ Rp 500.000' };
}

function previewTier(value) {
    const preview = document.getElementById('tierPreview');
    if (!preview) return;
    const tier = getRewardTier(value);
    preview.innerHTML = `<span class="tier-badge tier-${tier.key}">${tier.icon} ${tier.label}</span><span style="font-size:0.75em; color:var(--text-tertiary); margin-left:4px;">${tier.desc}</span>`;
}

// Emotion Tags
const emotionTags = [
    { key: 'joy',      icon: '<svg class="icon" aria-hidden="true"><use href="#i-smile"></use></svg>', label: 'Joy'      },
    { key: 'proud',    icon: '<svg class="icon" aria-hidden="true"><use href="#i-dumbbell"></use></svg>', label: 'Proud'    },
    { key: 'relieved', icon: '<svg class="icon" aria-hidden="true"><use href="#i-wind"></use></svg>', label: 'Relieved' },
    { key: 'grateful', icon: '<svg class="icon" aria-hidden="true"><use href="#i-hand-heart"></use></svg>', label: 'Grateful' },
    { key: 'meh',      icon: '<svg class="icon" aria-hidden="true"><use href="#i-meh"></use></svg>', label: 'Meh'      }
];

let selectedEmotionTag = '';

function selectEmotion(key, el) {
    // Toggle: click same chip to deselect
    if (selectedEmotionTag === key) {
        selectedEmotionTag = '';
        el.classList.remove('selected');
    } else {
        selectedEmotionTag = key;
        document.querySelectorAll('#emotionTagSelector .emotion-chip').forEach(c => c.classList.remove('selected'));
        el.classList.add('selected');
    }
}

/* ── Personal Reward: Achievement Categories & Cost Tracker ── */

let selectedPersonalCategory = 'financial';
let activePersonalCategoryFilter = 'all';

const personalCategoryLabels = {
    financial:   { icon: '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>', label: 'Financial' },
    habit:       { icon: '<svg class="icon" aria-hidden="true"><use href="#i-sprout"></use></svg>', label: 'Habit' },
    mindfulness: { icon: '<svg class="icon" aria-hidden="true"><use href="#i-feather"></use></svg>', label: 'Mindful' },
    goal:        { icon: '<svg class="icon" aria-hidden="true"><use href="#i-target"></use></svg>', label: 'Goal' },
    other:       { icon: '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>', label: 'Other' }
};

function selectPersonalCategory(cat, el) {
    selectedPersonalCategory = cat;
    document.querySelectorAll('#newPersonalCategorySelector .achievement-chip').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
}

function filterPersonalCategory(cat, el) {
    activePersonalCategoryFilter = cat;
    document.querySelectorAll('#personalCategoryFilter .achievement-chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    renderPersonalRewards();
}

/* ══════════════════════════════════════════════
   💭 R1: INSIGHT AKTIF DARI POLA EMOTION
   Kalau 3 reward terakhir emotion-nya konsisten sama,
   tampilkan satu kalimat reflektif — noticing lembut,
   bukan penilaian atau saran untuk berubah.
══════════════════════════════════════════════ */
const EMOTION_PATTERN_NOTES = {
    joy:      'Belakangan ini reward-mu paling sering terasa penuh kegembiraan. Nikmati momen-momen itu.',
    proud:    'Belakangan ini reward-mu paling sering terasa seperti kebanggaan atas diri sendiri. Itu layak diakui.',
    relieved: 'Belakangan ini reward-mu paling sering terasa seperti pelepasan tekanan, bukan sekadar perayaan. Semua itu valid.',
    grateful: 'Belakangan ini reward-mu paling sering diwarnai rasa syukur. Itu cara yang indah untuk merayakan diri.',
    meh:      'Belakangan ini reward-mu paling sering terasa biasa saja. Tidak apa-apa — tidak semua perayaan harus meledak-ledak.'
};

function getEmotionPatternInsight() {
    // Urutkan berdasar id (timestamp) terbaru dulu, ambil 3 teratas
    const sorted = [...personalRewards].sort((a, b) => b.id - a.id);
    const lastThree = sorted.slice(0, 3);

    if (lastThree.length < 3) return null; // data terlalu sedikit untuk pola yang wajar

    const emotions = lastThree.map(r => r.emotion).filter(Boolean);
    if (emotions.length < 3) return null; // ada reward tanpa emotion tag

    const allSame = emotions.every(e => e === emotions[0]);
    if (!allSame) return null;

    return EMOTION_PATTERN_NOTES[emotions[0]] || null;
}

function updateEmotionInsightPanel() {
    const panel = document.getElementById('personalEmotionInsight');
    if (!panel) return;

    const insight = getEmotionPatternInsight();
    if (insight) {
        panel.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg> ' + insight;
        panel.style.display = 'block';
    } else {
        panel.style.display = 'none';
    }
}

function updatePersonalCostTracker() {
    const count = personalRewards.length;
    const total = personalRewards.reduce((sum, r) => sum + (parseFloat(r.cost) || 0), 0);
    const avg   = count > 0 ? total / count : 0;

    // Top emotion
    const emotionCount = {};
    personalRewards.forEach(r => {
        if (r.emotion) emotionCount[r.emotion] = (emotionCount[r.emotion] || 0) + 1;
    });
    const topEmotionKey = Object.keys(emotionCount).sort((a, b) => emotionCount[b] - emotionCount[a])[0];
    const topEmotion    = topEmotionKey ? emotionTags.find(e => e.key === topEmotionKey) : null;

    document.getElementById('personalRewardCount').textContent     = count;
    document.getElementById('personalRewardTotalCost').textContent = 'Rp ' + formatRupiah(total);
    document.getElementById('personalRewardAvgCost').textContent   = 'Rp ' + formatRupiah(Math.round(avg));
    document.getElementById('personalTopEmotion').innerHTML      = topEmotion ? topEmotion.icon + ' ' + topEmotion.label : '—';

    // R1: gentle insight kalau ada pola emotion yang konsisten
    updateEmotionInsightPanel();
}

function addPersonalReward() {
    const reason   = document.getElementById('rewardReason').value.trim().slice(0, 150);
    const reward   = document.getElementById('personalReward').value.trim().slice(0, 100);
    let cost       = parseFloat(document.getElementById('personalRewardCost').value) || 0;
    if (cost < 0) cost = 0;
    if (cost > 999999999) cost = 999999999;
    const linkVal  = getLinkValue('personalLinkedSource');
    if (!reason || !reward) {
        moonAlert('Please fill in both reason and reward fields.', 'warning');
        return;
    }
    const catInfo = personalCategoryLabels[selectedPersonalCategory] || personalCategoryLabels.other;
    const tier    = getRewardTier(cost);
    let linked    = parseLinkValue(linkVal);

    // If user chose "Create New Saving Goal", create it now
    if (linked && linked.type === 'new') {
        const newGoal = createSavingGoalFromLink(reward, cost);
        linked = { type: 'saving', id: newGoal.id, label: newGoal.purpose || `Tujuan Menabung #${savingGoals.length}` };
    }

    personalRewards.push({
        id:          Date.now(),
        date:        new Date().toLocaleDateString('en-US'),
        reason:      reason,
        reward:      reward,
        cost:        cost,
        category:    selectedPersonalCategory,
        catIcon:     catInfo.icon,
        catLabel:    catInfo.label,
        tier:        tier.key,
        emotion:     selectedEmotionTag,
        linkedType:  linked ? linked.type  : null,
        linkedId:    linked ? linked.id    : null,
        linkedLabel: linked ? linked.label : null
    });
    renderPersonalRewards();
    updatePersonalCostTracker();
    saveToLocalStorage();
    refreshLinkSelectors();
    refreshAllLinkedRewards();
    // Auto-fill saving goal if linked to one
    if (linked && linked.type === 'saving') {
        autoFillSavingGoal(linked.id, reward, cost);
    }
    // Reset form
    document.getElementById('rewardReason').value        = '';
    document.getElementById('personalReward').value      = '';
    document.getElementById('personalRewardCost').value  = '';
    document.getElementById('tierPreview').innerHTML      = '';
    resetLinkValue('personalLinkedSource');
    document.getElementById('personalLinkPreview').innerHTML = '';
    document.getElementById('personalLinkPreview').innerHTML = '';
    selectedEmotionTag = '';
    document.querySelectorAll('#emotionTagSelector .emotion-chip').forEach(c => c.classList.remove('selected'));
    moonAlert('Personal reward added. ✨', 'success');
}

function renderPersonalRewards() {
    const list = document.getElementById('personalRewardsList');
    let items = personalRewards;

    if (activePersonalCategoryFilter !== 'all') {
        items = items.filter(i => (i.category || 'other') === activePersonalCategoryFilter);
    }

    if (items.length === 0) {
        list.innerHTML = `<div style="text-align: center; padding: 40px 20px; color: var(--text-tertiary); font-style: italic;"><div style="font-size: 3em; margin-bottom: 10px;"><svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg></div><div>${activePersonalCategoryFilter === 'all' ? 'No personal rewards yet. Add one to celebrate your progress!' : 'No rewards in this category yet.'}</div></div>`;
        return;
    }

    list.innerHTML = items.map(item => {
        const catInfo    = personalCategoryLabels[item.category || 'other'] || personalCategoryLabels.other;
        const tier       = getRewardTier(item.cost);
        const tierKey    = item.tier || tier.key;
        const costStr    = item.cost ? `<span class="reward-cost"><svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg> Rp ${formatRupiah(item.cost)}</span>` : '';
        const emotionObj = item.emotion ? emotionTags.find(e => e.key === item.emotion) : null;
        const emotionStr = emotionObj ? `<span class="emotion-display">${emotionObj.icon} ${emotionObj.label}</span>` : '';
        let linkStr = '';
        if (item.linkedLabel && item.linkedType) {
            const lIcon = item.linkedType === 'saving' ? '<svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>';
            linkStr = `<div class="link-badge ${item.linkedType}" onclick="openLinkedPage('${item.linkedType}')">${lIcon} ${escapeHTML(item.linkedLabel)} <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></div>`;
        }
        const tagsStr    = (linkStr || emotionStr) ? `<div class="reward-item-tags">${linkStr}${emotionStr}</div>` : '';
        const isClaimed  = item.claimed === true;
        const claimedStr = isClaimed ? `<span class="claimed-stamp"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg> Claimed</span>` : '';
        return `
                <div class="reward-item${isClaimed ? ' claimed-item' : ''}">
                    <div class="reward-item-top">
                        <div class="reward-item-chips">
                            <span class="reward-type-chip">${catInfo.icon} ${catInfo.label}</span>
                            <span class="tier-badge tier-${tierKey}">${tier.icon} ${tier.label}</span>
                        </div>
                    </div>
                    <div class="reward-field">
                        <div class="reward-field-label">Reason</div>
                        <div class="reward-field-text">${escapeHTML(item.reason)}</div>
                    </div>
                    <div class="reward-field">
                        <div class="reward-field-label">Reward</div>
                        <div class="reward-field-row">
                            <div class="reward-field-text reward-field-text--strong">${escapeHTML(item.reward)}</div>
                            ${costStr}
                        </div>
                    </div>
                    ${tagsStr}
                    <div class="reward-item-meta">
                        <span class="reward-meta-status"><svg class="icon" aria-hidden="true"><use href="#i-thumbs-up"></use></svg> Celebrated</span>
                        <span class="reward-meta-dot">·</span>
                        <span class="reward-date">${formatRewardDate(item.date)}</span>
                        ${claimedStr}
                    </div>
                    <div class="reward-item-actions">
                        <button type="button" class="done-btn${isClaimed ? ' claimed' : ''}" onclick="toggleClaimedPersonal(${item.id})">${isClaimed ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg> Done' : 'Mark Done'}</button>
                        <button type="button" class="delete-btn" onclick="deletePersonalReward(${item.id})"><svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg> Delete</button>
                    </div>
                </div>`;
    }).join('');
}

function deletePersonalReward(id) {
    moonConfirm('This reward will be permanently removed.', function() {
        personalRewards = personalRewards.filter(item => item.id !== id);
        renderPersonalRewards();
        updatePersonalCostTracker();
        refreshLinkSelectors();
        refreshAllLinkedRewards();
        saveToLocalStorage();
    }, { danger: true, title: 'Hapus reward ini?', okLabel: 'Hapus' });
}

// Annual
