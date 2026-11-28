/* ══════════════════════════════════════════
   📅 ANNUAL OVERVIEW — ENHANCED
══════════════════════════════════════════ */

const MONTH_LABELS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONTH_IDS    = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const MONTH_NAMES  = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// Monthly notes: { year: { monthKey: 'note text' } }
let annualNotes  = JSON.parse(localStorage.getItem('annualNotes'))  || {};
// Annual targets: { year: targetNumber }
let annualTarget = JSON.parse(localStorage.getItem('annualTarget')) || {};

// State for note modal
let _noteYear  = null;
let _noteMonth = null;

// Langkah tahun (‹ ›): memakai jalur yang sama dengan perubahan manual pada input tahun
function stepAnnualYear(delta) {
    const input = document.getElementById('yearInput');
    let y = (parseInt(input.value) || currentYear) + delta;
    if (y < 2000) y = 2000;
    if (y > 2100) y = 2100;
    input.value = y;
    loadAnnualData(y);
}

function initAnnualTable() {
    const body = document.getElementById('annualTableBody');
    body.innerHTML = MONTH_LABELS.map((label, idx) => {
        const mk   = MONTH_IDS[idx];
        const name = MONTH_NAMES[idx];
        return `
                <div class="annual-month" id="annual-row-${mk}" role="listitem">
                    <div class="am-label">
                        <div class="am-month">${label}<span class="am-marker" id="${mk}-in-dot" aria-hidden="true"></span></div>
                        <button type="button" class="note-btn" id="${mk}-note-btn" onclick="openMonthNote('${mk}')" title="Catatan ${label}" aria-label="Catatan ${name}"><svg class="icon" aria-hidden="true"><use href="#i-file-text"></use></svg></button>
                    </div>
                    <div class="am-field am-field--inc">
                        <input type="number" id="${mk}-in" oninput="onAnnualManualEdit('${mk}','in')" placeholder="0" min="0" max="999999999999" step="1000" aria-label="Income ${name}">
                    </div>
                    <div class="am-field am-field--exp">
                        <input type="number" id="${mk}-out" oninput="onAnnualManualEdit('${mk}','out')" placeholder="0" min="0" max="999999999999" step="1000" aria-label="Expense ${name}">
                    </div>
                    <div class="am-sum" id="${mk}-saved">
                        <div class="am-sum-row">
                            <span class="am-sum-label">Saved</span>
                            <span class="am-saved" id="${mk}-saved-text">Rp 0</span>
                            <span id="${mk}-rate" class="rate-chip" style="display:none;"></span>
                        </div>
                        <div class="mini-bar-wrap" id="${mk}-bar" style="display:none;">
                            <div class="mini-bar-income"  id="${mk}-bar-in"  style="width:50%"></div>
                            <div class="mini-bar-expense" id="${mk}-bar-out" style="width:50%"></div>
                        </div>
                    </div>
                </div>`;
    }).join('');
}

function saveAnnualData() {
    const year = document.getElementById('yearInput').value || currentYear;
    const yearData = {};
    MONTH_IDS.forEach(mk => {
        yearData[mk] = {
            income:  document.getElementById(mk + '-in').value  || '',
            expense: document.getElementById(mk + '-out').value || ''
        };
    });
    annualOverview[year] = yearData;
    saveToLocalStorage();
}

function saveAnnualTarget() {
    let year = parseInt(document.getElementById('yearInput').value) || currentYear;
    if (year < 2000) year = 2000;
    if (year > 2100) year = 2100;
    let val  = parseFloat(document.getElementById('annualTargetInput').value) || 0;
    if (val < 0) val = 0;
    if (val > 999999999999) val = 999999999999;
    annualTarget[year] = val;
    localStorage.setItem('annualTarget', JSON.stringify(annualTarget));
    calculateAnnual();
}

function loadAnnualData(year) {
    // Load income/expense
    if (annualOverview[year]) {
        const yd = annualOverview[year];
        MONTH_IDS.forEach(mk => {
            document.getElementById(mk + '-in').value  = yd[mk] ? yd[mk].income  : '';
            document.getElementById(mk + '-out').value = yd[mk] ? yd[mk].expense : '';
        });
    } else {
        MONTH_IDS.forEach(mk => {
            document.getElementById(mk + '-in').value  = '';
            document.getElementById(mk + '-out').value = '';
        });
    }

    // ── Auto-fill empty months from Cash Flow (never overwrites existing data) ──
    const cfMonthly = computeMonthlyFromCashFlow(parseInt(year));
    MONTH_IDS.forEach(mk => {
        const incEl   = document.getElementById(mk + '-in');
        const expEl   = document.getElementById(mk + '-out');
        const isEmpty = (!incEl.value || parseFloat(incEl.value) === 0) &&
                        (!expEl.value || parseFloat(expEl.value) === 0);
        if (isEmpty && (cfMonthly[mk].income > 0 || cfMonthly[mk].expense > 0)) {
            incEl.value = Math.round(cfMonthly[mk].income);
            expEl.value = Math.round(cfMonthly[mk].expense);
            setAnnualSourceMarker(mk, 'cf');
        } else if (!isEmpty) {
            setAnnualSourceMarker(mk, 'manual');
        } else {
            setAnnualSourceMarker(mk, 'empty');
        }
    });
    updateCfSyncStatus(parseInt(year), cfMonthly);

    // Load target
    const target = annualTarget[year] || 0;
    document.getElementById('annualTargetInput').value = target || '';

    // Load notes — refresh note buttons
    refreshNoteButtons(year);

    calculateAnnual();
}

