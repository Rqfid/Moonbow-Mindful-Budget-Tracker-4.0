/* ══════════════════════════════════════════════
   🏷️ AUTO-TAG RULES — Cerdas Mengingat Pola Kategori
   Saat user mengetik nama kategori custom (mis. "GrabFood")
   dan memilih emoji untuknya, pasangan itu diingat. Lain
   kali nama yang sama (atau mirip) diketik, sistem
   menawarkan emoji itu lagi lewat satu badge — tetap satu
   tap untuk konfirmasi, bukan auto-fill diam-diam, supaya
   user tetap yang memegang kendali penuh.
══════════════════════════════════════════════ */
var autoTagRules = {};

function loadAutoTagRules() {
    try {
        autoTagRules = JSON.parse(localStorage.getItem('moonbow_auto_rules')) || {};
    } catch (e) {
        autoTagRules = {};
    }
}

function saveAutoTagRule(name, emoji) {
    if (!name || !emoji) return;
    const key = name.toLowerCase().trim();
    if (!key) return;
    autoTagRules[key] = emoji;
    localStorage.setItem('moonbow_auto_rules', JSON.stringify(autoTagRules));
}

/** Dipanggil setiap kali user mengetik di field Nama Kategori custom */
function checkAutoTagSuggestion() {
    const nameInput = document.getElementById('customCategoryName');
    const emojiInput = document.getElementById('customCategoryEmoji');
    const badge = document.getElementById('autotagSuggestion');
    if (!nameInput || !badge) return;

    const key = nameInput.value.toLowerCase().trim();

    // Tidak menyarankan apa pun kalau field kosong, atau emoji sudah diisi
    // manual oleh user sendiri (tidak mau menimpa pilihan yang sedang dibuat)
    if (!key || (emojiInput.value && emojiInput.value.trim() !== '')) {
        badge.classList.remove('show');
        return;
    }

    const remembered = autoTagRules[key];
    if (remembered) {
        document.getElementById('autotagEmoji').textContent = remembered;
        document.getElementById('autotagLabel').textContent = remembered + ' ' + nameInput.value.trim();
        badge.classList.add('show');
    } else {
        badge.classList.remove('show');
    }
}

/** Tap pada badge saran — isi emoji secara eksplisit atas persetujuan user */
function applyAutoTagSuggestion() {
    const key = document.getElementById('customCategoryName').value.toLowerCase().trim();
    const remembered = autoTagRules[key];
    if (remembered) {
        document.getElementById('customCategoryEmoji').value = remembered;
    }
    document.getElementById('autotagSuggestion').classList.remove('show');
}

/* ══════════════════════════════════════════════
   🏦 SMART CSV IMPORTER — Migrasi Data dari Bank
   Membaca file mutasi rekening (format umum: Tanggal,
   Deskripsi, Debit, Kredit), lalu memetakan tiap baris
   ke weeklyCashFlow berdasarkan tanggalnya. Parsing
   CSV ditulis manual (bukan library eksternal) supaya
   app tetap single-file dan berjalan offline penuh.
══════════════════════════════════════════════ */
var _bankCsvParsedRows = []; // hasil parse yang menunggu konfirmasi user

/** Parser CSV sederhana — menangani quoted field (koma di dalam deskripsi) dan BOM */
function parseCsvText(text) {
    // Buang BOM (byte-order-mark) yang sering ada di file CSV ekspor Excel/bank
    text = text.replace(/^\uFEFF/, '');
    // Normalisasi line ending
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inQuotes) {
            if (c === '"') {
                if (text[i + 1] === '"') { field += '"'; i++; }
                else { inQuotes = false; }
            } else {
                field += c;
            }
        } else {
            if (c === '"') inQuotes = true;
            else if (c === ',' || c === ';') { row.push(field); field = ''; }
            else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
            else field += c;
        }
    }
    if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }

    return rows.filter(r => r.some(cell => cell.trim() !== ''));
}

