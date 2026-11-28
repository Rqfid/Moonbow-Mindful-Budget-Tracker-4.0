/* ═══════════════════════════════════════════════════════════
   🤖 TIER 1 AUTOMATION
   ①  Auto Week Detection + Rollover
   ②  Auto Cash Flow → Annual Overview Sync
   ③  Wants Waiting Period Auto-flag
═══════════════════════════════════════════════════════════ */

// ── ② Sync one week's cash-flow data into Annual Overview ──────
function autoSyncWeekToAnnual(weekKey) {
    // Load the registry of already-synced weeks (separate key, never conflicts with annualOverview)
    var syncedWeeks = {};
    try { syncedWeeks = JSON.parse(localStorage.getItem('moonbow_synced_weeks') || '{}'); } catch(e) {}

    if (syncedWeeks[weekKey]) return false; // Already synced — skip

    var weekData = weeklyCashFlow[weekKey];
    if (!weekData) return false;

    var days = ['sun','mon','tue','wed','thu','fri','sat'];
    var totalIncome = 0, totalExpense = 0;

    days.forEach(function(day) {
        if (!weekData[day]) return;
        (weekData[day].incomeEntries  || []).forEach(function(e) { totalIncome  += parseFloat(e.amount) || 0; });
        (weekData[day].expenseEntries || []).forEach(function(e) { totalExpense += parseFloat(e.amount) || 0; });
    });

    if (totalIncome === 0 && totalExpense === 0) return false; // Empty week — nothing to add

    // Parse weekKey as LOCAL date to avoid UTC-timezone day-shift
    var parts    = weekKey.split('-');
    var weekDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    var year     = weekDate.getFullYear();
    var MONTHS   = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    var monthKey = MONTHS[weekDate.getMonth()];

    // Initialise structure if missing
    if (!annualOverview[year])            annualOverview[year]            = {};
    if (!annualOverview[year][monthKey])  annualOverview[year][monthKey]  = { income: '', expense: '' };

    var prev = annualOverview[year][monthKey];
    annualOverview[year][monthKey] = {
        income:  String(Math.round((parseFloat(prev.income)  || 0) + totalIncome)),
        expense: String(Math.round((parseFloat(prev.expense) || 0) + totalExpense))
    };

    // Record this week as synced
    syncedWeeks[weekKey] = {
        year: year, monthKey: monthKey,
        income: Math.round(totalIncome), expense: Math.round(totalExpense),
        ts: Date.now()
    };
    try { localStorage.setItem('moonbow_synced_weeks', JSON.stringify(syncedWeeks)); } catch(e) {}

    saveToLocalStorage();

    // Live-refresh Annual page if currently visible
    var annualPage = document.getElementById('annual');
    if (annualPage && annualPage.classList.contains('active')) {
        var yrInput = document.getElementById('yearInput');
        if (yrInput && parseInt(yrInput.value) === year) loadAnnualData(year);
    }

    return true;
}