function calculateAnnual() {
    saveAnnualData();

    const year     = parseInt(document.getElementById('yearInput').value) || currentYear;
    const isDark   = document.body.classList.contains('dark-mode');

    // ── Per-month calculation ──
    let totalIncome = 0, totalExpense = 0, totalSaved = 0;
    let positiveMonths = 0, filledMonths = 0;
    let bestVal = -Infinity, worstVal = Infinity;
    let bestMk = null, worstMk = null;

    const monthData = {}; // { mk: { income, expense, saved } }

    MONTH_IDS.forEach(mk => {
        let inc  = parseFloat(document.getElementById(mk + '-in').value)  || 0;
        let exp  = parseFloat(document.getElementById(mk + '-out').value) || 0;
        // Guard: negatif tidak masuk akal untuk income/expense, dan HTML min="0" bisa di-bypass via DevTools
        if (inc < 0) inc = 0;
        if (exp < 0) exp = 0;
        const sav  = inc - exp;
        monthData[mk] = { income: inc, expense: exp, saved: sav };

        if (inc > 0 || exp > 0) {
            filledMonths++;
            if (inc > exp) positiveMonths++;
            if (sav > bestVal)  { bestVal  = sav;  bestMk  = mk; }
            if (sav < worstVal) { worstVal = sav;  worstMk = mk; }
        }

        totalIncome  += inc;
        totalExpense += exp;
        totalSaved   += sav;
    });

    // ── Update each row ──
    const maxVal = Math.max(totalIncome, totalExpense, 1);

    MONTH_IDS.forEach((mk, idx) => {
        const { income, expense, saved } = monthData[mk];
        const row = document.getElementById(`annual-row-${mk}`);

        // Clear highlight classes
        row.classList.remove('row-best', 'row-worst');

        // Saved text
        const savedText = 'Rp ' + formatRupiah(saved);
        const savedTextEl = document.getElementById(mk + '-saved-text');
        savedTextEl.textContent = savedText;

        // Warna lewat kelas — mengikuti tema otomatis lewat CSS
        const savedCell = document.getElementById(mk + '-saved');
        savedCell.classList.toggle('is-pos', saved > 0);
        savedCell.classList.toggle('is-neg', saved < 0);
        row.classList.toggle('is-empty', !(income > 0 || expense > 0));

        // Mini bar — only when has data
        const barWrap = document.getElementById(mk + '-bar');
        if (income > 0 || expense > 0) {
            const total = income + expense || 1;
            const incW  = Math.round((income  / total) * 100);
            const expW  = 100 - incW;
            document.getElementById(mk + '-bar-in').style.width  = incW  + '%';
            document.getElementById(mk + '-bar-out').style.width = expW  + '%';
            barWrap.style.display = 'flex';
        } else {
            barWrap.style.display = 'none';
        }

        // Savings rate chip
        const rateEl = document.getElementById(mk + '-rate');
        if (income > 0) {
            const rate = Math.round((saved / income) * 100);
            rateEl.textContent = rate + '%';
            rateEl.className = 'rate-chip ' +
                (rate >= 20 ? 'rate-high' : rate > 0 ? 'rate-mid' : 'rate-low');
            rateEl.style.display = 'inline-block';
        } else {
            rateEl.style.display = 'none';
        }
    });

    // ── Best / Worst highlight ──
    if (bestMk && bestMk !== worstMk) {
        document.getElementById(`annual-row-${bestMk}`).classList.add('row-best');
    }
    if (worstMk && filledMonths > 1) {
        document.getElementById(`annual-row-${worstMk}`).classList.add('row-worst');
    }

    // ── Totals ──
    const annualIncomeEl  = document.getElementById('annualIncome');
    const annualExpenseEl = document.getElementById('annualExpense');
    const annualSavedEl   = document.getElementById('annualSaved');
    const yearSummaryEl   = document.getElementById('yearSummary');

    const fmt = (n, def='1.1em') => {
        const t = 'Rp ' + formatRupiah(n);
        return t;
    };
    annualIncomeEl.textContent  = 'Rp ' + formatRupiah(totalIncome);
    annualExpenseEl.textContent = 'Rp ' + formatRupiah(totalExpense);
    annualSavedEl.textContent   = 'Rp ' + formatRupiah(totalSaved);
    yearSummaryEl.textContent   = 'Rp ' + formatRupiah(totalSaved);

    annualSavedEl.classList.toggle('is-neg', totalSaved < 0);
    yearSummaryEl.style.color  = totalSaved >= 0 ? 'var(--text-primary)' : '#c9825f';

    // Font-size for yearSummary
    const ylen = yearSummaryEl.textContent.length;
    yearSummaryEl.style.fontSize = ylen > 20 ? '1.3em' : ylen > 15 ? '1.5em' : '1.8em';

    // ── Annual Target progress ──
    const target = annualTarget[year] || 0;
    const pct    = target > 0 ? Math.min(Math.round((totalSaved / target) * 100), 100) : 0;
    document.getElementById('targetProgressFill').style.width = pct + '%';
    if (target > 0) {
        const remaining = target - totalSaved;
        document.getElementById('targetProgressText').textContent =
            `Rp ${formatRupiah(totalSaved)} of Rp ${formatRupiah(target)} · ${pct}% reached`;
        document.getElementById('heroTargetLine').innerHTML =
            remaining > 0
                ? `Rp ${formatRupiah(remaining)} lagi menuju target <svg class="icon" aria-hidden="true"><use href="#i-target"></use></svg>`
                : '<svg class="icon" aria-hidden="true"><use href="#i-party-popper"></use></svg> Annual target reached!';
        document.getElementById('heroTargetLine').style.display = 'block';
    } else {
        document.getElementById('targetProgressText').textContent = 'Set a target to track your progress';
        document.getElementById('heroTargetLine').style.display = 'none';
    }

    // ── Stats grid ──
    // Avg saved/month
    const avgSaved = filledMonths > 0 ? Math.round(totalSaved / filledMonths) : 0;
    document.getElementById('statAvgSaved').textContent = 'Rp ' + formatRupiah(avgSaved);
    document.getElementById('statAvgBasis').textContent =
        filledMonths > 0 ? `from ${filledMonths} active month${filledMonths !== 1 ? 's' : ''}` : '—';

    // Months on track
    document.getElementById('statPositiveMonths').textContent =
        filledMonths > 0 ? `${positiveMonths} / ${filledMonths}` : '—';
    document.getElementById('statPositiveSub').innerHTML =
        filledMonths > 0
            ? (positiveMonths === filledMonths ? 'All months positive! <svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>' : 'months income > expense')
            : 'months income > expense';

    // Year-end projection
    const now = new Date();
    const isCurrentYear = (year === now.getFullYear());
    const monthsLeft = isCurrentYear ? (12 - now.getMonth() - 1) : 0;
    if (filledMonths > 0 && monthsLeft > 0) {
        const projected = totalSaved + (avgSaved * monthsLeft);
        document.getElementById('statProjection').textContent = 'Rp ' + formatRupiah(projected);
        document.getElementById('statProjectionSub').textContent =
            `+${monthsLeft} bln tersisa`;
    } else if (filledMonths === 12 || !isCurrentYear) {
        document.getElementById('statProjection').textContent = 'Rp ' + formatRupiah(totalSaved);
        document.getElementById('statProjectionSub').textContent = 'Data lengkap';
    } else {
        document.getElementById('statProjection').textContent = '—';
        document.getElementById('statProjectionSub').textContent = 'isi minimal 1 bulan';
    }

    // Year-over-year delta
    const prevYear = year - 1;
    if (annualOverview[prevYear]) {
        let prevTotal = 0;
        MONTH_IDS.forEach(mk => {
            const pd = annualOverview[prevYear][mk];
            if (pd) {
                prevTotal += (parseFloat(pd.income) || 0) - (parseFloat(pd.expense) || 0);
            }
        });
        const delta = totalSaved - prevTotal;
        const sign  = delta >= 0 ? '+' : '';
        document.getElementById('statYoY').textContent = sign + 'Rp ' + formatRupiah(delta);
        document.getElementById('statYoY').style.color =
            delta >= 0 ? '#4d8f7c' : '#c9825f';
        document.getElementById('statYoYSub').textContent = `vs ${prevYear}`;
    } else {
        document.getElementById('statYoY').textContent     = '—';
        document.getElementById('statYoY').style.color     = 'var(--text-primary)';
        document.getElementById('statYoYSub').textContent  = `tidak ada data ${year - 1}`;
    }

    updateYearHistory();
}