/** Cari index kolom berdasarkan kata kunci yang cocok (case-insensitive, fuzzy) */
function findColumnIndex(headerRow, keywords) {
    for (let i = 0; i < headerRow.length; i++) {
        const cell = headerRow[i].toLowerCase().trim();
        if (keywords.some(kw => cell.includes(kw))) return i;
    }
    return -1;
}

/** Parse berbagai format tanggal umum Indonesia/bank → 'YYYY-MM-DD' atau null kalau gagal */
function parseIndonesianDate(str) {
    if (!str) return null;
    str = str.trim();

    // Format DD/MM/YYYY atau DD-MM-YYYY
    let m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (m) {
        let [, d, mo, y] = m;
        if (y.length === 2) y = '20' + y;
        const dt = new Date(parseInt(y), parseInt(mo) - 1, parseInt(d));
        if (!isNaN(dt.getTime())) return dt.toISOString().split('T')[0];
    }

    // Format YYYY-MM-DD (sudah ISO)
    m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) {
        const dt = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        if (!isNaN(dt.getTime())) return dt.toISOString().split('T')[0];
    }

    // Format "DD Mon YYYY" (mis. "15 Jan 2026")
    const MONTHS_ID = { jan:0, feb:1, mar:2, apr:3, mei:4, may:4, jun:5, jul:6, agu:7, aug:7,
                         sep:8, okt:9, oct:9, nov:10, des:11, dec:11 };
    m = str.toLowerCase().match(/^(\d{1,2})\s+([a-z]{3,})\s+(\d{4})/);
    if (m) {
        const moKey = m[2].slice(0, 3);
        if (MONTHS_ID.hasOwnProperty(moKey)) {
            const dt = new Date(parseInt(m[3]), MONTHS_ID[moKey], parseInt(m[1]));
            if (!isNaN(dt.getTime())) return dt.toISOString().split('T')[0];
        }
    }

    return null;
}

/** Parse nominal dari string bank Indonesia (mis. "150.000,00" atau "Rp 150,000.00") → number */
function parseIndonesianAmount(str) {
    if (!str) return 0;
    str = str.replace(/[^\d,.\-]/g, '').trim();
    if (!str) return 0;

    const lastComma = str.lastIndexOf(',');
    const lastDot   = str.lastIndexOf('.');

    if (lastComma !== -1 && lastDot !== -1) {
        // Ada KEDUA jenis separator — yang paling kanan adalah pemisah desimal
        if (lastComma > lastDot) {
            // format Indonesia: titik ribuan, koma desimal → "150.000,00"
            str = str.replace(/\./g, '').replace(',', '.');
        } else {
            // format umum: koma ribuan, titik desimal → "150,000.00"
            str = str.replace(/,/g, '');
        }
    } else if (lastComma !== -1 || lastDot !== -1) {
        // Hanya SATU jenis separator muncul. Nominal transaksi bank hampir tidak
        // pernah berupa pecahan rupiah (sen) — jadi satu titik/koma dengan tepat
        // 3 digit di belakangnya (mis. "50.000" atau "50,000") dianggap pemisah
        // ribuan, bukan desimal. Baru dianggap desimal kalau digit di belakangnya
        // BUKAN pas 3 (mis. "50.5" atau "50,00" untuk sen).
        const sep = lastComma !== -1 ? ',' : '.';
        const idx = lastComma !== -1 ? lastComma : lastDot;
        const decimalsPart = str.slice(idx + 1);
        const isThousandsGroup = decimalsPart.length === 3;

        if (isThousandsGroup) {
            str = str.split(sep).join('');
        } else {
            str = str.replace(sep, '.');
            if (sep === ',') str = str.replace(/\./g, ''); // titik lain (kalau ada) tetap ribuan
        }
    }
    // Kalau tidak ada koma maupun titik sama sekali, str sudah murni digit — lanjut apa adanya

    const num = parseFloat(str);
    return isNaN(num) ? 0 : Math.round(num);
}

function handleBankCsvFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
        moonAlert('File harus berformat .csv — ekspor dari aplikasi mobile banking-mu.', 'warning');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            processBankCsv(e.target.result);
        } catch (err) {
            moonAlert('Gagal membaca isi file. Pastikan formatnya sesuai ekspor CSV standar dari bank.', 'error');
        }
    };
    reader.onerror = function() {
        moonAlert('Gagal membaca file. Coba lagi.', 'error');
    };
    reader.readAsText(file);
}

function processBankCsv(csvText) {
    const rows = parseCsvText(csvText);
    if (rows.length < 2) {
        moonAlert('File CSV kosong atau tidak berisi data transaksi.', 'warning');
        return;
    }

    const header = rows[0];
    const dateIdx   = findColumnIndex(header, ['tanggal', 'date', 'tgl']);
    const descIdx   = findColumnIndex(header, ['deskripsi', 'keterangan', 'description', 'uraian', 'remark']);
    const debitIdx  = findColumnIndex(header, ['debit', 'debet', 'keluar', 'withdrawal']);
    const creditIdx = findColumnIndex(header, ['kredit', 'credit', 'masuk', 'deposit']);

    if (dateIdx === -1 || (debitIdx === -1 && creditIdx === -1)) {
        moonAlert('Kolom Tanggal, Debit, atau Kredit tidak terdeteksi. Pastikan file CSV punya header yang sesuai (mis. "Tanggal", "Debit", "Kredit").', 'error');
        return;
    }

    const dataRows = rows.slice(1);
    const parsed = [];
    let skippedBadDate = 0;
    let skippedNoAmount = 0;

    dataRows.forEach(cols => {
        const rawDate = cols[dateIdx] || '';
        const isoDate = parseIndonesianDate(rawDate);
        if (!isoDate) { skippedBadDate++; return; }

        const desc   = descIdx !== -1 ? (cols[descIdx] || '').trim() : '';
        const debit  = debitIdx  !== -1 ? parseIndonesianAmount(cols[debitIdx])  : 0;
        const credit = creditIdx !== -1 ? parseIndonesianAmount(cols[creditIdx]) : 0;

        if (debit <= 0 && credit <= 0) { skippedNoAmount++; return; }

        if (debit > 0) {
            parsed.push({ date: isoDate, desc, amount: debit, type: 'expense' });
        }
        if (credit > 0) {
            parsed.push({ date: isoDate, desc, amount: credit, type: 'income' });
        }
    });

    if (parsed.length === 0) {
        moonAlert('Tidak ada transaksi valid yang bisa dibaca dari file ini.', 'warning');
        return;
    }

    // ── Deteksi duplikat terhadap data yang sudah ada di weeklyCashFlow ──
    const DAYS = ['sun','mon','tue','wed','thu','fri','sat'];
    let duplicateCount = 0;
    const toImport = [];

    parsed.forEach(row => {
        const weekKey = getWeekKey(row.date);
        const dayKey  = DAYS[new Date(row.date).getDay()];
        const field   = row.type === 'income' ? 'incomeEntries' : 'expenseEntries';
        const existing = (weeklyCashFlow[weekKey] && weeklyCashFlow[weekKey][dayKey])
            ? (weeklyCashFlow[weekKey][dayKey][field] || [])
            : [];

        const isDup = existing.some(e =>
            e.amount === row.amount &&
            (e.categoryName || '').toLowerCase() === row.desc.toLowerCase()
        );

        if (isDup) { duplicateCount++; }
        else { toImport.push({ ...row, weekKey, dayKey }); }
    });

    _bankCsvParsedRows = toImport;
    showBankCsvPreview(parsed.length, toImport.length, duplicateCount, skippedBadDate, skippedNoAmount);
}

