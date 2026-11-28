/* ══════════════════════════════════════════════
   🚫 G8: NO SPEND — ESTIMASI UANG DISELAMATKAN
   Prinsip kejujuran data: sistem TIDAK menebak
   harga barang/kategori dari rata-rata pengeluaran
   umum di Cash Flow — itu bisa jauh meleset karena
   kita tidak tahu berapa harga kopi/belanja online/
   dsb yang sebenarnya user hindari.

   Estimasi hanya dihitung kalau user SENDIRI mengisi
   "Perkiraan biaya per hari" untuk kategori tersebut.
   Kalau kosong, cukup tampilkan jumlah hari — jujur
   tanpa nominal karangan.
══════════════════════════════════════════════ */
function calcNoSpendSavingsEstimate() {
    var filledCount = document.querySelectorAll('#moonGrid .moon.filled').length;

    var card   = document.getElementById('noSpendSavingsCard');
    var amtEl  = document.getElementById('noSpendSavingsAmount');
    var descEl = document.getElementById('noSpendSavingsDesc');
    if (!card) return;

    if (filledCount === 0) {
        card.style.display = 'none';
        return;
    }

    var dailyCostInput = document.getElementById('noSpendDailyCost');
    var dailyCost = dailyCostInput ? (parseFloat(dailyCostInput.value) || 0) : 0;
    var category  = document.getElementById('noSpendCategory');
    var catLabel  = (category && category.value.trim()) ? category.value.trim() : 'kategori ini';

    card.style.display = 'block';

    if (dailyCost > 0) {
        var estimated = Math.round(dailyCost * filledCount);
        amtEl.textContent  = 'Rp ' + formatRupiah(estimated);
        amtEl.style.display = 'block';
        descEl.textContent = filledCount + ' hari no-spend × Rp ' +
            formatRupiah(dailyCost) + '/hari (' + catLabel + ')';
    } else {
        // Tidak menebak — hanya tampilkan progress hari, jujur tanpa nominal
        amtEl.style.display = 'none';
        descEl.textContent = filledCount + ' hari no-spend tercatat untuk ' + catLabel +
            ' · isi perkiraan biaya per hari di atas untuk melihat estimasi';
    }
}

/* ══════════════════════════════════════════════
   💎 G1: SAVING MILESTONE CELEBRATION
   Deteksi saat progress melewati 25/50/75/100%.
   Threshold disimpan di goal.milestonesSeen agar
   tidak muncul berulang kali untuk milestone sama.
══════════════════════════════════════════════ */
var _SAVING_MILESTONES = [25, 50, 75, 100];
var _MILESTONE_MSGS = {
    25:  ['🌒 25% Tercapai!',  'Seperempat perjalanan selesai. Konsistensimu mulai terasa.'],
    50:  ['🌓 Setengah Jalan!', 'Kamu sudah di tengah. Ritme ini adalah kekuatanmu.'],
    75:  ['🌔 75% — Hampir!',   'Tiga perempat sudah. Finish line sudah terlihat.'],
    100: ['🌕 Goal Tercapai!',  'Kamu berhasil. Ini bukan hanya soal uang — ini tentang siapa kamu.']
};

function checkSavingMilestones(goalId, newPct) {
    var goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!goal) return;
    if (!goal.milestonesSeen) goal.milestonesSeen = [];

    _SAVING_MILESTONES.forEach(function(threshold) {
        if (newPct >= threshold && goal.milestonesSeen.indexOf(threshold) === -1) {
            goal.milestonesSeen.push(threshold);
            saveToLocalStorage();
            var msg = _MILESTONE_MSGS[threshold];

            if (threshold === 100) {
                // S7: Refleksi dulu, lalu tawarkan S8 archive
                setTimeout(function() {
                    _moonOpen(msg[0].split(' ')[0], msg[0], msg[1], [
                        {
                            label: 'Catat refleksiku <svg class="icon" aria-hidden="true"><use href="#i-edit-3"></use></svg>',
                            cls: 'primary',
                            fn: function() {
                                _moonClose();
                                setTimeout(function() {
                                    moonPrompt(
                                        'Apa yang kamu pelajari tentang dirimu selama perjalanan ini?',
                                        'Tulis apa yang terasa jujur…',
                                        function(reflection) {
                                            if (reflection && reflection.trim()) {
                                                goal.reflection = reflection.trim();
                                                goal.completedAt = Date.now();
                                                saveToLocalStorage();
                                            }
                                            // S8: Tawarkan archive setelah refleksi
                                            _offerArchive(goalId);
                                        }
                                    );
                                }, 200);
                            }
                        },
                        {
                            label: 'Lewati',
                            cls: '',
                            fn: function() {
                                _moonClose();
                                goal.completedAt = Date.now();
                                saveToLocalStorage();
                                setTimeout(function() { _offerArchive(goalId); }, 300);
                            }
                        }
                    ]);
                }, 300);
            } else {
                // Milestone biasa — toast singkat
                setTimeout(function() {
                    _moonOpen(msg[0].split(' ')[0], msg[0], msg[1], [
                        { label: 'Terima kasih <svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>', cls: 'primary', fn: _moonClose }
                    ]);
                }, 300);
            }
        }
    });
}