/* ══════════════════════════════════════════════
   📅 ANNUAL DATA SOURCE MARKERS
   Tracks whether a cell came from:
   'cf'     = auto-filled from Cash Flow
   'manual' = entered/saved manually or via full sync
   'empty'  = no data
══════════════════════════════════════════════ */

// In-memory source map: { mk: 'cf' | 'manual' | 'empty' }
var _annualSourceMap = {};

function setAnnualSourceMarker(mk, source) {
    _annualSourceMap[mk] = source;
    const incEl = document.getElementById(mk + '-in');
    const expEl = document.getElementById(mk + '-out');
    const dot   = document.getElementById(mk + '-in-dot');     // satu penanda per bulan (di samping nama bulan)
    if (!incEl) return;

    [incEl, expEl].forEach(el => {
        if (el) el.classList.remove('annual-cf-auto', 'annual-manual');
    });
    if (dot) { dot.textContent = ''; dot.dataset.src = source; }

    if (source === 'cf') {
        incEl.classList.add('annual-cf-auto');
        if (expEl) expEl.classList.add('annual-cf-auto');
        if (dot) dot.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-refresh-cw"></use></svg>';
    } else if (source === 'manual') {
        incEl.classList.add('annual-manual');
        if (expEl) expEl.classList.add('annual-manual');
        if (dot) dot.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg>';
    }
    // 'empty' = tanpa kelas, tanpa penanda
}