// ── ① Auto Week Detection + Rollover prompt ─────────────────────
function checkWeekRollover() {
    var today = new Date();
    // Build today's local date string (YYYY-MM-DD) consistent with date input values
    var localDateStr = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0') + '-' +
        String(today.getDate()).padStart(2, '0');
    var todayWeekKey = getWeekKey(localDateStr);

    var lastWeekKey = localStorage.getItem('moonbow_last_week_key');
    // Always stamp today's week so next visit can compare
    localStorage.setItem('moonbow_last_week_key', todayWeekKey);

    // No previous stamp, or same week → nothing to do
    if (!lastWeekKey || lastWeekKey === todayWeekKey) return;

    // Check if the old week actually has cashflow entries
    var oldWeekData = weeklyCashFlow[lastWeekKey];
    var hasData = oldWeekData && ['sun','mon','tue','wed','thu','fri','sat'].some(function(day) {
        if (!oldWeekData[day]) return false;
        var inc = oldWeekData[day].incomeEntries  || [];
        var exp = oldWeekData[day].expenseEntries || [];
        return inc.length > 0 || exp.length > 0;
    });
    if (!hasData) return; // Old week was blank — skip prompt

    // Check sync status
    var syncedWeeks = {};
    try { syncedWeeks = JSON.parse(localStorage.getItem('moonbow_synced_weeks') || '{}'); } catch(e) {}
    var alreadySynced = !!syncedWeeks[lastWeekKey];

    // Build human-readable week range using LOCAL date parsing
    var p      = lastWeekKey.split('-');
    var oldSun = new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
    var oldSat = new Date(oldSun);
    oldSat.setDate(oldSun.getDate() + 6);
    var dateOpts  = { day: 'numeric', month: 'short' };
    var weekLabel = oldSun.toLocaleDateString('id-ID', dateOpts) + ' – ' + oldSat.toLocaleDateString('id-ID', dateOpts);

    // Small delay so the page renders fully before the modal appears
    setTimeout(function() {
        // Count recurring templates to decide whether to show reminder
        var savedTemplates = [];
        try { savedTemplates = JSON.parse(localStorage.getItem('moonbow_recurring') || '[]'); } catch(e) {}
        var templateCount = savedTemplates.length;

        var bodyMsg = 'Minggu lalu (' + weekLabel + ') telah selesai' +
            (alreadySynced ? ' · sudah tersinkron ✓' : '') +
            '. Sinkronkan data ke Annual Overview dan mulai minggu baru?';

        if (templateCount > 0) {
            bodyMsg += '\n\n🔁 Kamu punya ' + templateCount + ' recurring template. Mau di-load ke minggu ini sekarang?';
        }

        var actions = [
            { label: 'Lewati', cls: '', fn: function() {
                _moonClose();
                setTimeout(scanForRecurringPatterns, 600);
            }}
        ];

        // If there are templates, offer a "sync + load templates" button
        if (templateCount > 0) {
            actions.push({
                label: '<svg class="icon" aria-hidden="true"><use href="#i-repeat"></use></svg> Muat Template',
                cls: '',
                fn: function() {
                    _moonClose();
                    var synced = (!alreadySynced) ? autoSyncWeekToAnnual(lastWeekKey) : false;
                    // Jump to this week first
                    var dateInput = document.getElementById('weekDate');
                    dateInput.valueAsDate = new Date();
                    updateWeekRange();
                    // Apply all recurring templates
                    var templates = [];
                    try { templates = JSON.parse(localStorage.getItem('moonbow_recurring') || '[]'); } catch(e) {}
                    var DAYS = ['sun','mon','tue','wed','thu','fri','sat'];
                    templates.forEach(function(t) {
                        if (t.day === 'everyday') {
                            DAYS.forEach(function(d) { _injectTemplateEntry(t, d); });
                        } else {
                            _injectTemplateEntry(t, t.day);
                        }
                    });
                    DAYS.forEach(function(d) { updateDayDisplay(d); });
                    calculateTotal();
                    saveWeekData();
                    moonAlert(
                        (synced ? 'Tersinkron 📅  · ' : '') +
                        templates.length + ' template di-load ke minggu baru 🔁🌈',
                        'success'
                    );
                    setTimeout(scanForRecurringPatterns, 3500);
                }
            });
        }

        actions.push({
            label: alreadySynced ? '<svg class="icon" aria-hidden="true"><use href="#i-sparkles"></use></svg> Mulai Fresh' : '<svg class="icon" aria-hidden="true"><use href="#i-rainbow"></use></svg> Sinkron & Fresh',
            cls: 'primary',
            fn: function() {
                _moonClose();
                var synced = (!alreadySynced) ? autoSyncWeekToAnnual(lastWeekKey) : false;
                // Jump Cash Flow to today's week
                var dateInput = document.getElementById('weekDate');
                dateInput.valueAsDate = new Date();
                updateWeekRange();
                moonAlert(
                    synced
                        ? 'Tersinkron ke Ringkasan Tahunan 📅  Minggu baru siap! 🌈'
                        : 'Minggu baru siap! 🌈',
                    'success'
                );
                setTimeout(scanForRecurringPatterns, 3500);
            }
        });

        _moonOpen('<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>', 'Minggu Baru Dimulai!', bodyMsg, actions);
    }, 900);
}