function showBankCsvPreview(total, willImport, duplicates, badDate, noAmount) {
    const body = document.getElementById('bankCsvBody');
    const confirmBtn = document.getElementById('bankCsvConfirmBtn');

    let issueLines = '';
    if (badDate > 0)  issueLines += `<div style="font-size:0.78em; color:var(--text-tertiary);"><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg> ${badDate} baris dilewati — format tanggal tidak dikenali</div>`;
    if (noAmount > 0) issueLines += `<div style="font-size:0.78em; color:var(--text-tertiary);"><svg class="icon" aria-hidden="true"><use href="#i-ban"></use></svg> ${noAmount} baris dilewati — tidak ada nominal Debit/Kredit</div>`;

    body.innerHTML = `
                <div style="text-align:center; padding:10px 0;">
                    <div style="font-size:2em; margin-bottom:6px;"><svg class="icon" aria-hidden="true"><use href="#i-building-2"></use></svg></div>
                    <div style="font-size:1.1em; font-weight:bold; color:var(--text-primary);">${total} transaksi ditemukan</div>
                </div>
                <div style="display:flex; flex-direction:column; gap:8px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:var(--bg-beige); border-radius:8px;">
                        <span style="font-size:0.85em; color:var(--text-secondary);"><svg class="icon" aria-hidden="true"><use href="#i-check-circle"></use></svg> Siap diimpor</span>
                        <span style="font-weight:bold; color:#4d8f7c;">${willImport}</span>
                    </div>
                    <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:var(--bg-beige); border-radius:8px;">
                        <span style="font-size:0.85em; color:var(--text-secondary);"><svg class="icon" aria-hidden="true"><use href="#i-repeat"></use></svg> Duplikat dilewati</span>
                        <span style="font-weight:bold; color:var(--text-tertiary);">${duplicates}</span>
                    </div>
                </div>
                ${issueLines ? `<div style="margin-top:4px;">${issueLines}</div>` : ''}
                <div style="font-size:0.76em; color:var(--text-tertiary); font-style:italic; text-align:center; margin-top:6px;">
                    Transaksi akan masuk sebagai entry Casual — kamu bisa mengelompokkan kategorinya nanti dari Cash Flow.
                </div>
            `;

    if (willImport === 0) {
        confirmBtn.style.display = 'none';
    } else {
        confirmBtn.style.display = 'block';
        confirmBtn.textContent = `Impor ${willImport} Transaksi`;
    }

    document.getElementById('bankCsvOverlay').classList.add('active');
}