// Called when user types directly into an Annual input
function onAnnualManualEdit(mk, field) {
    setAnnualSourceMarker(mk, 'manual');
    calculateAnnual();
}

/* ══════════════════════════════════════════════
   🔄 AUTO-SYNC: CASH FLOW → ANNUAL OVERVIEW
══════════════════════════════════════════════ */

/**
 * Compute monthly income/expense totals from weeklyCashFlow.
 * Each day is assigned to its actual calendar month — handles weeks that span two months.
 * Returns { jan: {income, expense}, feb: {income, expense}, ... }
 */
function computeMonthlyFromCashFlow(year) {
    const MK = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const result = {};
    MK.forEach(mk => result[mk] = { income: 0, expense: 0 });

    const offsets = ['sun','mon','tue','wed','thu','fri','sat'];

    Object.keys(weeklyCashFlow).forEach(weekKey => {
        // weekKey = "YYYY-MM-DD" (Sunday). Parse as local date to avoid TZ shift.
        const parts  = weekKey.split('-').map(Number);
        const sunday = new Date(parts[0], parts[1] - 1, parts[2]);

        offsets.forEach((day, offset) => {
            const date = new Date(sunday);
            date.setDate(sunday.getDate() + offset);
            if (date.getFullYear() !== year) return;

            const mk      = MK[date.getMonth()];
            const dayData = weeklyCashFlow[weekKey][day];
            if (!dayData) return;

            (dayData.incomeEntries  || []).forEach(e => { result[mk].income  += parseFloat(e.amount) || 0; });
            (dayData.expenseEntries || []).forEach(e => { result[mk].expense += parseFloat(e.amount) || 0; });
        });
    });

    return result;
}

/**
 * Manual full-sync button handler.
 * Prompts user, then overwrites Annual fields for every month that has CF data.
 */
function syncCashFlowToAnnual() {
    const year    = parseInt(document.getElementById('yearInput').value) || currentYear;
    const monthly = computeMonthlyFromCashFlow(year);
    const MK      = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const active  = MK.filter(mk => monthly[mk].income > 0 || monthly[mk].expense > 0);

    if (active.length === 0) {
        moonAlert('Belum ada data Cash Flow untuk tahun ' + year + '.', 'warning');
        return;
    }

    moonConfirm(
        active.length + ' bulan akan di-update dari Cash Flow ' + year + '. Data yang sudah ada akan ditimpa.',
        function() {
            MK.forEach(mk => {
                if (monthly[mk].income > 0 || monthly[mk].expense > 0) {
                    document.getElementById(mk + '-in').value  = Math.round(monthly[mk].income);
                    document.getElementById(mk + '-out').value = Math.round(monthly[mk].expense);
                    setAnnualSourceMarker(mk, 'manual');
                }
            });
            calculateAnnual();          // also saves via saveAnnualData()
            updateCfSyncStatus(year, monthly);
            moonAlert('✅ ' + active.length + ' bulan berhasil di-sync dari Cash Flow!', 'success');
        },
        { title: '<svg class="icon" aria-hidden="true"><use href="#i-refresh-cw"></use></svg> Sinkronkan Cash Flow <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> Annual?', okLabel: 'Sinkron' }
    );
}

/**
 * Update the status badge next to the Sync button.
 */
function updateCfSyncStatus(year, monthly) {
    const el = document.getElementById('cfSyncStatus');
    if (!el) return;
    const MK    = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const count = MK.filter(mk => monthly[mk].income > 0 || monthly[mk].expense > 0).length;
    if (count > 0) {
        el.textContent = count + ' bln tersedia dari Cash Flow';
        el.style.color = '#4d8f7c';
    } else {
        el.textContent = 'Belum ada data Cash Flow';
        el.style.color = 'var(--text-tertiary)';
    }
}

// ── Note functions ──
function refreshNoteButtons(year) {
    const notes = annualNotes[year] || {};
    MONTH_IDS.forEach(mk => {
        const btn = document.getElementById(mk + '-note-btn');
        if (btn) {
            btn.classList.toggle('has-note', !!(notes[mk] && notes[mk].trim()));
            btn.title = (notes[mk] && notes[mk].trim())
                ? `Catatan: ${notes[mk].substring(0, 40)}…`
                : `Add note for ${mk.toUpperCase()}`;
        }
    });
}

