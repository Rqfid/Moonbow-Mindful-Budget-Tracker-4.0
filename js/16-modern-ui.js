/* ══════════════════════════════════════════════
   🌙 UI MODERN — navigasi pekan Cash Flow, penanda hari ini, tombol melayang
   Pasangan dari css/20-shell-floating.css dan css/21-cashflow-redesign.css.
   Tidak mengubah cara data disimpan: semua perpindahan pekan tetap lewat
   updateWeekRange() yang sudah ada (menyimpan pekan lama, memuat pekan baru).
══════════════════════════════════════════════ */

// Tombol ‹ › di navigator pekan: geser tanggal ±7 hari
function cfShiftWeek(delta) {
    const el = document.getElementById('weekDate');
    if (!el) return;
    // Hitung murni dalam UTC dari string YYYY-MM-DD supaya aman dari pergeseran zona waktu / DST
    const base = el.value ? new Date(el.value + 'T00:00:00Z') : new Date();
    base.setUTCDate(base.getUTCDate() + delta * 7);
    el.value = base.toISOString().split('T')[0];
    updateWeekRange();
}

// "Kembali ke minggu ini"
function cfGoThisWeek() {
    const el = document.getElementById('weekDate');
    if (!el) return;
    const t = new Date();
    el.value = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    updateWeekRange();
}

// Tandai kartu hari ini (emas) bila pekan yang sedang dibuka mencakup hari ini;
// kalau tidak, tampilkan tombol untuk kembali ke minggu ini.
function cfMarkToday() {
    const rows = document.querySelectorAll('#cfTableWrap .table > .table-row');   // [0] = judul kolom, [1..7] = Sun..Sat
    rows.forEach(function(r) { r.classList.remove('cf-today'); });
    const btn = document.getElementById('cfWeekToday');
    if (typeof currentWeekKey === 'undefined' || !currentWeekKey) { if (btn) btn.hidden = true; return; }
    const sunday = new Date(currentWeekKey + 'T00:00:00');                       // hari Minggu pekan ini (kunci pekan milik app)
    const today  = new Date(); today.setHours(0, 0, 0, 0);
    const diff   = Math.round((today - sunday) / 86400000);
    const inWeek = diff >= 0 && diff <= 6;
    if (inWeek && rows[diff + 1]) rows[diff + 1].classList.add('cf-today');
    if (btn) btn.hidden = inWeek;
}

/* Tombol melayang menyingkir saat menggulir ke bawah, muncul lagi saat menggulir ke atas.
   Dulu tombol-tombol itu menimpa konten (tanggal, ikon info, tepi tabel) di setiap halaman. */
(function initFloatingAutoHide() {
    let anchorY = window.pageYOffset || 0;
    let ticking = false;
    function update() {
        ticking = false;
        const y = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
        const body = document.body;
        if (y < 90)                   { body.classList.remove('fab-hidden'); anchorY = y; }
        else if (y > anchorY + 12)    { body.classList.add('fab-hidden');    anchorY = y; }   // turun → sembunyi
        else if (y < anchorY - 12)    { body.classList.remove('fab-hidden'); anchorY = y; }   // naik → tampil
    }
    window.addEventListener('scroll', function() {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
})();

// Nama yang dibacakan pembaca layar untuk kotak isian & pil mood. Label kecil "Income / Expense / Mood"
// di tampilan dibuat lewat CSS, jadi tidak ikut terbaca tanpa atribut ini.
(function labelCashflowControls() {
    const names = { sun: 'Minggu', mon: 'Senin', tue: 'Selasa', wed: 'Rabu', thu: 'Kamis', fri: 'Jumat', sat: 'Sabtu' };
    Object.keys(names).forEach(function(d) {
        const set = function(id, label) { const el = document.getElementById(id); if (el) el.setAttribute('aria-label', label); };
        set(d + '-in',       'Pemasukan hari ' + names[d]);
        set(d + '-out',      'Pengeluaran hari ' + names[d]);
        set(d + '-mood-btn', 'Mood hari ' + names[d]);
    });
})();
