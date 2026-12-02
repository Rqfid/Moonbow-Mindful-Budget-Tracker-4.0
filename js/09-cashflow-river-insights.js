/* ══════════════════════════════════════════════
   🌊 CASH FLOW "RIVER" VIEW
   Visualisasi income/expense mingguan sebagai kurva
   halus mengalir — bukan grafik batang yang kaku.
   Dibangun dengan Canvas 2D + kurva Bezier, ringan
   dan tetap single-file.
══════════════════════════════════════════════ */
let cfCurrentView = 'table';

function switchCfView(view) {
    cfCurrentView = view;
    const tableWrap  = document.getElementById('cfTableWrap');
    const riverWrap  = document.getElementById('cfRiverWrap');
    const tableBtn   = document.getElementById('cfViewTableBtn');
    const riverBtn   = document.getElementById('cfViewRiverBtn');

    if (view === 'river') {
        tableWrap.style.display = 'none';
        riverWrap.classList.add('active');
        tableBtn.classList.remove('active');
        riverBtn.classList.add('active');
        drawRiverFlow();
    } else {
        tableWrap.style.display = 'block';
        riverWrap.classList.remove('active');
        tableBtn.classList.add('active');
        riverBtn.classList.remove('active');
    }
}

/**
 * Menggambar kurva aliran income/expense mingguan di atas Canvas 2D.
 * weekData: { sun: {income, expense}, mon: {...}, ... } — persis format dayStats dari calculateTotal()
 */
function drawRiverFlow(weekData) {
    const canvas = document.getElementById('cfRiverCanvas');
    if (!canvas) return;

    // Kalau tidak dikirim, hitung ulang dari DOM (dipakai saat toggle ke River View)
    if (!weekData) weekData = _collectWeekDataForRiver();

    const days = ['sun','mon','tue','wed','thu','fri','sat'];
    const hasAnyData = days.some(d => (weekData[d].income > 0 || weekData[d].expense > 0));

    const wrap = canvas.parentElement;
    let emptyMsg = wrap.querySelector('.cf-river-empty');
    if (!hasAnyData) {
        canvas.style.display = 'none';
        document.querySelector('.cf-river-legend').style.display = 'none';
        if (!emptyMsg) {
            emptyMsg = document.createElement('div');
            emptyMsg.className = 'cf-river-empty';
            emptyMsg.innerHTML = 'Belum ada aliran untuk minggu ini. Mulai catat di Table View, dan sungainya akan mengalir di sini. <svg class="icon" aria-hidden="true"><use href="#i-waves"></use></svg>';
            wrap.appendChild(emptyMsg);
        }
        return;
    }
    canvas.style.display = 'block';
    document.querySelector('.cf-river-legend').style.display = 'flex';
    if (emptyMsg) emptyMsg.remove();

    // Setup canvas dengan devicePixelRatio agar tajam di layar retina/HP
    const dpr = window.devicePixelRatio || 1;
    const cssWidth  = canvas.clientWidth || wrap.clientWidth;
    const cssHeight = 180;
    canvas.width  = cssWidth  * dpr;
    canvas.height = cssHeight * dpr;
    canvas.style.height = cssHeight + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const isDark = document.body.classList.contains('dark-mode');
    const gridColor  = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    const zeroColor  = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)';
    const incomeColor  = '#4db6ac';
    const expenseColor = '#d4756b';

    const padX = 24, padY = 20;
    const plotW = cssWidth - padX * 2;
    const plotH = cssHeight - padY * 2;
    const stepX = plotW / (days.length - 1);

    // Cari nilai maksimum untuk skala vertikal (income & expense sama-sama diukur dari garis tengah)
    let maxVal = 1;
    days.forEach(d => {
        maxVal = Math.max(maxVal, weekData[d].income, weekData[d].expense);
    });

    const midY = padY + plotH / 2;
    const scaleY = (plotH / 2) / maxVal;

    // ── Garis tengah (baseline / "permukaan sungai") ──
    ctx.strokeStyle = zeroColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, midY);
    ctx.lineTo(padX + plotW, midY);
    ctx.stroke();

    // ── Garis grid horizontal halus ──
    ctx.strokeStyle = gridColor;
    ctx.beginPath();
    ctx.moveTo(padX, padY);
    ctx.lineTo(padX + plotW, padY);
    ctx.moveTo(padX, padY + plotH);
    ctx.lineTo(padX + plotW, padY + plotH);
    ctx.stroke();

    // Hitung titik-titik: income naik ke atas dari midY, expense turun ke bawah dari midY
    const incomePoints  = days.map((d, i) => ({ x: padX + i * stepX, y: midY - weekData[d].income  * scaleY }));
    const expensePoints = days.map((d, i) => ({ x: padX + i * stepX, y: midY + weekData[d].expense * scaleY }));

    drawSmoothRiverPath(ctx, incomePoints, incomeColor, midY, true);
    drawSmoothRiverPath(ctx, expensePoints, expenseColor, midY, false);

    // ── Label hari kecil di bawah ──
    const DAY_LABELS = { sun:'Min', mon:'Sen', tue:'Sel', wed:'Rab', thu:'Kam', fri:'Jum', sat:'Sab' };
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.45)';
    ctx.font = '10px Georgia, serif';
    ctx.textAlign = 'center';
    days.forEach((d, i) => {
        ctx.fillText(DAY_LABELS[d], padX + i * stepX, cssHeight - 4);
    });
}