function openMonthNote(monthKey) {
    const year = parseInt(document.getElementById('yearInput').value) || currentYear;
    _noteYear  = year;
    _noteMonth = monthKey;
    const idx  = MONTH_IDS.indexOf(monthKey);
    document.getElementById('monthNoteTitle').textContent = 'Catatan ' + MONTH_NAMES[idx] + ' ' + year;
    const existing = (annualNotes[year] || {})[monthKey] || '';
    const ta = document.getElementById('monthNoteText');
    ta.value = existing;
    renderMonthNoteStats(monthKey);
    updateMonthNoteCounter();
    document.getElementById('monthNoteModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(() => ta.focus(), 120);
}

// Ringkasan angka bulan itu sebagai konteks saat menulis catatan
function renderMonthNoteStats(monthKey) {
    const el  = document.getElementById('monthNoteStats');
    const inc = parseFloat((document.getElementById(monthKey + '-in')  || {}).value) || 0;
    const exp = parseFloat((document.getElementById(monthKey + '-out') || {}).value) || 0;
    if (!inc && !exp) { el.innerHTML = ''; el.style.display = 'none'; return; }
    const saved = inc - exp;
    el.style.display = '';
    el.innerHTML =
        `<span class="mn-stat">Income <b class="pos">Rp ${formatRupiah(inc)}</b></span>` +
        `<span class="mn-stat">Expense <b class="neg">Rp ${formatRupiah(exp)}</b></span>` +
        `<span class="mn-stat">Saved <b class="${saved >= 0 ? 'pos' : 'neg'}">Rp ${formatRupiah(saved)}</b></span>`;
}

function updateMonthNoteCounter() {
    const len = document.getElementById('monthNoteText').value.length;
    document.getElementById('monthNoteCount').textContent = len;
    document.getElementById('monthNoteCounter').classList.toggle('is-near', len >= 450);
}

function closeMonthNote() {
    document.getElementById('monthNoteText').blur();
    document.getElementById('monthNoteModal').classList.remove('active');
    document.body.style.overflow = '';
    _noteYear = _noteMonth = null;
}

function saveMonthNote() {
    if (!_noteYear || !_noteMonth) return;
    if (!annualNotes[_noteYear]) annualNotes[_noteYear] = {};
    annualNotes[_noteYear][_noteMonth] = document.getElementById('monthNoteText').value;
    localStorage.setItem('annualNotes', JSON.stringify(annualNotes));
    refreshNoteButtons(_noteYear);
    closeMonthNote();
}

// Bottom sheet: tutup dengan menggeser handle ke bawah, atau tombol Escape
(function initSheetGestures() {
    function bindDrag(modalId, sheetSel, closeFn) {
        const modal = document.getElementById(modalId);
        const sheet = modal && modal.querySelector(sheetSel);
        const grab  = sheet && sheet.querySelector('.sheet-grabber');
        if (!grab) return;
        let startY = 0, dy = 0, t0 = 0, dragging = false;
        grab.addEventListener('touchstart', e => { dragging = true; startY = e.touches[0].clientY; dy = 0; t0 = performance.now(); sheet.style.transition = 'none'; }, { passive: true });
        grab.addEventListener('touchmove',  e => { if (!dragging) return; dy = Math.max(0, e.touches[0].clientY - startY); sheet.style.transform = 'translate3d(0,' + dy + 'px,0)'; }, { passive: true });
        const end = () => {
            if (!dragging) return;
            dragging = false;
            const v = dy / Math.max(1, performance.now() - t0);        // px per ms
            const shouldClose = dy > 90 || (dy > 30 && v > 0.6);
            sheet.style.transition = '';
            sheet.style.transform  = '';                                // animasi lanjut dari posisi terakhir
            if (shouldClose) closeFn();
        };
        grab.addEventListener('touchend', end);
        grab.addEventListener('touchcancel', end);
    }
    bindDrag('monthNoteModal', '.month-note-sheet', () => closeMonthNote());
    bindDrag('reflectionDetailModal', '.reflection-detail-content', () => closeReflectionDetail());
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (document.getElementById('monthNoteModal').classList.contains('active')) closeMonthNote();
        else if (document.getElementById('reflectionDetailModal').classList.contains('active')) closeReflectionDetail();
    });
})();

// Close note modal on overlay click
document.addEventListener('click', function(e) {
    const modal = document.getElementById('monthNoteModal');
    if (modal && e.target === modal) closeMonthNote();
});