// S8: Tawaran untuk arsipkan goal yang selesai
function _offerArchive(goalId) {
    var goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!goal) return;
    var name = goal.purpose || 'tujuan ini';
    _moonOpen('<svg class="icon" aria-hidden="true"><use href="#i-folder-open"></use></svg>', 'Arsipkan Perjalanan?',
        '"' + name + '" sudah selesai. Mau dipindahkan ke Perjalanan Selesai agar ruang ini bisa dipakai untuk impian baru?',
        [
            { label: 'Biarkan di sini', cls: '', fn: _moonClose },
            {
                label: 'Arsipkan <svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg>',
                cls: 'primary',
                fn: function() {
                    _moonClose();
                    archiveCompletedGoal(goalId);
                }
            }
        ]
    );
}

// S8: Pindahkan goal ke array archived, render ulang
function archiveCompletedGoal(goalId) {
    var goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!goal) return;
    goal.archived   = true;
    goal.archivedAt = Date.now();
    saveToLocalStorage();
    renderAllSavingGoals();
    moonAlert('Perjalanan "' + (goal.purpose || 'Tujuan Menabung') + '" disimpan di Perjalanan Selesai 🌕', 'success');
}

// S8: Toggle visibilitas arsip
function toggleSavingArchive() {
    var container = document.getElementById('savingArchiveContainer');
    var chevron   = document.getElementById('savingArchiveChevron');
    var isOpen    = container.style.display !== 'none';
    container.style.display = isOpen ? 'none' : 'block';
    chevron.innerHTML     = isOpen ? '<svg class="icon" aria-hidden="true"><use href="#i-play"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-chevron-down"></use></svg>';
}

// S8: Render satu archived goal card (collapsed, read-only)
function renderArchivedGoal(goal) {
    var container = document.getElementById('savingArchiveContainer');
    var saved  = Object.values(goal.amounts || {}).reduce(function(s, a) { return s + (parseFloat(a) || 0); }, 0);
    var target = parseFloat(goal.target) || 0;
    var dateStr = goal.archivedAt
        ? new Date(goal.archivedAt).toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' })
        : '';

    var card = document.createElement('div');
    card.style.cssText = 'background:var(--bg-beige); border-radius:12px; padding:14px 16px; margin-bottom:12px; border-left:3px solid #d4af37; opacity:0.85;';
    card.innerHTML =
        '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">' +
            '<div>' +
                '<div style="font-weight:bold; color:var(--text-primary); font-size:0.88em;"><svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg> ' + escapeHTML(goal.purpose || 'Tujuan Menabung') + '</div>' +
                '<div style="font-size:0.72em; color:var(--text-tertiary); margin-top:3px;">' +
                    'Rp ' + formatRupiah(saved) + (target > 0 ? ' · 100% dari Rp ' + formatRupiah(target) : '') +
                    (dateStr ? ' · Selesai ' + dateStr : '') +
                '</div>' +
                (goal.reflection
                    ? '<div style="font-size:0.75em; color:var(--text-secondary); margin-top:8px; font-style:italic; line-height:1.5; border-top:1px solid var(--border-color); padding-top:8px;">"' + escapeHTML(goal.reflection) + '"</div>'
                    : '') +
            '</div>' +
            '<button onclick="unarchiveGoal(' + goal.id + ')" ' +
                'style="flex-shrink:0; background:none; border:1px solid var(--border-color); border-radius:8px; padding:4px 8px; font-size:0.7em; color:var(--text-tertiary); cursor:pointer;"><svg class="icon" aria-hidden="true"><use href="#i-corner-up-left"></use></svg> Aktifkan</button>' +
        '</div>';
    container.appendChild(card);
}