// ── ② Auto Month Rollover → Annual Overview ──────────────────────
function checkMonthRollover() {
    var today = new Date();
    var currentMonthKey = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0');

    var lastMonthKey = localStorage.getItem('moonbow_last_month_key');
    // Always stamp current month so next visit can compare
    localStorage.setItem('moonbow_last_month_key', currentMonthKey);

    // No previous stamp, or still the same month → nothing to do
    if (!lastMonthKey || lastMonthKey === currentMonthKey) return;

    // Parse the previous month we need to check
    var lp        = lastMonthKey.split('-');
    var prevYear  = parseInt(lp[0]);
    var prevMIdx  = parseInt(lp[1]) - 1;   // 0-indexed

    var MK    = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    var MNAME = ['Januari','Februari','Maret','April','Mei','Juni',
                 'Juli','Agustus','September','Oktober','November','Desember'];
    var mk         = MK[prevMIdx];
    var monthLabel = MNAME[prevMIdx] + ' ' + prevYear;

    // Compute cash flow totals for that month
    var monthly = computeMonthlyFromCashFlow(prevYear);
    var hasData = monthly[mk].income > 0 || monthly[mk].expense > 0;
    if (!hasData) return;   // No CF data for previous month — skip silently

    // Check if Annual Overview already has values for that month
    var existing      = ((annualOverview[prevYear] || {})[mk]) || {};
    var alreadySynced = (parseFloat(existing.income) || 0) > 0 ||
                        (parseFloat(existing.expense) || 0) > 0;
    if (alreadySynced) return;  // Already synced — skip silently

    // Fire the prompt after a delay so the week-rollover dialog (900 ms)
    // has time to be seen and dismissed first
    setTimeout(function() {
        _moonOpen(
            '<svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>',
            monthLabel + ' Selesai!',
            'Cash Flow ' + monthLabel + ' belum tersinkron ke Annual Overview.\n' +
            'Pemasukan: Rp ' + formatRupiah(monthly[mk].income) +
            ' · Pengeluaran: Rp ' + formatRupiah(monthly[mk].expense) + '.',
            [
                { label: 'Nanti', cls: '', fn: _moonClose },
                {
                    label: '<svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg> Sinkron Sekarang',
                    cls: 'primary',
                    fn: function() {
                        _moonClose();

                        // Write all months that have data for prevYear
                        // directly into annualOverview (safe — no DOM year dependency)
                        if (!annualOverview[prevYear]) annualOverview[prevYear] = {};
                        MK.forEach(function(monthK) {
                            if (monthly[monthK].income > 0 || monthly[monthK].expense > 0) {
                                annualOverview[prevYear][monthK] = {
                                    income:  String(Math.round(monthly[monthK].income)),
                                    expense: String(Math.round(monthly[monthK].expense))
                                };
                            }
                        });
                        localStorage.setItem('annualOverview', JSON.stringify(annualOverview));

                        // Live-refresh Annual page if it's displaying prevYear
                        var yrInput = document.getElementById('yearInput');
                        if (yrInput && parseInt(yrInput.value) === prevYear) {
                            loadAnnualData(prevYear);
                        }

                        moonAlert('✅ ' + monthLabel + ' berhasil di-sync ke Annual Overview!', 'success');
                    }
                }
            ]
        );
    }, 3000);   // 3 s — comfortably after checkWeekRollover's 900 ms dialog
}