function updateWeekHistory() {
    const historyDiv = document.getElementById('weekHistorySummary');
    const weeks = Object.keys(weeklyCashFlow).sort((a, b) => new Date(b) - new Date(a));
    
    if (weeks.length === 0) {
        historyDiv.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--text-tertiary); font-style: italic;">No data yet. Start tracking your weekly finances!</div>';
        return;
    }
    
    historyDiv.innerHTML = weeks.map(weekKey => {
        const weekData = weeklyCashFlow[weekKey];
        const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        let weekIncome = 0, weekExpense = 0;
        
        days.forEach(day => {
            if (weekData[day]) {
                (weekData[day].incomeEntries  || []).forEach(e => weekIncome  += parseFloat(e.amount) || 0);
                (weekData[day].expenseEntries || []).forEach(e => weekExpense += parseFloat(e.amount) || 0);
            }
        });
        
        const weekBalance  = weekIncome - weekExpense;
        const balanceColor = weekBalance >= 0 ? '#4d8f7c' : '#c9825f';
        const heatClass    = weekIncome === 0 && weekExpense === 0 ? ''
                           : weekBalance >= 0 ? 'week-card-positive' : 'week-card-negative';
        
        const sunday   = new Date(weekKey);
        const saturday = new Date(sunday);
        saturday.setDate(sunday.getDate() + 6);
        const options  = { day: 'numeric', month: 'short', year: 'numeric' };
        const dateRange = `${sunday.toLocaleDateString('en-US', options)} - ${saturday.toLocaleDateString('en-US', options)}`;
        const isCurrentWeek = weekKey === currentWeekKey;
        
        return `
                    <div class="${heatClass}" style="padding: 15px; margin-bottom: 10px; background: var(--bg-beige); border-radius: 10px; border: 2px solid ${isCurrentWeek ? '#2A3F54' : 'var(--border-color)'}; ${isCurrentWeek ? 'box-shadow: 0 0 0 2px rgba(42, 63, 84, 0.2);' : ''}">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                            <div style="font-weight: bold; font-size: 1em; color: var(--text-primary);">
                                <svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg> ${dateRange}
                                ${isCurrentWeek ? '<span style="background: #2A3F54; color: white; padding: 2px 8px; border-radius: 10px; font-size: 0.7em; margin-left: 5px;">Current</span>' : ''}
                                ${weekBalance > 0 ? '<span style="color:#4d8f7c; font-size:0.75em; margin-left:5px;"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg></span>' : weekBalance < 0 ? '<span style="color:#c9825f; font-size:0.75em; margin-left:5px;"><svg class="icon" aria-hidden="true"><use href="#i-triangle-alert"></use></svg></span>' : ''}
                            </div>
                            ${!isCurrentWeek ? `<button onclick="loadWeek('${weekKey}')" style="padding: 5px 15px; background: var(--bg-beige-dark); border: none; border-radius: 5px; cursor: pointer; font-family: Georgia; color: var(--text-primary); font-size: 0.85em;">View</button>` : ''}
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; font-size: 0.9em;">
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.85em;">Income</div>
                                <div style="font-weight: bold; color: var(--text-primary); word-break: break-word;">Rp ${formatRupiah(weekIncome)}</div>
                            </div>
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.85em;">Expense</div>
                                <div style="font-weight: bold; color: var(--text-primary); word-break: break-word;">Rp ${formatRupiah(weekExpense)}</div>
                            </div>
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.85em;">Balance</div>
                                <div style="font-weight: bold; color: ${balanceColor}; word-break: break-word;">Rp ${formatRupiah(weekBalance)}</div>
                            </div>
                        </div>
                    </div>
                `;
    }).join('');
}