function confirmBankCsvImport() {
    const rows = _bankCsvParsedRows;
    if (!rows || rows.length === 0) { closeBankCsvModal(); return; }

    const touchedWeeks = new Set();

    rows.forEach(row => {
        if (!weeklyCashFlow[row.weekKey]) weeklyCashFlow[row.weekKey] = {};
        if (!weeklyCashFlow[row.weekKey][row.dayKey]) {
            weeklyCashFlow[row.weekKey][row.dayKey] = { incomeEntries: [], expenseEntries: [], mood: '' };
        }

        // Auto-Tag Rules: kalau deskripsi ini pernah dipetakan ke kategori tertentu, pakai itu
        const tagKey = row.desc.toLowerCase().trim();
        const rememberedEmoji = autoTagRules[tagKey];

        const entry = {
            id: Date.now() + Math.floor(Math.random() * 1000),
            amount: row.amount,
            type: rememberedEmoji ? 'category' : 'casual',
            category: rememberedEmoji ? tagKey : '',
            categoryEmoji: rememberedEmoji || '',
            categoryName: row.desc || '',
            timestamp: new Date(row.date).toISOString(),
            source: 'bank_csv',
            sourceTag: 'Dari Impor Rekening'
        };

        const field = row.type === 'income' ? 'incomeEntries' : 'expenseEntries';
        weeklyCashFlow[row.weekKey][row.dayKey][field].push(entry);
        touchedWeeks.add(row.weekKey);
    });

    localStorage.setItem('weeklyCashFlow', JSON.stringify(weeklyCashFlow));

    // Refresh UI Cash Flow kalau minggu yang sedang dilihat termasuk yang terpengaruh
    if (currentWeekKey && touchedWeeks.has(currentWeekKey)) {
        loadWeekData(currentWeekKey);
    }

    // Refresh Annual Overview untuk tahun-tahun yang terpengaruh
    const affectedYears = new Set(rows.map(r => new Date(r.date).getFullYear()));
    affectedYears.forEach(year => {
        const cfMonthly = computeMonthlyFromCashFlow(year);
        const yearInput = document.getElementById('yearInput');
        if (yearInput && parseInt(yearInput.value) === year) {
            loadAnnualData(year); // reload tampilan kalau tahun ini sedang dibuka
        } else if (typeof annualOverview !== 'undefined') {
            // Simpan auto-fill senyap untuk tahun yang tidak sedang dibuka,
            // supaya saat user buka nanti datanya sudah siap
            if (!annualOverview[year]) annualOverview[year] = {};
            Object.keys(cfMonthly).forEach(mk => {
                const hasManual = annualOverview[year][mk] &&
                    (parseFloat(annualOverview[year][mk].income) > 0 || parseFloat(annualOverview[year][mk].expense) > 0);
                if (!hasManual && (cfMonthly[mk].income > 0 || cfMonthly[mk].expense > 0)) {
                    annualOverview[year][mk] = { income: Math.round(cfMonthly[mk].income), expense: Math.round(cfMonthly[mk].expense) };
                }
            });
            localStorage.setItem('annualOverview', JSON.stringify(annualOverview));
        }
    });

    closeBankCsvModal();
    moonAlert(`🏦 ${rows.length} transaksi berhasil diimpor ke Cash Flow.`, 'success');
    _bankCsvParsedRows = [];
}

function closeBankCsvModal() {
    document.getElementById('bankCsvOverlay').classList.remove('active');
}

function closeBankCsvOnOverlay(e) {
    if (e.target.id === 'bankCsvOverlay') closeBankCsvModal();
}

/* ══════════════════════════════════════════════
   📋 RECURRING TRANSACTION TEMPLATES
══════════════════════════════════════════════ */

var recurringTemplates = [];
var rtCurrentType = 'expense'; // default type for add form

function loadRecurringTemplates() {
    const saved = localStorage.getItem('moonbow_recurring');
    recurringTemplates = saved ? JSON.parse(saved) : [];
}

function saveRecurringTemplates() {
    localStorage.setItem('moonbow_recurring', JSON.stringify(recurringTemplates));
}