/* ══════════════════════════════════════════════
   📅 P7: GROWTH NOTE TAHUNAN OTOMATIS
   Terdeteksi saat tahun berganti (Desember → Januari).
   Merangkum total saving, goal selesai, dan hari No
   Spend berhasil setahun terakhir jadi satu paragraf
   reflektif yang bisa langsung disalin ke Reflection.
══════════════════════════════════════════════ */
function checkYearRollover() {
    var today        = new Date();
    var currentYearStr = String(today.getFullYear());
    var lastYearStamp   = localStorage.getItem('moonbow_last_year_key');
    localStorage.setItem('moonbow_last_year_key', currentYearStr);

    // Belum pernah tercatat, atau masih tahun yang sama → tidak ada transisi
    if (!lastYearStamp || lastYearStamp === currentYearStr) return;

    var prevYear = parseInt(lastYearStamp);
    if (!prevYear || prevYear >= today.getFullYear()) return;

    // Sudah pernah ditawarkan growth note untuk tahun ini? Jangan ulangi.
    var offeredKey = 'moonbow_growth_note_offered_' + prevYear;
    if (localStorage.getItem(offeredKey)) return;

    // ── Kumpulkan data setahun terakhir ──
    var yearData = annualOverview[prevYear] || {};
    var MK = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    var totalIncome = 0, totalExpense = 0;
    MK.forEach(function(mk) {
        if (yearData[mk]) {
            totalIncome  += parseFloat(yearData[mk].income)  || 0;
            totalExpense += parseFloat(yearData[mk].expense) || 0;
        }
    });
    var totalSaved = totalIncome - totalExpense;

    // Goal yang selesai (archived) di tahun tersebut
    var completedGoals = savingGoals.filter(function(g) {
        if (!g.archived || !g.archivedAt) return false;
        return new Date(g.archivedAt).getFullYear() === prevYear;
    });

    // Hari No Spend yang sedang tercatat aktif (data historis per-tahun tidak disimpan terpisah,
    // jadi kita pakai progress yang ada saat ini sebagai representasi terakhir)
    var noSpendDaysCount = noSpendMoons.length;
    var noSpendCategory  = (noSpendData && noSpendData.category) ? noSpendData.category : null;

    // Kalau tidak ada data sama sekali untuk tahun itu, jangan tawarkan apapun
    if (totalIncome === 0 && totalExpense === 0 && completedGoals.length === 0 && noSpendDaysCount === 0) {
        localStorage.setItem(offeredKey, '1');
        return;
    }

    // ── Susun paragraf growth note ──
    var parts = [];
    parts.push('Sepanjang ' + prevYear + ', total pemasukan tercatat Rp ' + formatRupiah(totalIncome) +
        ' dan pengeluaran Rp ' + formatRupiah(totalExpense) +
        (totalSaved >= 0 ? ', menyisakan Rp ' + formatRupiah(totalSaved) + ' yang berhasil ditabung.'
                         : ', dengan selisih defisit Rp ' + formatRupiah(Math.abs(totalSaved)) + '.'));

    if (completedGoals.length > 0) {
        var goalNames = completedGoals.map(function(g) { return g.purpose || 'sebuah tujuan'; }).join(', ');
        parts.push(completedGoals.length + ' tujuan menabung berhasil diselesaikan tahun ini: ' + goalNames + '.');
    }

    if (noSpendDaysCount > 0) {
        parts.push(noSpendDaysCount + ' hari No Spend' +
            (noSpendCategory ? ' (' + noSpendCategory + ')' : '') +
            ' berhasil dijalani — bukti kecil dari kesadaran yang terus dilatih.');
    }

    parts.push('Angka-angka ini hanya sebagian cerita. Bagian lainnya ada di caramu memaknainya.');

    var growthNote = parts.join(' ');

    setTimeout(function() {
        _moonOpen(
            '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>',
            'Satu Tahun Telah Berlalu',
            growthNote + '\n\nMau salin ringkasan ini ke Financial Reflection tahunan?',
            [
                { label: 'Nanti saja', cls: '', fn: function() {
                    localStorage.setItem(offeredKey, '1');
                    _moonClose();
                }},
                {
                    label: 'Salin ke Reflection <svg class="icon" aria-hidden="true"><use href="#i-edit-3"></use></svg>',
                    cls: 'primary',
                    fn: function() {
                        localStorage.setItem(offeredKey, '1');
                        _moonClose();
                        showPage('reflection');
                        setTimeout(function() {
                            // Pindah ke mode Tahunan supaya konteksnya pas
                            setReflectionMode('yearly');

                            var progressEl = document.getElementById('reflectionProgress');
                            if (progressEl) {
                                progressEl.value = growthNote;
                                saveReflectionData();
                            }
                            moonAlert('Growth note tersalin ke kolom refleksi 🌕', 'success');
                        }, 300);
                    }
                }
            ]
        );
    }, 4500); // setelah checkMonthRollover (3000ms) agar tidak tumpang tindih
}