function loadWeek(weekKey) {
    // Save current week before switching
    if (currentWeekKey && currentWeekKey !== weekKey) {
        saveWeekData();
    }
    
    // Update date picker to selected week's Sunday
    const sunday = new Date(weekKey);
    document.getElementById('weekDate').valueAsDate = sunday;
    
    // Update current week key
    currentWeekKey = weekKey;
    
    // Update week range display
    updateWeekRange();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Fase bulan berdasarkan saving rate — konsisten dengan filosofi Moonbow di Saving Tracker */
function getMoonPhaseForRate(rate) {
    if (rate >= 100) return '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>';
    if (rate >= 75)  return '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waxing-gibbous"></use></svg>';
    if (rate >= 50)  return '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-first-quarter"></use></svg>';
    if (rate >= 25)  return '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-waxing-crescent"></use></svg>';
    if (rate > 0)    return '<svg class="icon" aria-hidden="true"><use href="#i-phase-new"></use></svg>';
    return '<svg class="icon" aria-hidden="true"><use href="#i-cloud"></use></svg>'; // 0% atau minus — belum ada cahaya untuk fase bulan
}

function updateYearHistory() {
    const historyDiv = document.getElementById('yearHistorySummary');
    const years = Object.keys(annualOverview).sort((a, b) => b - a); // Sort descending
    
    if (years.length === 0) {
        historyDiv.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--text-tertiary); font-style: italic;">Belum ada data. Mulai catat keuanganmu di Cash Flow!</div>';
        return;
    }
    
    historyDiv.innerHTML = years.map(year => {
        const yearData = annualOverview[year];
        const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        let yearIncome = 0, yearExpense = 0;
        
        months.forEach(month => {
            yearIncome += parseFloat(yearData[month]?.income) || 0;
            yearExpense += parseFloat(yearData[month]?.expense) || 0;
        });
        
        const yearSaved = yearIncome - yearExpense;
        const savedColor = yearSaved >= 0 ? '#4d8f7c' : '#c9825f';

        // Saving rate — persentase dari income yang berhasil tersisa
        const saveRate = yearIncome > 0 ? Math.round((yearSaved / yearIncome) * 100) : 0;
        const saveRatePct = Math.max(0, Math.min(saveRate, 100)); // clamp untuk lebar progress bar
        const moonPhase = getMoonPhaseForRate(saveRate);
        
        // Check if this is current year
        const isCurrentYear = year == (document.getElementById('yearInput').value || currentYear);

        return `
                    <div style="padding: 16px; margin-bottom: 10px; background: var(--bg-beige); border-radius: 12px; border: 2px solid var(--border-color); ${isCurrentYear ? 'box-shadow: 0 0 10px rgba(222,203,180,0.25); border-color:#d4af37;' : ''}">
                        <!-- Baris 1: Tahun + badge fase bulan -->
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
                            <span style="font-weight:bold; font-size:1.1em; color:var(--text-primary);"><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg> ${year}</span>
                            ${isCurrentYear ? '<span style="background: linear-gradient(135deg, #2A3F54, #1E2A38); color: white; padding: 3px 10px; border-radius: 10px; font-size: 0.68em;">Tahun Ini</span>' : ''}
                            ${yearIncome > 0 ? `<span style="background: ${saveRate >= 0 ? 'rgba(212,175,55,0.15)' : 'rgba(201,130,95,0.15)'}; color: ${saveRate >= 0 ? '#b8962e' : '#c9825f'}; padding: 3px 9px; border-radius: 10px; font-size: 0.7em; font-weight:bold; display:inline-flex; align-items:center; gap:4px;">${moonPhase} ${saveRate}%</span>` : ''}
                        </div>

                        ${yearIncome > 0 ? `
                        <div style="height:6px; background:var(--bg-beige-darker); border-radius:3px; overflow:hidden; margin-bottom:14px;">
                            <div style="height:100%; width:${saveRatePct}%; background:linear-gradient(90deg, #2A3F54, #d4af37); border-radius:3px; transition:width 0.5s ease;"></div>
                        </div>` : '<div style="margin-bottom:8px;"></div>'}

                        <!-- Rincian: label di atas, angka di bawah — agar nominal besar punya ruang penuh -->
                        <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:12px;">
                            <div style="padding:10px 12px; background:var(--bg-white); border-radius:8px; border:1.5px solid var(--border-color);">
                                <div style="font-size:0.72em; color:var(--text-secondary); margin-bottom:3px;">Pemasukan</div>
                                <div style="font-size:1.02em; font-weight:bold; color:var(--text-primary);">Rp ${formatRupiah(yearIncome)}</div>
                            </div>
                            <div style="padding:10px 12px; background:var(--bg-white); border-radius:8px; border:1.5px solid var(--border-color);">
                                <div style="font-size:0.72em; color:var(--text-secondary); margin-bottom:3px;">Pengeluaran</div>
                                <div style="font-size:1.02em; font-weight:bold; color:var(--text-primary);">Rp ${formatRupiah(yearExpense)}</div>
                            </div>
                            <div style="padding:10px 12px; background:var(--bg-white); border-radius:8px; border:1.5px solid var(--border-color);">
                                <div style="font-size:0.72em; color:var(--text-secondary); margin-bottom:3px;">Tersimpan</div>
                                <div style="font-size:1.02em; font-weight:bold; color:${savedColor};">Rp ${formatRupiah(yearSaved)}</div>
                            </div>
                        </div>

                        <!-- Baris aksi: Riwayat bulanan + Lihat + Hapus -->
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button onclick="openYearDetailModal(${year})" class="year-history-btn" style="display:flex; align-items:center; gap:5px;"><svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg> Riwayat Bulanan</button>
                            ${!isCurrentYear ? `<button onclick="loadYear(${year})" class="year-history-btn">Lihat</button>` : ''}
                            <button onclick="deleteYear(${year})" class="year-history-btn danger" style="margin-left:auto;"><svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg></button>
                        </div>
                    </div>
                `;
    }).join('');
}