// S8: Kembalikan goal arsip ke aktif
function unarchiveGoal(goalId) {
    var goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!goal) return;
    goal.archived   = false;
    goal.archivedAt = null;
    saveToLocalStorage();
    renderAllSavingGoals();
    moonAlert((goal.purpose || 'Tujuan Menabung') + ' diaktifkan kembali.', 'success');
}

// Format Rupiah
/* ══════════════════════════════════════════════
   🛡️ SANITASI INPUT — Pencegahan XSS
   Semua data yang berasal dari input user (nama
   goal, catatan gratitude, refleksi, dsb.) WAJIB
   di-escape sebelum disuntik ke innerHTML atau
   atribut HTML, agar tag/script yang diketik user
   tidak dieksekusi sebagai kode.
══════════════════════════════════════════════ */

// Untuk teks yang disisipkan ke dalam innerHTML (konten antar tag)
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Untuk teks yang disisipkan ke dalam atribut HTML, mis. value="${...}",
// title="${...}". Sama seperti escapeHTML — dipisah agar niatnya jelas
// di titik pemakaian dan mudah diaudit.
function escapeAttr(str) {
    return escapeHTML(str);
}

function formatRupiah(number) {
    return new Intl.NumberFormat('id-ID').format(number || 0);
}

// Format Rupiah Compact for moon labels
function formatRupiahCompact(number) {
    if (!number) return 'Rp 0';
    
    const isNegative = number < 0;
    const absNumber = Math.abs(number);
    const sign = isNegative ? '-' : '';
    
    if (absNumber >= 1000000000) {
        // Milyar
        return sign + 'Rp ' + (absNumber / 1000000000).toFixed(1).replace('.', ',') + ' M';
    } else if (absNumber >= 1000000) {
        // Juta
        return sign + 'Rp ' + (absNumber / 1000000).toFixed(1).replace('.', ',') + ' jt';
    } else if (absNumber >= 1000) {
        // Ribu
        return sign + 'Rp ' + (absNumber / 1000).toFixed(0) + ' rb';
    } else {
        return sign + 'Rp ' + absNumber;
    }
}

// ══ Dark Mode — satu langkah, serentak, dengan animasi gelombang dari tombol ══
const THEME_ICON_SUN  = '<svg class="icon" aria-hidden="true"><use href="#i-sun"></use></svg>';
const THEME_ICON_MOON = '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>';

// Warna yang digambar/di-set lewat JS (bukan CSS) tidak ikut berganti sendiri,
// jadi harus disegarkan di langkah yang sama dengan pergantian kelas tema.
function refreshThemeDependentViews() {
    try {
        // River Flow (canvas): warna grid & label diambil saat menggambar
        const riverCanvas = document.getElementById('cfRiverCanvas');
        if (riverCanvas && cfCurrentView === 'river' && riverCanvas.offsetParent !== null) {
            drawRiverFlow();
        }
    } catch (e) { console.warn('River Flow redraw dilewati:', e); }

    try {
        // Annual Overview: warna hijau kolom "Saved" di-set inline dari JS
        const isDark = document.body.classList.contains('dark-mode');
        MONTH_IDS.forEach(mk => {
            const cell = document.getElementById(mk + '-saved');
            if (!cell) return;
            const c = cell.style.color;
            if (c === 'rgb(77, 143, 124)' || c === 'rgb(103, 193, 167)') {
                cell.style.color = isDark ? '#67c1a7' : '#4d8f7c';
            }
        });
    } catch (e) { console.warn('Refresh warna Annual dilewati:', e); }
}

function applyThemeState(isDark) {
    document.body.classList.toggle('dark-mode', isDark);
    document.documentElement.classList.toggle('dark-mode', isDark);
    const icon = document.getElementById('darkModeIcon');
    if (icon) icon.innerHTML = isDark ? THEME_ICON_SUN : THEME_ICON_MOON;
    refreshThemeDependentViews();
    try { localStorage.setItem('darkMode', isDark); } catch (e) {}
}