// ── ③ Wants Waiting Period — sidebar badge + session toast ───────
function updateWantsBadge() {
    var wants = (window.intentionData && Array.isArray(window.intentionData.wants))
        ? window.intentionData.wants : [];
    var now = Date.now();

    var readyCount = wants.filter(function(item) {
        if (!item.addedDate || !item.waitingPeriod) return false;
        var readyAt = new Date(item.addedDate).getTime() + (item.waitingPeriod * 24 * 60 * 60 * 1000);
        return now >= readyAt;
    }).length;

    // Update sidebar badge on the Intention nav item
    var intentionItem = document.querySelector('.sidebar-item[onclick*="intention"]');
    if (intentionItem) {
        var oldBadge = intentionItem.querySelector('.wants-ready-badge');
        if (oldBadge) oldBadge.remove();

        if (readyCount > 0) {
            var badge = document.createElement('span');
            badge.className = 'wants-ready-badge';
            badge.textContent = readyCount;
            badge.style.cssText =
                'display:inline-flex;align-items:center;justify-content:center;' +
                'min-width:18px;height:18px;padding:0 5px;' +
                'background:#d4af37;color:#1E2A38;border-radius:9px;' +
                'font-size:0.72em;font-weight:bold;margin-left:auto;flex-shrink:0;';
            // Ensure the sidebar-item is flex so badge floats right
            intentionItem.style.display    = 'flex';
            intentionItem.style.alignItems = 'center';
            intentionItem.appendChild(badge);
        }
    }

    // Toast notification — fire once per browser session
    if (readyCount > 0 && !sessionStorage.getItem('moonbow_wants_notified')) {
        sessionStorage.setItem('moonbow_wants_notified', '1');
        setTimeout(function() {
            moonAlert(
                '⏰ ' + readyCount + ' item di Spend With Intention siap untuk diputuskan!',
                'success'
            );
        }, 2000);
    }
}

// ── ④ Moonbow Moment Detector ────────────────────────────────────
function checkMoonbowMoment() {
    var lastWeekKey = localStorage.getItem('moonbow_last_week_key');
    if (!lastWeekKey) return;

    // Only evaluate each weekKey once
    var checked = {};
    try { checked = JSON.parse(localStorage.getItem('moonbow_moments_checked') || '{}'); } catch(e) {}
    if (checked[lastWeekKey]) return;
    checked[lastWeekKey] = true;
    localStorage.setItem('moonbow_moments_checked', JSON.stringify(checked));

    var weekData = weeklyCashFlow[lastWeekKey];
    if (!weekData) return;

    var days = ['sun','mon','tue','wed','thu','fri','sat'];
    var POSITIVE = ['tenang','bersyukur','bersemangat'];
    var totalIncome = 0, totalExpense = 0, moodCounts = {};

    days.forEach(function(day) {
        if (!weekData[day]) return;
        (weekData[day].incomeEntries  || []).forEach(function(e) { totalIncome  += parseFloat(e.amount) || 0; });
        (weekData[day].expenseEntries || []).forEach(function(e) { totalExpense += parseFloat(e.amount) || 0; });
        var mood = weekData[day].mood;
        if (mood) moodCounts[mood] = (moodCounts[mood] || 0) + 1;
    });

    if (totalExpense === 0) return;

    // Need at least 2 weeks of expense data to compare
    var allExpenses = Object.keys(weeklyCashFlow).map(function(wk) {
        var wd = weeklyCashFlow[wk];
        if (!wd) return 0;
        var t = 0;
        days.forEach(function(d) {
            if (wd[d]) (wd[d].expenseEntries || []).forEach(function(e) { t += parseFloat(e.amount) || 0; });
        });
        return t;
    }).filter(function(t) { return t > 0; });

    if (allExpenses.length < 2) return;

    var avg = allExpenses.reduce(function(s, t) { return s + t; }, 0) / allExpenses.length;
    var hasPositive = POSITIVE.some(function(m) { return moodCounts[m] > 0; });

    // Moonbow criteria: expense < 70% of average AND at least one positive mood
    if (totalExpense > avg * 0.7 || !hasPositive) return;

    var topMood = Object.keys(moodCounts).sort(function(a,b){ return moodCounts[b]-moodCounts[a]; })[0] || '';
    var pct = Math.round((1 - totalExpense / avg) * 100);

    var p = lastWeekKey.split('-');
    var sun = new Date(parseInt(p[0]), parseInt(p[1])-1, parseInt(p[2]));
    var sat = new Date(sun); sat.setDate(sun.getDate() + 6);
    var opts = { day:'numeric', month:'short' };
    var weekLabel = sun.toLocaleDateString('id-ID', opts) + ' – ' + sat.toLocaleDateString('id-ID', opts);

    var moment = {
        id:          Date.now(),
        weekKey:     lastWeekKey,
        weekLabel:   weekLabel,
        income:      Math.round(totalIncome),
        expense:     Math.round(totalExpense),
        saved:       Math.round(totalIncome - totalExpense),
        pctBelowAvg: pct,
        mood:        topMood
    };

    moonbowMoments.unshift(moment);
    if (moonbowMoments.length > 12) moonbowMoments = moonbowMoments.slice(0, 12);
    localStorage.setItem('moonbow_moments', JSON.stringify(moonbowMoments));

    renderMoonbowMoments();

    // Toast — fires after week/month rollover dialogs have settled
    setTimeout(function() {
        moonAlert('🌈 Moonbow Moment terdeteksi — minggu ' + weekLabel + ' tersimpan di Moodboard!', 'success');
    }, 5500);
}