/** Modal breakdown 12 bulan untuk satu tahun — "riwayat" di balik total tahunan */
function openYearDetailModal(year) {
    const yearData = annualOverview[year] || {};
    const MK    = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const MNAME = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

    let rows = '';
    MK.forEach((mk, i) => {
        const inc = parseFloat((yearData[mk] || {}).income)  || 0;
        const exp = parseFloat((yearData[mk] || {}).expense) || 0;
        if (inc === 0 && exp === 0) return; // lewati bulan yang belum ada data
        const saved = inc - exp;
        const rate  = inc > 0 ? Math.round((saved / inc) * 100) : 0;
        const phase = getMoonPhaseForRate(rate);
        const color = saved >= 0 ? '#4d8f7c' : '#c9825f';
        rows += `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 12px; border-bottom:1px solid var(--border-color);">
                        <span style="font-size:0.85em; color:var(--text-primary); font-weight:bold; min-width:38px;">${phase} ${MNAME[i]}</span>
                        <span style="font-size:0.78em; color:var(--text-secondary); flex:1; text-align:right;">Rp ${formatRupiah(inc)}</span>
                        <span style="font-size:0.78em; color:var(--text-secondary); flex:1; text-align:right;">Rp ${formatRupiah(exp)}</span>
                        <span style="font-size:0.78em; color:${color}; font-weight:bold; flex:1; text-align:right;">Rp ${formatRupiah(saved)}</span>
                    </div>`;
    });

    if (!rows) {
        rows = '<div style="padding:20px; text-align:center; color:var(--text-tertiary); font-style:italic; font-size:0.85em;">Belum ada data bulanan untuk tahun ini.</div>';
    }

    const header = `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:0 12px 8px; font-size:0.68em; color:var(--text-tertiary); text-transform:uppercase; letter-spacing:0.4px; border-bottom:2px solid var(--border-color);">
                    <span style="min-width:38px;">Bulan</span>
                    <span style="flex:1; text-align:right;">Masuk</span>
                    <span style="flex:1; text-align:right;">Keluar</span>
                    <span style="flex:1; text-align:right;">Simpan</span>
                </div>`;

    document.getElementById('yearDetailTitle').innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg> Riwayat Bulanan ' + year;
    document.getElementById('yearDetailBody').innerHTML = header + rows;
    document.getElementById('yearDetailOverlay').classList.add('active');
}

function closeYearDetailModal() {
    document.getElementById('yearDetailOverlay').classList.remove('active');
}

function closeYearDetailOnOverlay(e) {
    if (e.target.id === 'yearDetailOverlay') closeYearDetailModal();
}

function deleteYear(year) {
    moonConfirm(`Seluruh data untuk tahun ${year} akan dihapus permanen.`, function() {
        delete annualOverview[year];
        saveToLocalStorage();
        const currentDisplayedYear = document.getElementById('yearInput').value || currentYear;
        if (year == currentDisplayedYear) {
            const remainingYears = Object.keys(annualOverview).sort((a, b) => b - a);
            const newYear = remainingYears.length > 0 ? remainingYears[0] : new Date().getFullYear();
            document.getElementById('yearInput').value = newYear;
            loadAnnualData(newYear);
        } else {
            updateYearHistory();
        }
        moonAlert(`Data tahun ${year} telah dihapus.`, 'success');
    }, { danger: true, title: `Hapus data tahun ${year}?`, okLabel: 'Hapus' });
}

function loadYear(year) {
    document.getElementById('yearInput').value = year;
    loadAnnualData(year);
    window.scrollTo(0, 0);
}

// Burger Menu & Sidebar Functions
// Satu pintu untuk buka/tutup: idempoten (aman bila terpanggil dua kali, mis. tap overlay + timer
// navigasi), dan sekaligus mengunci scroll halaman di belakang selama menu terbuka.
function setSidebarOpen(open) {
    const sidebar = document.getElementById('sidebar');
    if (sidebar.classList.contains('active') === open) return;
    sidebar.classList.toggle('active', open);
    document.querySelector('.sidebar-overlay').classList.toggle('active', open);
    document.querySelector('.burger-menu').classList.toggle('active', open);
    document.body.classList.toggle('sidebar-open', open);
}

function toggleSidebar() {
    setSidebarOpen(!document.getElementById('sidebar').classList.contains('active'));
}

function closeSidebar() {
    setSidebarOpen(false);
}

function navigateToPage(pageName) {
    const tappedItem = (typeof event !== 'undefined' && event && event.target) ? event.target.closest('.sidebar-item') : null;

    // Update sidebar active state + trigger glow feedback immediately
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
    });
    if (tappedItem) tappedItem.classList.add('active');

    // Small delay so the tap glow/shimmer is visible before sidebar closes
    setTimeout(() => {
        closeSidebar();
        // Biarkan frame pertama animasi tutup ter-commit dulu, baru ganti halaman —
        // supaya kerja berat pergantian halaman tidak menunda awal animasi.
        requestAnimationFrame(() => requestAnimationFrame(() => showPage(pageName)));
    }, 180);
}

// Navigation
function showPage(pageName) {
    // Remove active and animation classes from all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
        page.classList.remove('page-slide-in');
    });
    
    // Remove active from all tabs
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    
    // Activate new page with animation
    const newPage = document.getElementById(pageName);
    newPage.classList.add('active');
    
    // Small delay to trigger animation after display
    setTimeout(() => {
        newPage.classList.add('page-slide-in');
    }, 10);

    // Real-time refresh hooks per page
    if (pageName === 'moodboard') {
        populateBigGoalSelect(); // re-reads savingGoals from memory <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> always fresh
        if (typeof vgRefreshTiles === 'function') vgRefreshTiles(); // Visual Goals: nama/harga/progres di tile ikut yang terbaru
    }
    if (pageName === 'welcome') {
        renderOnboardChecklist(); // re-check completion status setiap kali Welcome dibuka
    }
    updatePageHint(pageName); // sinkronkan konten hint reflektif dengan halaman aktif
    
    // Activate tab (only if called from tab click, not sidebar)
    if (typeof event !== 'undefined' && event.target) {
        event.target.classList.add('active');
    }
    
    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