/** Gambar satu kurva Bezier halus melalui titik-titik harian, dengan area terisi lembut menuju baseline */
function drawSmoothRiverPath(ctx, points, color, baselineY, isIncome) {
    if (points.length < 2) return;

    // ── Area terisi (gradient lembut dari garis ke baseline) ──
    ctx.beginPath();
    ctx.moveTo(points[0].x, baselineY);
    ctx.lineTo(points[0].x, points[0].y);
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i], p1 = points[i + 1];
        const cx = (p0.x + p1.x) / 2;
        ctx.bezierCurveTo(cx, p0.y, cx, p1.y, p1.x, p1.y);
    }
    ctx.lineTo(points[points.length - 1].x, baselineY);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, isIncome ? points[0].y : baselineY, 0, isIncome ? baselineY : points[0].y);
    grad.addColorStop(0, color + '33'); // ~20% opacity di tepi garis
    grad.addColorStop(1, color + '05'); // hampir transparan dekat baseline
    ctx.fillStyle = grad;
    ctx.fill();

    // ── Garis kurva utama ──
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i], p1 = points[i + 1];
        const cx = (p0.x + p1.x) / 2;
        ctx.bezierCurveTo(cx, p0.y, cx, p1.y, p1.x, p1.y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // ── Titik kecil di tiap hari yang punya data ──
    points.forEach(p => {
        if (Math.abs(p.y - baselineY) < 1) return; // skip hari kosong, tidak perlu titik
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.strokeStyle = document.body.classList.contains('dark-mode') ? '#1e2a3a' : '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    });
}

/** Ambil data income/expense harian langsung dari DOM — dipakai saat pindah ke River View */
function _collectWeekDataForRiver() {
    const days = ['sun','mon','tue','wed','thu','fri','sat'];
    const data = {};
    days.forEach(day => {
        const inEl  = document.getElementById(day + '-in');
        const outEl = document.getElementById(day + '-out');
        data[day] = {
            income:  parseFloat(inEl?.dataset.numericValue)  || 0,
            expense: parseFloat(outEl?.dataset.numericValue) || 0
        };
    });
    return data;
}

function calculateTotal() {
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const DAY_NAMES = { sun:'Sunday', mon:'Monday', tue:'Tuesday', wed:'Wednesday', thu:'Thursday', fri:'Friday', sat:'Saturday' };
    let totalIn = 0, totalOut = 0;

    // Per-day stats for insights
    const dayStats = {};
    days.forEach(day => {
        const inEl  = document.getElementById(day + '-in');
        const outEl = document.getElementById(day + '-out');
        const inc   = parseFloat(inEl.dataset.numericValue)  || 0;
        const exp   = parseFloat(outEl.dataset.numericValue) || 0;
        dayStats[day] = { income: inc, expense: exp, mood: getMoodValue(day) };
        totalIn  += inc;
        totalOut += exp;
    });

    const balance = totalIn - totalOut;

    // ── Main totals ──
    const incomeText  = 'Rp ' + formatRupiah(totalIn);
    const expenseText = 'Rp ' + formatRupiah(totalOut);
    const balanceText = 'Rp ' + formatRupiah(balance);
    const incomeEl    = document.getElementById('totalIncome');
    const expenseEl   = document.getElementById('totalExpense');
    const balanceEl   = document.getElementById('balance');
    incomeEl.textContent  = incomeText;
    expenseEl.textContent = expenseText;
    balanceEl.textContent = balanceText;
    [{ el: incomeEl, text: incomeText }, { el: expenseEl, text: expenseText }, { el: balanceEl, text: balanceText }]
        .forEach(item => {
            item.el.style.fontSize = item.text.length > 20 ? '0.85em' : item.text.length > 15 ? '0.95em' : '1.1em';
        });
    balanceEl.style.color = balance >= 0 ? '#4d8f7c' : '#c9825f';

    // ── Quick Balance Banner ──
    const banner   = document.getElementById('cfBalanceBanner');
    const bannerTx = document.getElementById('cfBannerText');
    const bannerRt = document.getElementById('cfBannerRate');
    if (totalIn > 0 || totalOut > 0) {
        const rate = totalIn > 0 ? Math.round((balance / totalIn) * 100) : 0;
        bannerTx.innerHTML = `<span class="cf-banner-label"><svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg> This week</span><span class="cf-banner-amt">${balance >= 0 ? '+' : ''}Rp ${formatRupiah(balance)}</span>`;
        bannerRt.textContent = `${rate}% savings rate`;
        banner.className = 'cf-balance-banner ' + (balance >= 0 ? 'positive' : 'negative');
    } else {
        bannerTx.innerHTML = '<span class="cf-banner-label"><svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg> This week</span><span class="cf-banner-amt muted">no data yet</span>';
        bannerRt.textContent = '';
        banner.className = 'cf-balance-banner neutral';
    }

    // ── Weekly Budget ──
    updateBudgetBar(totalOut);

    // ── Weekly Summary Panel ──
    const activeDays = days.filter(d => dayStats[d].expense > 0 || dayStats[d].income > 0);
    const panel = document.getElementById('cfSummaryPanel');
    if (activeDays.length > 0) {
        panel.style.display = 'block';
        // Highest expense day
        const highDay = days.reduce((best, d) => dayStats[d].expense > dayStats[best].expense ? d : best, days[0]);
        // Lowest expense day (among active days)
        const lowDay  = activeDays.reduce((best, d) => dayStats[d].expense < dayStats[best].expense ? d : best, activeDays[0]);
        const avgExp  = totalOut / activeDays.length;
        const rate    = totalIn > 0 ? Math.round((balance / totalIn) * 100) : 0;

        document.getElementById('cfSumHighDay').textContent = DAY_NAMES[highDay];
        document.getElementById('cfSumHighAmt').textContent = 'Rp ' + formatRupiah(dayStats[highDay].expense);
        document.getElementById('cfSumLowDay').textContent  = DAY_NAMES[lowDay];
        document.getElementById('cfSumLowAmt').textContent  = 'Rp ' + formatRupiah(dayStats[lowDay].expense);
        document.getElementById('cfSumAvgDay').textContent  = 'Rp ' + formatRupiah(Math.round(avgExp));
        document.getElementById('cfSumActiveDays').textContent = activeDays.length + ' hari aktif';
        const rateEl = document.getElementById('cfSumRate');
        rateEl.textContent = rate + '%';
        rateEl.style.color = rate >= 20 ? '#4d8f7c' : rate > 0 ? '#d4af37' : '#c9825f';
        document.getElementById('cfSumRateSub').innerHTML = rate >= 20 ? 'Great going! <svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>' : rate > 0 ? 'Room to grow' : 'Deficit this week';
    } else {
        panel.style.display = 'none';
    }

    // ── Category Breakdown ──
    updateCategoryBreakdown();

    // ── Mood × Money Insight ──
    updateMoodInsight(dayStats, DAY_NAMES);

    // ── P5: Values Compass × Pengeluaran ──
    updateValuesInsight();

    // ── Running Monthly Total ──
    updateMonthlyStrip();

    // ── River View: update live kalau sedang aktif dilihat ──
    if (cfCurrentView === 'river') drawRiverFlow(dayStats);
}

/* ── Weekly Budget Target ── */
let weekBudgets = JSON.parse(localStorage.getItem('weekBudgets')) || {};

function saveWeekBudget() {
    let val = parseFloat(document.getElementById('weekBudgetInput').value) || 0;
    if (val < 0) val = 0;
    if (val > 999999999) val = 999999999;
    if (currentWeekKey) {
        weekBudgets[currentWeekKey] = val;
        localStorage.setItem('weekBudgets', JSON.stringify(weekBudgets));
    }
    // Recalculate from current totalExpense DOM
    const totalOut = parseFloat(document.getElementById('totalExpense').textContent.replace(/[^\d]/g,'')) || 0;
    updateBudgetBar(totalOut);
}

function updateBudgetBar(totalOut) {
    const budget  = currentWeekKey ? (weekBudgets[currentWeekKey] || 0) : 0;
    const fill    = document.getElementById('cfBudgetFill');
    const text    = document.getElementById('cfBudgetText');
    if (budget <= 0) {
        fill.style.width = '0%';
        fill.className   = 'cf-budget-bar-fill';
        text.textContent = 'Set a weekly budget to track your spending';
        return;
    }
    const pct = Math.min(Math.round((totalOut / budget) * 100), 100);
    fill.style.width = pct + '%';
    fill.className   = 'cf-budget-bar-fill' + (pct >= 100 ? ' over' : pct >= 80 ? ' warn' : '');
    const remaining  = budget - totalOut;
    if (remaining >= 0) {
        text.textContent = `Rp ${formatRupiah(totalOut)} of Rp ${formatRupiah(budget)} · ${pct}% used · Rp ${formatRupiah(remaining)} remaining`;
    } else {
        text.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-triangle-alert"></use></svg> Melewati budget sebesar Rp ${formatRupiah(Math.abs(remaining))}!`;
        text.style.color = '#c9825f';
        return;
    }
    text.style.color = '';
}

function loadWeekBudget() {
    const budget = currentWeekKey ? (weekBudgets[currentWeekKey] || 0) : 0;
    document.getElementById('weekBudgetInput').value = budget || '';
}

/* ── Week Goal Pinning ── */
let weekGoals = JSON.parse(localStorage.getItem('weekGoals')) || {};

function saveWeekGoal() {
    const val = document.getElementById('weekGoalInput').value;
    if (currentWeekKey) {
        weekGoals[currentWeekKey] = val;
        localStorage.setItem('weekGoals', JSON.stringify(weekGoals));
    }
}

function loadWeekGoal() {
    const goal = currentWeekKey ? (weekGoals[currentWeekKey] || '') : '';
    document.getElementById('weekGoalInput').value = goal;
}

/* ── Category Breakdown ── */
function updateCategoryBreakdown() {
    const days     = ['sun','mon','tue','wed','thu','fri','sat'];
    const catPanel = document.getElementById('cfCatPanel');
    const catList  = document.getElementById('cfCatList');
    const catGroups = {}; // key <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> { emoji, displayName, badge, total, items: [{name, amount, day}] }
    const DAY_LABELS = { sun:'Min', mon:'Sen', tue:'Sel', wed:'Rab', thu:'Kam', fri:'Jum', sat:'Sab' };

    days.forEach(day => {
        (window.cashflowEntries[day]?.expense || []).forEach(e => {
            let key, emoji, displayName, badge = '';
            const amt = parseFloat(e.amount) || 0;

            if (e.categoryName && e.categoryName !== 'Custom...') {
                emoji = e.categoryEmoji || '<svg class="icon" aria-hidden="true"><use href="#i-tag"></use></svg>';
                // Entry dari sync Spend With Intention berformat "Nama — Kategori (Need/Want)"
                // Pisahkan jadi nama item + badge, alih-alih string panjang mentah
                const introMatch = e.categoryName.match(/^(.+?)\s*—\s*(.+?)\s*\((Need|Want)\)$/);
                if (introMatch) {
                    displayName = introMatch[1].trim();
                    badge = introMatch[2].trim() + ' · ' + (introMatch[3] === 'Need' ? 'Kebutuhan' : 'Keinginan');
                    key = emoji + '::' + introMatch[2].trim(); // kelompokkan per kategori asal, bukan per nama barang
                } else {
                    displayName = e.categoryName;
                    key = emoji + '::' + e.categoryName;
                }
            } else if (!e.categoryName || e.categoryName === '') {
                emoji = '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>';
                displayName = 'Casual';
                key = '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>::Casual';
            } else {
                return;
            }

            if (!catGroups[key]) {
                catGroups[key] = { emoji, displayName, total: 0, items: [] };
            }
            catGroups[key].total += amt;
            catGroups[key].items.push({
                name: displayName,
                amount: amt,
                day: DAY_LABELS[day],
                badge
            });
        });
    });

    const entries = Object.values(catGroups).sort((a, b) => b.total - a.total);
    if (entries.length === 0) { catPanel.style.display = 'none'; return; }

    catPanel.style.display = 'block';
    const maxVal = entries[0].total || 1;
    const totalExpenseText = document.getElementById('totalExpense').textContent;
    const totalExpenseNum = totalExpenseText !== 'Rp 0'
        ? (parseFloat(totalExpenseText.replace(/[^\d]/g,'')) || 1) : 1;

    catList.innerHTML = entries.map((group, idx) => {
        const pct = Math.round((group.total / maxVal) * 100);
        const pctOfTotal = totalExpenseText !== 'Rp 0' ? Math.round((group.total / totalExpenseNum) * 100) : 0;

        // Badge ringkas: kalau semua item di kategori ini punya badge sama, tampilkan sekali di judul
        const uniqueBadges = [...new Set(group.items.map(i => i.badge).filter(Boolean))];
        const headerBadge = uniqueBadges.length === 1
            ? `<div class="cf-cat-badges"><span class="cf-cat-badge">${escapeHTML(uniqueBadges[0])}</span></div>`
            : (group.items.length > 1 ? `<div class="cf-cat-badges"><span class="cf-cat-badge">${group.items.length} transaksi</span></div>` : '');

        const detailRows = group.items.map(item => `
                    <div class="cf-cat-detail-item">
                        <span class="cf-cat-detail-name">${escapeHTML(item.name)} <span style="opacity:0.6;">· ${item.day}</span></span>
                        <span class="cf-cat-detail-amt">Rp ${formatRupiah(item.amount)}</span>
                    </div>`).join('');

        return `
                <div class="cf-cat-row" id="cfCatRow${idx}" onclick="toggleCatDetail(${idx})">
                    <div class="cf-cat-name-row">
                        <div class="cf-cat-name">${group.emoji} ${escapeHTML(group.displayName)}${headerBadge}</div>
                        <span class="cf-cat-chevron"><svg class="icon" aria-hidden="true"><use href="#i-chevron-down"></use></svg></span>
                    </div>
                    <div class="cf-cat-bottom-row">
                        <div class="cf-cat-bar"><div class="cf-cat-fill" style="width:${pct}%"></div></div>
                        <div class="cf-cat-amt">Rp ${formatRupiah(group.total)} <span style="color:var(--text-tertiary); font-weight:normal;">(${pctOfTotal}%)</span></div>
                    </div>
                    <div class="cf-cat-detail">${detailRows}</div>
                </div>`;
    }).join('');
}

function toggleCatDetail(idx) {
    const row = document.getElementById('cfCatRow' + idx);
    if (row) row.classList.toggle('expanded');
}

/* ══════════════════════════════════════════════
   🧭 P5: VALUES COMPASS × PENGELUARAN
   Cross-check kategori pengeluaran terbesar minggu
   ini dengan values yang dipilih user di Moodboard.
   Bukan judgment — hanya noticing yang lembut.
══════════════════════════════════════════════ */

// Pemetaan kategori Cash Flow → values yang paling relevan.
// Satu kategori bisa selaras dengan lebih dari satu value.
const CATEGORY_VALUE_MAP = {
    food:          ['family', 'simplicity'],
    transport:     ['freedom', 'adventure'],
    housing:       ['security', 'family'],
    utilities:     ['security', 'simplicity'],
    shopping:      ['creativity'],
    entertainment: ['adventure', 'creativity'],
    health:        ['security', 'growth'],
    education:     ['growth', 'impact'],
    fashion:       ['creativity'],
    travel:        ['adventure', 'freedom'],
    pets:          ['family'],
    gifts:         ['family', 'impact'],
    debt:          ['security'],
    subscription:  ['creativity', 'simplicity'],
    other:         []
};

function updateValuesInsight() {
    const panel = document.getElementById('cfValuesInsight');
    const ct    = document.getElementById('cfValuesInsightContent');
    if (!panel || !ct) return;

    // Tidak ada values yang dipilih user → sembunyikan panel, tidak menebak apapun
    if (!mbValues || mbValues.length === 0) { panel.style.display = 'none'; return; }

    const days = ['sun','mon','tue','wed','thu','fri','sat'];
    const catTotals = {}; // baseKey <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> { amount, name, emoji }
    days.forEach(day => {
        (window.cashflowEntries[day]?.expense || []).forEach(e => {
            if (!e.category) return;
            // e.category bisa berupa "shopping" biasa, atau "shopping - Want" dari sync Intention
            const baseKey = e.category.split(' - ')[0].trim();
            if (!catTotals[baseKey]) {
                // Simpan nama & emoji ASLI dari entry ini — penting untuk kategori
                // custom (key-nya "custom_<timestamp>", tidak terdaftar di
                // expenseCategories), supaya nama yang user ketik sendiri
                // (mis. "Beli Bitcoin") tampil apa adanya, bukan key mentahnya.
                catTotals[baseKey] = { amount: 0, name: e.categoryName || '', emoji: e.categoryEmoji || '' };
            }
            catTotals[baseKey].amount += (parseFloat(e.amount) || 0);
        });
    });

    const entries = Object.entries(catTotals).sort((a, b) => b[1].amount - a[1].amount);
    if (entries.length === 0) { panel.style.display = 'none'; return; }

    const topCategoryKey  = entries[0][0];
    const topCategoryData = entries[0][1];
    const topAmount       = topCategoryData.amount;
    const relatedValues   = CATEGORY_VALUE_MAP[topCategoryKey] || [];

    // Kategori bawaan (Food, Transport, dst) tetap pakai nama resmi dari
    // expenseCategories untuk konsistensi kapitalisasi/format; kategori
    // custom langsung pakai nama & emoji yang tersimpan di entry-nya sendiri.
    const catInfo  = expenseCategories.find(c => c.key === topCategoryKey);
    const catLabel = catInfo
        ? catInfo.emoji + ' ' + catInfo.name
        : (topCategoryData.emoji || '<svg class="icon" aria-hidden="true"><use href="#i-tag"></use></svg>') + ' ' + (topCategoryData.name || topCategoryKey);

    const hasOverlap = relatedValues.some(v => mbValues.includes(v));
    const valueLabels = mbValues.map(k => {
        const v = VALUES_LIST.find(x => x.key === k);
        return v ? v.label : k;
    }).join(', ');

    panel.style.display = 'block';

    if (hasOverlap) {
        ct.innerHTML = `<div style="font-size:0.82em; color:var(--text-secondary); line-height:1.6;">
                    Pengeluaran terbesar minggu ini — <strong>${catLabel}</strong> (Rp ${formatRupiah(topAmount)}) —
                    selaras dengan value yang kamu pilih: <strong>${valueLabels}</strong>. <svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>
                </div>`;
    } else {
        ct.innerHTML = `<div style="font-size:0.82em; color:var(--text-secondary); line-height:1.6; font-style:italic;">
                    Pengeluaran terbesar minggu ini — <strong>${catLabel}</strong> (Rp ${formatRupiah(topAmount)}) —
                    belum terlihat terhubung langsung dengan value yang kamu pilih (<strong>${valueLabels}</strong>).
                    Tidak apa-apa — ini sekadar catatan kecil, bukan penilaian.
                </div>`;
    }
}


function updateMoodInsight(dayStats, DAY_NAMES) {
    const days    = ['sun','mon','tue','wed','thu','fri','sat'];
    const moodEl  = document.getElementById('cfMoodInsight');
    const moodCt  = document.getElementById('cfMoodInsightContent');

    // Count moods
    const moodCount = {};
    let highExpDay = null, highExpAmt = 0;
    days.forEach(d => {
        const mood = dayStats[d].mood;
        if (mood) moodCount[mood] = (moodCount[mood] || 0) + 1;
        if (dayStats[d].expense > highExpAmt) {
            highExpAmt = dayStats[d].expense;
            highExpDay = d;
        }
    });

    const topMoodEntries = Object.entries(moodCount).sort((a,b) => b[1]-a[1]);
    if (topMoodEntries.length === 0 && !highExpDay) { moodEl.style.display = 'none'; return; }

    moodEl.style.display = 'block';
    let html = '<div class="cf-mood-row">';
    if (topMoodEntries.length > 0) {
        const topMood = topMoodEntries[0][0];
        html += `<div class="cf-mood-pill">${topMood} Mood terbanyak: <strong>${topMoodEntries[0][1]}x</strong></div>`;
    }
    if (highExpDay && highExpAmt > 0) {
        const dayMood = dayStats[highExpDay].mood;
        html += `<div class="cf-mood-pill"><svg class="icon" aria-hidden="true"><use href="#i-trending-up"></use></svg> ${DAY_NAMES[highExpDay]} highest spending${dayMood ? ' · ' + dayMood : ''}</div>`;
    }
    // Insight: if same mood on high spend day
    if (highExpDay && dayStats[highExpDay].mood) {
        const mood = dayStats[highExpDay].mood;
        const sameCount = Object.values(dayStats).filter(d => d.mood === mood && d.expense > 0).length;
        if (sameCount >= 2) {
            const moodDays = days.filter(d => dayStats[d].mood === mood && dayStats[d].expense > 0);
            const moodTotal = moodDays.reduce((s, d) => s + dayStats[d].expense, 0);
            const moodAvg   = Math.round(moodTotal / moodDays.length);
            html += `<div style="font-size:0.78em; color:var(--text-secondary); margin-top:6px; font-style:italic; width:100%;">
                        ${mood} appeared ${sameCount}× — avg spending in this mood: Rp ${formatRupiah(moodAvg)}
                    </div>`;
        }
    }
    html += '</div>';
    moodCt.innerHTML = html;
}

/* ── Running Monthly Total ── */
function updateMonthlyStrip() {
    const now      = new Date();
    const year     = now.getFullYear();
    const monthKey = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][now.getMonth()];
    const monthNm  = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][now.getMonth()];
    const strip    = document.getElementById('cfMonthlyStrip');
    const yd       = annualOverview[year];

    if (yd && yd[monthKey]) {
        const inc  = parseFloat(yd[monthKey].income)  || 0;
        const exp  = parseFloat(yd[monthKey].expense) || 0;
        const sav  = inc - exp;
        strip.style.display = 'block';
        document.getElementById('cfMonthlyLabel').textContent   = monthNm + ' ' + year + ' (Annual Overview):';
        document.getElementById('cfMonthlyIncome').textContent  = 'Rp ' + formatRupiah(inc);
        document.getElementById('cfMonthlyExpense').textContent = 'Rp ' + formatRupiah(exp);
        const savEl = document.getElementById('cfMonthlySaved');
        savEl.textContent  = (sav >= 0 ? '+' : '') + 'Rp ' + formatRupiah(sav);
        savEl.style.color  = sav >= 0 ? '#4d8f7c' : '#c9825f';
    } else {
        strip.style.display = 'none';
    }
}

function copyPreviousWeek() {
    if (!currentWeekKey) return;
    const allWeeks = Object.keys(weeklyCashFlow).sort();
    const curIdx   = allWeeks.indexOf(currentWeekKey);
    const prevKey  = curIdx > 0 ? allWeeks[curIdx - 1] : null;
    if (!prevKey) { moonAlert('No data from the previous week.', 'warning'); return; }
    moonConfirm(`Copy income data from week ${prevKey}?`, function() {
        const prevData = weeklyCashFlow[prevKey];
        const days = ['sun','mon','tue','wed','thu','fri','sat'];
        days.forEach(day => {
            if (prevData[day] && prevData[day].incomeEntries && prevData[day].incomeEntries.length > 0) {
                if (window.cashflowEntries[day].income.length === 0) {
                    prevData[day].incomeEntries.forEach(e => {
                        window.cashflowEntries[day].income.push({ ...e, id: Date.now() + Math.random() });
                    });
                    updateDayDisplay(day);
                }
            }
        });
        calculateTotal();
        saveWeekData();
        moonAlert('Income from last week copied successfully.', 'success');
    }, { title: 'Copy previous week?', okLabel: 'Copy' });
}

// Image Upload