function renderMoonbowMoments() {
    var wrap = document.getElementById('moonbowMomentsWrap');
    var list = document.getElementById('moonbowMomentsList');
    if (!wrap || !list) return;

    if (moonbowMoments.length === 0) { wrap.style.display = 'none'; return; }
    wrap.style.display = 'block';

    var MOOD_MAP = {
        'tenang':      '<svg class="icon" aria-hidden="true"><use href="#i-wind"></use></svg> Tenang',
        'bersyukur':   '<svg class="icon" aria-hidden="true"><use href="#i-hand-heart"></use></svg> Bersyukur',
        'campur-aduk': '<svg class="icon" aria-hidden="true"><use href="#i-waves"></use></svg> Campur aduk',
        'lelah':       '<svg class="icon" aria-hidden="true"><use href="#i-battery-low"></use></svg> Lelah',
        'bersemangat': '<svg class="icon" aria-hidden="true"><use href="#i-flame"></use></svg> Bersemangat'
    };

    list.innerHTML = moonbowMoments.map(function(m) {
        var moodStr = m.mood ? (MOOD_MAP[m.mood] || m.mood) : '';
        return '<div class="moment-card">' +
            '<div class="moment-header">' +
                '<span class="moment-week">' + m.weekLabel + '</span>' +
                '<span class="moment-pct">−' + m.pctBelowAvg + '% pengeluaran</span>' +
            '</div>' +
            '<div class="moment-stats">' +
                '<span><svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg> Rp ' + formatRupiah(m.income)  + '</span>' +
                '<span><svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg> Rp ' + formatRupiah(m.expense) + '</span>' +
                (m.saved > 0 ? '<span style="color:#4d8f7c;"><svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg> Rp ' + formatRupiah(m.saved) + '</span>' : '') +
            '</div>' +
            (moodStr ? '<div class="moment-mood">' + moodStr + '</div>' : '') +
        '</div>';
    }).join('');
}

// ── ⑤ Weekly Reflection Seed Modal (Sunday / Monday) ─────────────
/* ══════════════════════════════════════════════
   ✨ ONBOARDING CHECKLIST
   Enam langkah awal yang mencerminkan alur natural
   pemakaian Moonbow. Status "selesai" dideteksi dari
   data yang benar-benar ada (bukan checkbox manual),
   supaya checklist ini jujur mencerminkan progres
   nyata — sama seperti prinsip automation lain di app.
══════════════════════════════════════════════ */
const ONBOARD_STEPS = [
    {
        key: 'moodboard',
        text: 'Unggah satu gambar atau tulis visi finansialmu di Moodboard',
        page: 'moodboard',
        check: () => (typeof mbGallery !== 'undefined' && mbGallery.length > 0) ||
                      (document.getElementById('visionStatementInput')?.value.trim().length > 0)
    },
    {
        key: 'cashflow',
        text: 'Catat satu transaksi pertama di Cash Flow',
        page: 'cashflow',
        check: () => {
            if (typeof weeklyCashFlow === 'undefined') return false;
            return Object.values(weeklyCashFlow).some(week =>
                Object.values(week || {}).some(day =>
                    (day.incomeEntries?.length > 0) || (day.expenseEntries?.length > 0)
                )
            );
        }
    },
    {
        key: 'intention',
        text: 'Coba evaluasi satu rencana belanja di Spend with Intention',
        page: 'intention',
        check: () => {
            if (typeof window.intentionData === 'undefined') return false;
            const d = window.intentionData;
            return (d.needs?.length > 0) || (d.wants?.length > 0) || (d.joys?.length > 0);
        }
    },
    {
        key: 'saving',
        text: 'Buat satu tujuan menabung di Saving Tracker',
        page: 'saving',
        check: () => typeof savingGoals !== 'undefined' && savingGoals.some(g => g.purpose && g.purpose.trim().length > 0)
    },
    {
        key: 'nospend',
        text: 'Coba warnai satu bulan di No Spend Challenge',
        page: 'nospend',
        check: () => typeof noSpendMoons !== 'undefined' && noSpendMoons.length > 0
    },
    {
        key: 'reflection',
        text: 'Tulis satu sesi Financial Reflection pertamamu',
        page: 'reflection',
        check: () => typeof reflectionJournal !== 'undefined' && reflectionJournal.length > 0
    }
];