/* ══════════════════════════════════════════════
   🧠 SMART RECURRING TEMPLATE DETECTION
   Memindai 4 minggu terakhir di Cash Flow, mencari
   kombinasi nama kategori + jenis (income/expense)
   yang muncul ≥3 kali dengan nominal hampir sama
   (selisih <5% dari rata-rata). Kalau ditemukan dan
   belum ada template untuk itu, tawarkan lewat modal.
══════════════════════════════════════════════ */
function scanForRecurringPatterns() {
    loadRecurringTemplates(); // pastikan data template terbaru

    const days = ['sun','mon','tue','wed','thu','fri','sat'];

    // Kumpulkan 4 kunci minggu terakhir (termasuk minggu yang baru saja berakhir)
    const todayStr = new Date().toISOString().split('T')[0];
    const thisWeekKey = getWeekKey(todayStr);
    const weekKeys = [];
    for (let i = 0; i < 4; i++) {
        const d = new Date(thisWeekKey);
        d.setDate(d.getDate() - i * 7);
        weekKeys.push(d.toISOString().split('T')[0]);
    }

    // Kelompokkan entry berdasarkan (nama kategori + jenis) → daftar nominal
    const groups = {}; // key <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> { name, emoji, type, amounts: [] }

    weekKeys.forEach(wk => {
        const weekData = weeklyCashFlow[wk];
        if (!weekData) return;
        days.forEach(day => {
            if (!weekData[day]) return;
            ['incomeEntries', 'expenseEntries'].forEach(field => {
                const type = field === 'incomeEntries' ? 'income' : 'expense';
                (weekData[day][field] || []).forEach(entry => {
                    // Hanya entry berkategori dengan nama yang jelas — casual entry dilewati
                    // karena tidak punya nama yang bisa dijadikan pola berulang
                    if (!entry.categoryName || !entry.categoryName.trim()) return;
                    const nameKey = entry.categoryName.trim().toLowerCase();
                    const groupKey = type + '::' + nameKey;
                    if (!groups[groupKey]) {
                        groups[groupKey] = {
                            name: entry.categoryName.trim(),
                            emoji: entry.categoryEmoji || (type === 'income' ? '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>'),
                            type: type,
                            amounts: []
                        };
                    }
                    groups[groupKey].amounts.push(parseFloat(entry.amount) || 0);
                });
            });
        });
    });

    // Cek apakah nama ini sudah punya recurring template — jangan tawarkan yang sudah ada
    const existingNames = new Set(
        recurringTemplates.map(t => t.type + '::' + t.name.trim().toLowerCase())
    );

    // Cari kandidat: muncul ≥3 kali, dan nominal konsisten (selisih <5% dari rata-rata)
    const candidates = [];
    Object.entries(groups).forEach(([key, g]) => {
        if (g.amounts.length < 3) return;
        if (existingNames.has(key)) return;

        const avg = g.amounts.reduce((s, a) => s + a, 0) / g.amounts.length;
        if (avg <= 0) return;

        const isConsistent = g.amounts.every(a => Math.abs(a - avg) / avg < 0.05);
        if (!isConsistent) return;

        candidates.push({
            name: g.name,
            emoji: g.emoji,
            type: g.type,
            avgAmount: Math.round(avg),
            occurrences: g.amounts.length
        });
    });

    if (candidates.length === 0) return;

    // Urutkan berdasarkan jumlah kemunculan terbanyak, tawarkan satu per satu
    candidates.sort((a, b) => b.occurrences - a.occurrences);
    offerRecurringCandidate(candidates, 0);
}

/** Tawarkan kandidat pola satu per satu lewat modal — lanjut ke kandidat berikutnya setelah dijawab */
function offerRecurringCandidate(candidates, index) {
    if (index >= candidates.length) return;
    const c = candidates[index];
    const typeLabel = c.type === 'income' ? 'pemasukan' : 'pengeluaran';

    _moonOpen(
        '<svg class="icon" aria-hidden="true"><use href="#i-brain"></use></svg>',
        'Pola Rutin Terdeteksi',
        c.emoji + ' ' + c.name + '\n' +
        'Muncul ' + c.occurrences + ' kali dalam 4 minggu terakhir, selalu sekitar Rp ' + formatRupiah(c.avgAmount) + '.\n\n' +
        'Sepertinya ini ' + typeLabel + ' rutin. Simpan sebagai Recurring Template supaya tidak perlu dicatat manual tiap minggu?',
        [
            {
                label: 'Lewati',
                cls: '',
                fn: function() {
                    _moonClose();
                    setTimeout(function() { offerRecurringCandidate(candidates, index + 1); }, 400);
                }
            },
            {
                label: 'Simpan Template',
                cls: 'primary',
                fn: function() {
                    _moonClose();
                    const template = {
                        id:     'rt_' + Date.now() + '_' + index,
                        emoji:  c.emoji,
                        name:   c.name,
                        amount: c.avgAmount,
                        type:   c.type,
                        day:    'everyday'
                    };
                    recurringTemplates.push(template);
                    saveRecurringTemplates();
                    moonAlert('🔁 "' + c.name + '" disimpan sebagai Recurring Template.', 'success');
                    setTimeout(function() { offerRecurringCandidate(candidates, index + 1); }, 400);
                }
            }
        ]
    );
}