function toggleDarkMode() {
    const root = document.documentElement;
    if (root.classList.contains('theme-switching')) return;   // abaikan tap beruntun selama animasi

    const toggleEl = document.querySelector('.dark-mode-toggle');
    const goDark   = !document.body.classList.contains('dark-mode');
    const reduce   = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    // Ikon matahari/bulan berputar masuk
    const popIcon = () => {
        if (!toggleEl || reduce) return;
        toggleEl.classList.remove('theme-icon-pop');
        void toggleEl.offsetWidth;                            // restart animasi
        toggleEl.classList.add('theme-icon-pop');
        setTimeout(() => toggleEl.classList.remove('theme-icon-pop'), 700);
    };

    // Browser tanpa View Transitions / pengguna minta reduced-motion:
    // tetap serentak (transisi per-elemen dimatikan), hanya tanpa gelombang.
    if (typeof document.startViewTransition !== 'function' || reduce || !toggleEl) {
        root.classList.add('theme-switching');
        applyThemeState(goDark);
        popIcon();
        requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
        return;
    }

    // Gelombang melebar dari pusat tombol sampai sudut layar terjauh
    const rect = toggleEl.getBoundingClientRect();
    const x = rect.left + rect.width  / 2;
    const y = rect.top  + rect.height / 2;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty('--theme-x', x + 'px');
    root.style.setProperty('--theme-y', y + 'px');
    root.style.setProperty('--theme-r', Math.ceil(r) + 'px');
    root.classList.add('theme-switching', 'theme-reveal');

    let cleaned = false;
    const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        root.classList.remove('theme-switching', 'theme-reveal');
        root.style.removeProperty('--theme-x');
        root.style.removeProperty('--theme-y');
        root.style.removeProperty('--theme-r');
    };

    const vt = document.startViewTransition(() => { applyThemeState(goDark); popIcon(); });
    vt.ready.catch(() => {});
    vt.updateCallbackDone.catch(() => {});
    vt.finished.then(cleanup, cleanup);

    // Jaring pengaman bila `finished` tak pernah selesai — mengikuti durasi di CSS (--theme-reveal-dur)
    const rawDur = getComputedStyle(root).getPropertyValue('--theme-reveal-dur').trim();
    let   durMs  = rawDur.endsWith('ms') ? parseFloat(rawDur) : rawDur.endsWith('s') ? parseFloat(rawDur) * 1000 : 600;
    if (!isFinite(durMs)) durMs = 600;
    setTimeout(cleanup, durMs + 1500);
}

if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
    document.documentElement.classList.add('dark-mode');
    document.getElementById('darkModeIcon').innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sun"></use></svg>';
}

// FAQ Modal Functions
function toggleFAQ() {
    const faqModal = document.getElementById('faqModal');
    faqModal.classList.toggle('active');
    
    // Prevent body scroll when modal is open
    if (faqModal.classList.contains('active')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
        // Setelah animasi tutup selesai: semua pertanyaan kembali tertutup & scroll ke atas
        setTimeout(() => { if (!faqModal.classList.contains('active')) resetFaqAccordion(); }, 450);
    }
}

/** Tutup semua item FAQ & kembalikan scroll ke atas */
function resetFaqAccordion() {
    const modal = document.getElementById('faqModal');
    if (!modal) return;
    modal.querySelectorAll('.faq-item.open').forEach(item => {
        item.classList.remove('open');
        const q = item.querySelector('.faq-question');
        if (q) q.setAttribute('aria-expanded', 'false');
    });
    const sc = modal.querySelector('.faq-scroll');
    if (sc) sc.scrollTop = 0;
}

/** Akordeon FAQ — progressive enhancement: markup item tidak berubah, perilaku dipasang di sini */
(function initFaqAccordion() {
    const modal = document.getElementById('faqModal');
    if (!modal) return;
    modal.querySelectorAll('.faq-item').forEach((item, i) => {
        item.style.setProperty('--i', Math.min(i, 10));   // jeda masuk berurutan, dibatasi
        const q = item.querySelector('.faq-question');
        if (!q) return;
        q.setAttribute('role', 'button');
        q.setAttribute('tabindex', '0');
        q.setAttribute('aria-expanded', 'false');
    });
    function toggleItem(q) {
        const item = q.closest('.faq-item');
        if (!item) return;
        const open = item.classList.toggle('open');
        q.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    modal.addEventListener('click', e => {
        const q = e.target.closest('.faq-question');
        if (q) toggleItem(q);
    });
    modal.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('faq-question')) {
            e.preventDefault();
            toggleItem(e.target);
        }
    });
})();

function closeFAQOnOverlay(event) {
    // Close only if clicking on the overlay (not the content)
    if (event.target.id === 'faqModal') {
        toggleFAQ();
    }
}