function renderOnboardChecklist() {
    const container = document.getElementById('onboardChecklist');
    const fill      = document.getElementById('onboardProgressFill');
    if (!container) return;

    let doneCount = 0;
    container.innerHTML = ONBOARD_STEPS.map(step => {
        const isDone = step.check();
        if (isDone) doneCount++;
        return `
                    <div class="onboard-item${isDone ? ' done' : ''}" onclick="showPage('${step.page}')">
                        <div class="onboard-checkmark">${isDone ? '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>' : ''}</div>
                        <div class="onboard-item-text">${escapeHTML(step.text)}</div>
                        <div class="onboard-item-arrow"><svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></div>
                    </div>`;
    }).join('');

    const pct = Math.round((doneCount / ONBOARD_STEPS.length) * 100);
    if (fill) fill.style.width = pct + '%';
}

/* ── Welcome Modal — muncul otomatis sekali untuk user baru ── */
function checkFirstTimeWelcome() {
    const seenBefore = localStorage.getItem('moonbow_onboard_seen');
    if (seenBefore) return;
    localStorage.setItem('moonbow_onboard_seen', '1');

    setTimeout(() => {
        _moonOpen(
            '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>',
            'Selamat Datang di Moonbow',
            'Moonbow punya cukup banyak fitur — Cash Flow, Spend with Intention, Saving Tracker, No Spend Challenge, dan masih banyak lagi.\n\nTidak perlu dipakai semua sekaligus. Ada panduan enam langkah kecil di bawah, kalau kamu ingin mulai pelan-pelan.',
            [
                { label: 'Nanti saja', cls: '', fn: _moonClose },
                {
                    label: 'Lihat Panduan <svg class="icon" aria-hidden="true"><use href="#i-book-open"></use></svg>',
                    cls: 'primary',
                    fn: function() {
                        _moonClose();
                        document.querySelector('.onboard-checklist-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            ]
        );
    }, 600);
}

function checkWeeklyReflectionSeed() {
    var today      = new Date();
    var dayOfWeek  = today.getDay(); // 0=Sun, 1=Mon
    if (dayOfWeek !== 0 && dayOfWeek !== 1) return;

    // Fire once per week per browser session
    var todayStr  = today.getFullYear() + '-' +
        String(today.getMonth()+1).padStart(2,'0') + '-' +
        String(today.getDate()).padStart(2,'0');
    var todayWK   = getWeekKey(todayStr);
    var seenKey   = 'moonbow_seed_shown_' + todayWK;
    if (sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, '1');

    // Use previous week's data
    var lastWeekKey = localStorage.getItem('moonbow_last_week_key');
    if (!lastWeekKey) return;
    var weekData = weeklyCashFlow[lastWeekKey];
    if (!weekData) return;

    var days     = ['sun','mon','tue','wed','thu','fri','sat'];
    var DAY_NAMES = { sun:'Minggu', mon:'Senin', tue:'Selasa', wed:'Rabu', thu:'Kamis', fri:'Jumat', sat:'Sabtu' };
    var totalIncome = 0, totalExpense = 0;
    var moodCounts = {}, catTotals = {};
    var highExpDay = null, highExpAmt = 0;

    days.forEach(function(day) {
        if (!weekData[day]) return;
        (weekData[day].incomeEntries  || []).forEach(function(e) { totalIncome  += parseFloat(e.amount) || 0; });
        (weekData[day].expenseEntries || []).forEach(function(e) {
            var amt = parseFloat(e.amount) || 0;
            totalExpense += amt;
            if (e.category) catTotals[e.category] = (catTotals[e.category] || 0) + amt;
        });
        var dayExp = (weekData[day].expenseEntries || []).reduce(function(s,e){ return s + (parseFloat(e.amount)||0); }, 0);
        if (dayExp > highExpAmt) { highExpAmt = dayExp; highExpDay = day; }
        var mood = weekData[day].mood;
        if (mood) moodCounts[mood] = (moodCounts[mood] || 0) + 1;
    });

    if (totalIncome === 0 && totalExpense === 0) return;

    var MOOD_MAP = {
        'tenang':      '<svg class="icon" aria-hidden="true"><use href="#i-wind"></use></svg> Tenang',
        'bersyukur':   '<svg class="icon" aria-hidden="true"><use href="#i-hand-heart"></use></svg> Bersyukur',
        'campur-aduk': '<svg class="icon" aria-hidden="true"><use href="#i-waves"></use></svg> Campur aduk',
        'lelah':       '<svg class="icon" aria-hidden="true"><use href="#i-battery-low"></use></svg> Lelah',
        'bersemangat': '<svg class="icon" aria-hidden="true"><use href="#i-flame"></use></svg> Bersemangat'
    };
    var topMood = Object.keys(moodCounts).sort(function(a,b){ return moodCounts[b]-moodCounts[a]; })[0] || '';
    var topCat  = Object.keys(catTotals).sort(function(a,b){ return catTotals[b]-catTotals[a]; })[0] || '';
    var saved   = totalIncome - totalExpense;

    var p   = lastWeekKey.split('-');
    var sun = new Date(parseInt(p[0]), parseInt(p[1])-1, parseInt(p[2]));
    var sat = new Date(sun); sat.setDate(sun.getDate()+6);
    var opts = { day:'numeric', month:'short' };
    var weekLabel = sun.toLocaleDateString('id-ID', opts) + ' – ' + sat.toLocaleDateString('id-ID', opts);

    // Build modal content
    var html = '<div class="seed-week-label">' + weekLabel + '</div>';
    html += '<div class="seed-stat-grid">';
    html += '<div class="seed-stat"><div class="seed-stat-label">Pemasukan</div><div class="seed-stat-val positive">Rp ' + formatRupiah(totalIncome) + '</div></div>';
    html += '<div class="seed-stat"><div class="seed-stat-label">Pengeluaran</div><div class="seed-stat-val negative">Rp ' + formatRupiah(totalExpense) + '</div></div>';
    html += '<div class="seed-stat"><div class="seed-stat-label">Tersimpan</div><div class="seed-stat-val ' + (saved >= 0 ? 'positive' : 'negative') + '">' + (saved >= 0 ? '+' : '') + 'Rp ' + formatRupiah(saved) + '</div></div>';
    html += '</div>';
    html += '<div class="seed-insights">';
    if (topMood) html += '<div class="seed-chip"><svg class="icon" aria-hidden="true"><use href="#i-thermometer"></use></svg> Mood dominan: ' + (MOOD_MAP[topMood] || topMood) + '</div>';
    if (highExpDay && highExpAmt > 0) html += '<div class="seed-chip"><svg class="icon" aria-hidden="true"><use href="#i-trending-up"></use></svg> Pengeluaran tertinggi: ' + DAY_NAMES[highExpDay] + ' · Rp ' + formatRupiah(highExpAmt) + '</div>';
    if (topCat) html += '<div class="seed-chip"><svg class="icon" aria-hidden="true"><use href="#i-folder-open"></use></svg> Kategori terbesar: ' + topCat + '</div>';
    html += '</div>';
    html += '<div class="seed-prompt">Minggu ini sudah berlalu.<br>Ada yang ingin kamu renungkan?</div>';

    document.getElementById('seedContent').innerHTML = html;
    document.getElementById('seedDialogTitle').textContent = 'Ringkasan Minggu Lalu';

    // Delay: let week/month rollover dialogs appear first
    setTimeout(function() {
        document.getElementById('reflectionSeedOverlay').classList.add('active');
    }, 4500);
}

function closeReflectionSeed() {
    document.getElementById('reflectionSeedOverlay').classList.remove('active');
}

function openReflectionFromSeed() {
    closeReflectionSeed();
    showPage('reflection');
}
