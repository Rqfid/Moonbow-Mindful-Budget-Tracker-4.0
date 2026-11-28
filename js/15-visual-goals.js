/* ══════════════════════════════════════════════════════════════
   🖼️ VISUAL GOALS → SAVING TRACKER

   Alurnya — keputusan SELALU di tangan user, tidak ada yang dibuat otomatis:
     1. Tap & tahan gambar di Visual Goals → jadi prioritas (fitur lama, tidak diubah).
     2. Moonbow menawarkan lewat dialog kecil: "Jadikan target tabungan?"
        Nama impian + estimasi harga sudah terisi dari "pembacaan" gambar, tapi bisa diubah.
     3. Kalau user setuju → kolom Tujuan Menabung & Target di Saving Tracker terisi,
        dan kartu goal-nya membawa gambar yang sama. Kalau tidak → tidak ada yang berubah.
     4. Harga berubah? Ubah di Saving Tracker atau di dialog ini — keduanya saling sinkron,
        dan Moonbow mencatat kapan terakhir harganya dicek.

   TENTANG "MEMBACA GAMBAR"
   Moonbow murni offline (tanpa server), jadi tidak ada model AI yang melihat piksel foto.
   Yang dibaca: (a) nama file gambar saat diunggah, (b) catatan user sendiri (tujuan
   menabung, wishlist, reward), (c) katalog estimasi harga kecil di file ini.
   Kalau tidak ada yang cocok, user cukup mengetik 2–3 huruf dan Moonbow menyarankan
   nama + harga. Titik sambung untuk pembaca yang lebih pintar di masa depan:
   vgReadGoal(meta) — cukup ganti isinya, bagian lain tidak perlu disentuh.

   DATA
   • mbGalleryMeta (localStorage 'mbGalleryMeta') — sejajar index dengan mbGallery:
       { id, hint, name, price, priceAt, src, ref, goalId, asked }
       src  : '' | 'file' | 'catalog' | 'history' | 'user'  (dari mana nama/harga berasal)
       ref  : nama entri katalog (kalau src = 'catalog')
       asked: dialog tawaran sudah pernah muncul (supaya tidak menagih terus)
   • savingGoals[i] mendapat field opsional: visualId, priceAt, priceSrc
     — sumber kebenaran nama & target tetap goal-nya; meta hanya menyimpan salinan draft.
   Karena Export/Import Moonbow menyalin seluruh isi localStorage, key baru ini ikut
   tercadangkan otomatis.
══════════════════════════════════════════════════════════════ */

const VG_META_KEY   = 'mbGalleryMeta';
const VG_STALE_DAYS = 45;              // lewat ini, harga dianggap "mungkin sudah berubah"
const VG_MAX_PRICE  = 999999999999;    // sama dengan batas di saveSavingData()

let mbGalleryMeta = [];                // sejajar (index) dengan mbGallery
let _vgIdx        = null;              // index gambar yang sedang dibuka di dialog
let _vgMode       = 'offer';           // 'offer' (belum terhubung) | 'linked' | 'done' (goal sudah diarsipkan)
let _vgOpenedAt   = 0;                 // untuk mengabaikan tap tak sengaja tepat setelah dialog muncul
let _vgPick       = null;              // bacaan/saran yang sedang dipakai di dialog
let _vgSuggList   = [];
let _vgBusy       = false;
let _vgPrevOverflow = '';
let _vgIndex      = null;

/* ══════════════════════════════════════════════
   KATALOG ESTIMASI (offline)
   n = nama, p = estimasi (Rp), lo/hi = kisaran bila ada, k = nama lain / ejaan yang mungkin
   dipakai sebagai nama file, g = kategori umum (kisaran kasar), t = catatan sumber.

   Motor: harga OTR Jakarta dari daftar harga yang terbit Jan–Nov 2026, dibulatkan.
   Selain motor: kisaran kasar saja — sengaja lebar, karena harganya sangat bergantung
   varian & toko. Semua hanyalah titik awal; user bebas mengubahnya.
══════════════════════════════════════════════ */
const VG_CATALOG = [
    // ── Motor ──
    { n:'Honda CRF150L',      p:37700000, lo:35900000, hi:39800000, t:'OTR Jakarta 2026', k:['crf150l','crf 150 l','crf150','crf 150'] },
    { n:'Honda CRF250 Rally', p:96500000, t:'OTR Jakarta 2026', k:['crf250 rally','crf250rally','crf 250 rally','crf250','crf 250'] },
    { n:'Yamaha WR155R',      p:39700000, t:'OTR Jakarta 2026', k:['wr155r','wr 155 r','wr155','wr 155'] },
    { n:'Kawasaki KLX150',    p:38400000, lo:34800000, hi:41000000, t:'OTR Jakarta 2026', k:['klx150','klx 150','klx'] },
    { n:'Kawasaki D-Tracker', p:78100000, t:'OTR Jakarta 2026', k:['d tracker','dtracker','d-tracker'] },
    { n:'Honda PCX160',       p:34800000, lo:34800000, hi:41400000, t:'OTR Jakarta 2026', k:['pcx160','pcx 160','pcx'] },
    { n:'Honda ADV160',       p:37900000, lo:37900000, hi:42500000, t:'OTR Jakarta 2026', k:['adv160','adv 160','adv'] },
    { n:'Yamaha NMAX 155',    p:32200000, lo:32200000, hi:33200000, t:'OTR Jakarta 2026', k:['nmax','n max','nmax 155','nmax155'] },
    { n:'Yamaha Aerox 155',   p:28900000, lo:28900000, hi:32100000, t:'OTR Jakarta 2026', k:['aerox','aerox 155','aerox155'] },
    { n:'Yamaha Lexi LX 155', p:27900000, lo:27900000, hi:32500000, t:'OTR Jakarta 2026', k:['lexi','lexi lx 155','lexi155'] },
    { n:'Honda Vario 160',    p:28500000, t:'OTR Jakarta 2026', k:['vario160','vario 160','vario evo','vario evo 160'] },
    { n:'Honda Vario 125',    p:24800000, lo:24800000, hi:26800000, t:'OTR Jakarta 2026', k:['vario125','vario 125'] },
    { n:'Honda Stylo 160',    p:29200000, lo:29200000, hi:32200000, t:'OTR Jakarta 2026', k:['stylo','stylo160','stylo 160'] },
    { n:'Honda Scoopy',       p:23400000, t:'OTR Jakarta 2026', k:['scoopy'] },
    { n:'Honda Genio',        p:20800000, t:'OTR Jakarta 2026', k:['genio'] },
    { n:'Honda BeAT',         p:19400000, lo:19400000, hi:20300000, t:'OTR Jakarta 2026', k:['beat','beat street'] },
    { n:'Yamaha Fazzio',      p:23100000, t:'OTR Jakarta 2026', k:['fazzio'] },
    // ── Kategori umum (kisaran kasar) ──
    { n:'Motor baru',         p:30000000, lo:19000000, hi:45000000, g:1, k:['motor','sepeda motor','motor baru','motor matic','skutik','matic','motor trail','motor sport'] },
    { n:'Mobil baru',         p:250000000, lo:150000000, hi:500000000, g:1, k:['mobil','car','mobil baru'] },
    { n:'iPhone',             p:20000000, lo:14000000, hi:32000000, g:1, k:['iphone','i phone','iphone 17','iphone 16','iphone 15'] },
    { n:'Samsung Galaxy S',   p:15000000, lo:10000000, hi:25000000, g:1, k:['galaxy s','samsung galaxy','samsung s25','samsung s24','samsung s26'] },
    { n:'Smartphone',         p:5000000, lo:2000000, hi:15000000, g:1, k:['smartphone','handphone','ponsel'] },
    { n:'MacBook Air',        p:19000000, lo:16000000, hi:26000000, g:1, k:['macbook air','macbook'] },
    { n:'MacBook Pro',        p:32000000, lo:25000000, hi:60000000, g:1, k:['macbook pro'] },
    { n:'Laptop',             p:12000000, lo:6000000, hi:30000000, g:1, k:['laptop','notebook'] },
    { n:'iPad',               p:9000000, lo:6500000, hi:25000000, g:1, k:['ipad'] },
    { n:'PlayStation 5',      p:8000000, lo:6500000, hi:10000000, g:1, k:['ps5','playstation 5','playstation5','ps 5'] },
    { n:'Nintendo Switch',    p:5000000, lo:3500000, hi:8000000, g:1, k:['nintendo switch','nintendo','switch oled'] },
    { n:'Kamera mirrorless',  p:15000000, lo:8000000, hi:40000000, g:1, k:['mirrorless','kamera','camera','sony a7','canon eos r','fujifilm'] },
    { n:'Apple Watch',        p:6500000, lo:4000000, hi:14000000, g:1, k:['apple watch','smartwatch'] },
    { n:'AirPods',            p:3500000, lo:2000000, hi:6500000, g:1, k:['airpods','airpod'] },
    { n:'Sepeda',             p:5000000, lo:2000000, hi:30000000, g:1, k:['sepeda','road bike','roadbike','mtb','sepeda lipat'] },
    { n:'Brompton',           p:30000000, lo:22000000, hi:45000000, g:1, k:['brompton'] },
    { n:'Gitar',              p:5000000, lo:1500000, hi:30000000, g:1, k:['gitar','guitar','fender','ibanez'] },
    { n:'Liburan ke Bali',    p:7000000, lo:4000000, hi:15000000, g:1, k:['bali','liburan bali'] },
    { n:'Liburan ke Jepang',  p:25000000, lo:18000000, hi:40000000, g:1, k:['jepang','japan','tokyo','kyoto','osaka'] },
    { n:'Liburan ke Korea',   p:18000000, lo:12000000, hi:30000000, g:1, k:['korea','seoul'] },
    { n:'Liburan ke Eropa',   p:45000000, lo:30000000, hi:80000000, g:1, k:['eropa','europe','paris','london','swiss','italia'] },
    { n:'Umroh',              p:32000000, lo:26000000, hi:50000000, g:1, k:['umroh','umrah'] },
    { n:'DP rumah',           p:100000000, lo:30000000, hi:300000000, g:1, k:['dp rumah','rumah','kpr','rumah impian'] },
    { n:'Renovasi rumah',     p:50000000, lo:15000000, hi:200000000, g:1, k:['renovasi','kitchen set'] },
    { n:'Pernikahan',         p:100000000, lo:30000000, hi:300000000, g:1, k:['nikah','menikah','pernikahan','wedding','resepsi'] }
];

/* ══════════════════════════════════════════════
   UTIL TEKS
══════════════════════════════════════════════ */
function vgNorm(s) {
    return String(s || '').toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ').trim();
}

function vgTitleCase(s) {
    return String(s || '').replace(/\S+/g, function(w) { return w.charAt(0).toUpperCase() + w.slice(1); });
}

function vgParsePrice(str) {
    const digits = String(str || '').replace(/\D/g, '').slice(0, 12);
    const n = digits ? parseInt(digits, 10) : 0;
    return Math.min(n, VG_MAX_PRICE);
}

// "Rp 35,9–39,8 jt"
function vgRangeText(lo, hi) {
    if (!lo || !hi || hi <= lo) return '';
    const big  = hi >= 1e9;
    const div  = big ? 1e9 : 1e6;
    const fmt  = function(v) { return (Math.round(v / div * 10) / 10).toString().replace('.', ','); };
    return 'Rp ' + fmt(lo) + '–' + fmt(hi) + (big ? ' M' : ' jt');
}

function vgDaysSince(ts) {
    return ts ? Math.max(0, Math.floor((Date.now() - ts) / 86400000)) : null;
}

function vgAgoLabel(ts) {
    const d = vgDaysSince(ts);
    if (d === null) return '';
    if (d === 0)  return 'hari ini';
    if (d === 1)  return 'kemarin';
    if (d < 30)   return d + ' hari lalu';
    if (d < 365)  return Math.floor(d / 30) + ' bulan lalu';
    return 'lebih dari setahun lalu';
}

function vgSavedOf(goal) {
    return Object.values((goal && goal.amounts) || {}).reduce(function(s, a) { return s + (parseFloat(a) || 0); }, 0);
}

/* Nama file → petunjuk. Nama bawaan kamera/screenshot/WhatsApp tidak bercerita apa-apa,
   jadi dibuang; nama yang ditulis manusia ("honda-crf150l-2024.jpg") dipertahankan. */
function vgHintFromFilename(fileName) {
    if (!fileName) return '';
    let s = String(fileName).replace(/\.[a-z0-9]{2,5}$/i, '');
    s = s.replace(/\(\d+\)\s*$/, '').replace(/[_\-.+]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return '';

    // Nama buatan mesin → buang seluruhnya
    if (/^(img|dsc|dscn|dscf|pxl|mvimg|vid|screenshot|screen ?shot|scr|wa|whatsapp|received|signal|telegram|snapchat|picsart|fb img|instagram|pict)\b/i.test(s)) return '';
    // Awalan umum buatan manusia → buang awalannya saja
    s = s.replace(/^(image|images|photo|foto|gambar|pic|picture|download|unduhan|unnamed|untitled)\b[\s\d]*/i, '').trim();

    const letters = (s.match(/[a-z]/gi) || []).length;
    if (letters < 3) return '';
    if (/^[0-9a-f ]{16,}$/i.test(s) && /\d/.test(s)) return '';            // hash hex
    if (letters / s.replace(/ /g, '').length < 0.4) return '';             // kebanyakan angka
    return s.toLowerCase().slice(0, 60);
}

/* ══════════════════════════════════════════════
   META GALERI
══════════════════════════════════════════════ */
function vgNewId() {
    return 'vg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function vgCleanMeta(m) {
    m = (m && typeof m === 'object') ? m : {};
    return {
        id:      (typeof m.id === 'string' && m.id) ? m.id : vgNewId(),
        hint:    String(m.hint || '').slice(0, 60),
        name:    String(m.name || '').slice(0, 80),
        price:   Math.max(0, Math.min(VG_MAX_PRICE, parseFloat(m.price) || 0)),
        priceAt: parseFloat(m.priceAt) || 0,
        src:     String(m.src || '').slice(0, 12),
        ref:     String(m.ref || '').slice(0, 60),
        goalId:  (m.goalId === null || m.goalId === undefined) ? null : m.goalId,
        asked:   !!m.asked
    };
}

function vgSaveMeta() {
    try {
        localStorage.setItem(VG_META_KEY, JSON.stringify(mbGalleryMeta));
    } catch (e) {
        console.warn('Visual Goals: gagal menyimpan meta', e);
    }
}

// Memastikan meta selalu sejajar dengan mbGallery (juga untuk data lama / hasil impor cadangan lama).
function vgInit() {
    let raw = [];
    try { raw = JSON.parse(localStorage.getItem(VG_META_KEY) || '[]'); } catch (e) { raw = []; }
    if (!Array.isArray(raw)) raw = [];
    const n = Array.isArray(mbGallery) ? mbGallery.length : 0;
    const next = [];
    for (let i = 0; i < n; i++) next.push(vgCleanMeta(raw[i]));
    const changed = JSON.stringify(next) !== JSON.stringify(raw);
    mbGalleryMeta = next;
    if (changed) vgSaveMeta();
}

function vgIndexById(id) {
    for (let i = 0; i < mbGalleryMeta.length; i++) if (mbGalleryMeta[i].id === id) return i;
    return -1;
}

// Goal yang terhubung ke gambar ini (atau null). Tautan yang sudah putus dirapikan di sini.
function vgGoalFor(meta) {
    if (!meta || meta.goalId === null || meta.goalId === undefined) return null;
    const g = savingGoals.find(function(x) { return String(x.id) === String(meta.goalId); });
    if (g && g.visualId === meta.id) return g;
    meta.goalId = null;
    vgSaveMeta();
    return null;
}

function vgClearGoalLink(goal) {
    if (!goal) return;
    delete goal.visualId;
    delete goal.priceAt;
    delete goal.priceSrc;
}

// ── Hook dari galeri Moodboard (10-moodboard.js) ──
function vgOnImageAdded(fileName) {
    mbGalleryMeta.push(vgCleanMeta({ hint: vgHintFromFilename(fileName) }));
    vgSaveMeta();
}

function vgOnImageDeleted(idx) {
    const meta = mbGalleryMeta[idx];
    mbGalleryMeta.splice(idx, 1);
    if (meta) vgDetachGoalOf(meta);
    vgSaveMeta();
}

function vgOnGalleryCleared() {
    mbGalleryMeta.forEach(vgDetachGoalOf);
    mbGalleryMeta = [];
    vgSaveMeta();
}

// Gambarnya dihapus → goal tetap utuh (nama, target, progres), hanya tidak lagi membawa gambar.
function vgDetachGoalOf(meta) {
    if (!meta || meta.goalId === null || meta.goalId === undefined) return;
    const g = savingGoals.find(function(x) { return String(x.id) === String(meta.goalId); });
    if (g && g.visualId === meta.id) {
        vgClearGoalLink(g);
        saveToLocalStorage();
        vgRenderGoalVisual(g.id);
    }
}

/* ══════════════════════════════════════════════
   CATATAN USER SENDIRI (sumber saran paling dipercaya)
══════════════════════════════════════════════ */
function vgHistoryItems() {
    const out = [];
    const push = function(name, price, label) {
        name  = String(name || '').trim();
        price = parseFloat(price) || 0;
        if (name.length < 3 || price <= 0) return;
        out.push({ n: name.slice(0, 80), p: price, label: label });
    };
    try {
        savingGoals.forEach(function(g) { push(g.purpose, g.target, 'tujuan menabungmu'); });
        const wants = (window.intentionData && Array.isArray(window.intentionData.wants)) ? window.intentionData.wants : [];
        wants.forEach(function(w) { push(w.name, w.price, 'wishlist-mu'); });
        personalRewards.forEach(function(r) { push(r.reward, r.cost, 'daftar reward-mu'); });
    } catch (e) { /* data lama yang bentuknya tak terduga — abaikan saja */ }
    return out;
}

/* ══════════════════════════════════════════════
   PEMBACA & SARAN
══════════════════════════════════════════════ */
function vgPickFromCatalog(e) {
    return { name: e.n, price: e.p, src: 'catalog', ref: e.n, lo: e.lo || 0, hi: e.hi || 0, t: e.t || '', generic: !!e.g, label: '' };
}

function vgPickFromHistory(h) {
    return { name: h.n, price: h.p, src: 'history', ref: '', lo: 0, hi: 0, t: '', generic: false, label: h.label || 'catatanmu sendiri' };
}

function vgPickFromMeta(meta, name, price, src) {
    if (src === 'catalog' && meta.ref) {
        const e = VG_CATALOG.find(function(x) { return x.n === meta.ref; });
        if (e) return vgPickFromCatalog(e);
    }
    if (src === 'history') return { name: name, price: price, src: 'history', ref: '', lo: 0, hi: 0, t: '', generic: false, label: 'catatanmu sendiri' };
    if (src === 'file')    return { name: name, price: price, src: 'file',    ref: '', lo: 0, hi: 0, t: '', generic: false, label: '' };
    return null;
}

function vgIndex() {
    if (_vgIndex) return _vgIndex;
    _vgIndex = VG_CATALOG.map(function(e) {
        const keys = [], seen = {};
        [e.n].concat(e.k || []).forEach(function(t) {
            const s = vgNorm(t);
            if (!s || seen[s]) return;
            seen[s] = 1;
            keys.push({ s: s, c: s.replace(/ /g, ''), digit: /\d/.test(s) });
        });
        const toks = [];
        keys.forEach(function(k) {
            k.s.split(' ').forEach(function(w) { if (toks.indexOf(w) === -1) toks.push(w); });
        });
        return { e: e, keys: keys, toks: toks };
    });
    return _vgIndex;
}

// Cocokkan sepotong teks (mis. petunjuk dari nama file) dengan catatan user, lalu katalog.
function vgMatchText(text) {
    const tn = vgNorm(text);
    if (tn.length < 3) return null;
    const spaced  = ' ' + tn + ' ';
    const compact = tn.replace(/ /g, '');
    let best = null;
    const consider = function(score, pick) {
        if (!best || score > best.score) best = { score: score, pick: pick };
    };

    vgHistoryItems().forEach(function(h) {
        const hn = vgNorm(h.n);
        if (hn.length < 3) return;
        if (spaced.indexOf(' ' + hn + ' ') !== -1) consider(300 + hn.length, vgPickFromHistory(h));
        else if (tn.length >= 4 && (' ' + hn + ' ').indexOf(spaced) !== -1) consider(250 + tn.length, vgPickFromHistory(h));
    });

    vgIndex().forEach(function(it) {
        it.keys.forEach(function(k) {
            let score = 0;
            if (spaced.indexOf(' ' + k.s + ' ') !== -1) score = 100 + k.s.length;
            else if (k.digit && k.c.length >= 4 && compact.indexOf(k.c) !== -1) score = 60 + k.c.length;   // "crf150l" tanpa spasi
            if (!score) return;
            if (it.e.g) score -= 40;           // kategori umum kalah dari model yang spesifik
            consider(score, vgPickFromCatalog(it.e));
        });
    });
    return best ? best.pick : null;
}

/* TITIK SAMBUNG — "membaca" satu gambar.
   Sekarang: nama file → catatan user → katalog. Kalau suatu hari ada pembaca yang lebih
   pintar (mis. AI yang melihat isi foto), cukup ganti isi fungsi ini; bentuk hasilnya
   ({name, price, src, ref, lo, hi, t, generic, label}) tetap sama. */
function vgReadGoal(meta) {
    const empty = { name: '', price: 0, src: '', ref: '', lo: 0, hi: 0, t: '', generic: false, label: '' };
    if (!meta || !meta.hint) return empty;
    const hit = vgMatchText(meta.hint);
    if (hit) return hit;
    return { name: vgTitleCase(meta.hint), price: 0, src: 'file', ref: '', lo: 0, hi: 0, t: '', generic: false, label: '' };
}

// Saran saat user mengetik nama (awalan kata / potongan kode model, mis. "crf1" → CRF150L).
function vgSuggest(query, limit) {
    const qn = vgNorm(query);
    if (qn.length < 2) return [];
    const qt = qn.split(' ');
    const qc = qn.replace(/ /g, '');
    const found = [], seen = {};
    const add = function(pick, score) {
        const key = vgNorm(pick.name);
        if (seen[key]) return;
        seen[key] = 1;
        found.push({ pick: pick, score: score });
    };

    vgHistoryItems().forEach(function(h) {
        const hn = vgNorm(h.n);
        const words = hn.split(' ');
        const ok = hn.indexOf(qn) !== -1 || qt.every(function(t) { return words.some(function(w) { return w.indexOf(t) === 0; }); });
        if (ok) add(vgPickFromHistory(h), 300 + (hn.indexOf(qn) === 0 ? 40 : 0));
    });

    vgIndex().forEach(function(it) {
        const okTokens  = qt.every(function(t) {
            return it.toks.some(function(w) { return w.indexOf(t) === 0; }) ||
                   (t.length >= 3 && it.keys.some(function(k) { return k.c.indexOf(t) !== -1; }));
        });
        const okCompact = qc.length >= 3 && it.keys.some(function(k) { return k.c.indexOf(qc) !== -1; });
        if (!okTokens && !okCompact) return;
        let score = 100;
        if (it.keys.some(function(k) { return k.s.indexOf(qn) === 0; })) score += 40;
        if (!it.e.g) score += 20;
        add(vgPickFromCatalog(it.e), score);
    });

    found.sort(function(a, b) { return b.score - a.score; });
    return found.slice(0, limit || 4).map(function(f) { return f.pick; });
}

// Draft yang ditampilkan di tile prioritas sebelum user memutuskan.
function vgDraftFor(meta) {
    if (meta.name || meta.price) return { name: meta.name, price: meta.price };
    const r = vgReadGoal(meta);
    return { name: r.name, price: r.price };
}

/* ══════════════════════════════════════════════
   TILE DI GALERI (keterangan pada gambar prioritas)
══════════════════════════════════════════════ */
function vgTileExtras(idx, isPriority) {
    return '<div class="vg-extras" data-vg-i="' + idx + '">' + vgTileExtrasInner(idx, isPriority) + '</div>';
}

function vgTileExtrasInner(idx, isPriority) {
    const meta = mbGalleryMeta[idx];
    if (!meta) return '';
    const goal = vgGoalFor(meta);
    const gem  = '<svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg>';

    if (!isPriority) {
        return goal ? '<span class="vg-linked-badge" aria-hidden="true">' + gem + '</span>' : '';
    }

    let main, sub;
    if (goal) {
        const saved  = vgSavedOf(goal);
        const target = parseFloat(goal.target) || 0;
        const pct    = target > 0 ? Math.min(Math.round(saved / target * 100), 100) : 0;
        main = gem + ' ' + escapeHTML(goal.purpose || 'Tujuan Menabung');
        if (goal.archived) {
            sub = '<svg class="icon icon-phase" aria-hidden="true"><use href="#i-phase-full"></use></svg> Tercapai';
        } else if (target > 0) {
            sub = pct + '% · ' + escapeHTML(formatRupiahCompact(saved)) + ' dari ' + escapeHTML(formatRupiahCompact(target));
        } else {
            sub = 'Di Saving Tracker · harga belum diisi';
        }
    } else {
        const draft = vgDraftFor(meta);
        if (draft.name) {
            main = escapeHTML(draft.name);
            sub  = (draft.price > 0 ? '± ' + escapeHTML(formatRupiahCompact(draft.price)) + ' · ' : '') + 'Jadikan target tabungan?';
        } else {
            main = 'Jadikan target tabungan?';
            sub  = 'Kamu yang memutuskan';
        }
    }

    return '<div class="vg-tile-bar" ontouchstart="event.stopPropagation()" onmousedown="event.stopPropagation()" ' +
           'onclick="event.stopPropagation(); vgOpenSheet(' + idx + ')">' +
               '<div class="vg-tile-text"><div class="vg-tile-main">' + main + '</div><div class="vg-tile-sub">' + sub + '</div></div>' +
               '<span class="vg-tile-go"><svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></span>' +
           '</div>';
}

// Perbarui keterangan tile tanpa menggambar ulang gambarnya.
function vgRefreshTiles() {
    document.querySelectorAll('#galleryGrid .vg-extras').forEach(function(el) {
        const i = parseInt(el.getAttribute('data-vg-i'), 10);
        if (isNaN(i)) return;
        el.innerHTML = vgTileExtrasInner(i, i === mbPriorityIndex);
    });
}

/* Dipanggil saat gambar BARU saja dijadikan prioritas. Hanya menawarkan — tidak membuat apa pun. */
function vgOfferSendToSaving(idx) {
    const meta = mbGalleryMeta[idx];
    if (!meta) return;
    if (vgGoalFor(meta)) return;      // sudah terhubung
    if (meta.asked) return;           // sudah pernah ditawari; tombol di tile tetap tersedia
    // Beri jeda supaya jari sempat terangkat — tap tak sengaja tidak mengenai dialog.
    setTimeout(function() {
        if (mbPriorityIndex !== idx) return;                              // keburu dilepas dari prioritas
        if (document.getElementById('vgOverlay').classList.contains('active')) return;
        vgOpenSheet(idx);
    }, 450);
}

/* ══════════════════════════════════════════════
   DIALOG KEPUTUSAN
══════════════════════════════════════════════ */
function vgOpenSheet(idx) {
    const meta = mbGalleryMeta[idx];
    if (!meta) return;
    _vgIdx  = idx;
    _vgBusy = false;

    const goal = vgGoalFor(meta);
    _vgMode = !goal ? 'offer' : (goal.archived ? 'done' : 'linked');

    let name = '', price = 0, pick = null;
    if (goal) {
        name  = goal.purpose || '';
        price = parseFloat(goal.target) || 0;
        pick  = vgPickFromMeta(meta, name, price, goal.priceSrc || meta.src);
    } else if (meta.name || meta.price) {
        name  = meta.name;
        price = meta.price;
        pick  = vgPickFromMeta(meta, name, price, meta.src);
    } else {
        const r = vgReadGoal(meta);
        name  = r.name;
        price = r.price;
        pick  = r.name ? r : null;
    }
    _vgPick = pick;

    const nameEl  = document.getElementById('vgName');
    const priceEl = document.getElementById('vgPrice');
    nameEl.value  = name;
    priceEl.value = price > 0 ? formatRupiah(price) : '';
    nameEl.disabled = priceEl.disabled = (_vgMode === 'done');
    nameEl.classList.remove('vg-shake');

    document.getElementById('vgThumb').innerHTML =
        '<img src="' + escapeAttr(mbGallery[idx] || '') + '" alt="Gambar impian">';

    const title = document.getElementById('vgTitle');
    const sub   = document.getElementById('vgSub');
    if (_vgMode === 'offer') {
        title.textContent = 'Jadikan target tabungan?';
        sub.textContent   = 'Kamu yang memutuskan. Kalau belum siap, tutup saja — gambarnya tetap jadi prioritas.';
    } else if (_vgMode === 'linked') {
        title.textContent = 'Sudah ada di Saving Tracker';
        sub.textContent   = 'Harga berubah? Ubah di sini — target di Saving Tracker ikut diperbarui.';
    } else {
        title.textContent = 'Perjalanan ini sudah selesai';
        sub.textContent   = 'Impian ini sudah tercapai dan tersimpan di Perjalanan Selesai.';
    }

    vgRenderProgress(goal);
    vgRenderActions();
    vgRenderSugg();
    vgRenderNotes();

    const overlay = document.getElementById('vgOverlay');
    _vgPrevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    _vgOpenedAt = Date.now();
    overlay.classList.add('active');

    // Kalau nama sudah terisi, jangan memunculkan keyboard — biarkan user membaca dulu.
    if (_vgMode === 'offer' && !name) setTimeout(function() { nameEl.focus(); }, 320);
}

function vgOverlayClick(e) {
    if (e.target.id !== 'vgOverlay') return;
    if (Date.now() - _vgOpenedAt < 500) return;      // abaikan tap sisa dari tap-tahan tadi
    vgCloseSheet();
}

function vgCloseSheet(saveDraft) {
    const overlay = document.getElementById('vgOverlay');
    if (!overlay.classList.contains('active')) return;

    // Menutup tanpa mengirim: simpan apa yang sudah diketik sebagai draft, dan catat bahwa
    // tawaran sudah pernah muncul (supaya tidak menagih setiap kali gambar ini dijadikan prioritas).
    if (saveDraft !== false && _vgMode === 'offer' && _vgIdx !== null && mbGalleryMeta[_vgIdx]) {
        const meta  = mbGalleryMeta[_vgIdx];
        const name  = document.getElementById('vgName').value.trim().slice(0, 80);
        const price = vgParsePrice(document.getElementById('vgPrice').value);
        meta.name  = name;
        meta.price = price;
        meta.src   = vgDraftSrc(name, price);
        meta.ref   = (_vgPick && _vgPick.src === 'catalog' && _vgPick.name === name) ? _vgPick.ref : '';
        meta.asked = true;
        vgSaveMeta();
    }

    overlay.classList.remove('active');
    document.body.style.overflow = _vgPrevOverflow;
    _vgIdx = null;
    vgRefreshTiles();
}

// Asal nama/harga untuk draft: tetap "catalog/history/file" selama user tidak mengubahnya.
function vgDraftSrc(name, price) {
    const p = _vgPick;
    if (p && p.name === name && (!price || p.price === price)) return p.src;
    return (name || price) ? 'user' : '';
}

// Asal angka harga untuk disimpan di goal.
function vgPriceSrc(price) {
    if (!price) return '';
    if (_vgPick && _vgPick.price === price && (_vgPick.src === 'catalog' || _vgPick.src === 'history')) return _vgPick.src;
    return 'user';
}

function vgRenderProgress(goal) {
    const box = document.getElementById('vgProgress');
    if (!goal) { box.innerHTML = ''; return; }
    const saved  = vgSavedOf(goal);
    const target = parseFloat(goal.target) || 0;
    const pct    = target > 0 ? Math.min(Math.round(saved / target * 100), 100) : 0;
    box.innerHTML =
        '<div class="vg-bar"><span style="width:' + pct + '%"></span></div>' +
        '<div class="vg-progress-text">' + (target > 0
            ? pct + '% · Rp ' + formatRupiah(saved) + ' dari Rp ' + formatRupiah(target)
            : 'Rp ' + formatRupiah(saved) + ' terkumpul · harga belum diisi') + '</div>';
}

function vgRenderActions() {
    const act  = document.getElementById('vgActions');
    const open = document.getElementById('vgOpenSaving');
    if (_vgMode === 'offer') {
        act.innerHTML =
            '<button type="button" class="moon-btn" onclick="vgCloseSheet()">Nanti saja</button>' +
            '<button type="button" class="moon-btn primary" onclick="vgConfirmSend()">Kirim ke Saving Tracker</button>';
        open.style.display = 'none';
    } else if (_vgMode === 'linked') {
        act.innerHTML =
            '<button type="button" class="moon-btn" onclick="vgCloseSheet()">Tutup</button>' +
            '<button type="button" class="moon-btn primary" onclick="vgConfirmUpdate()">Simpan perubahan</button>';
        open.style.display = 'block';
    } else {
        act.innerHTML = '<button type="button" class="moon-btn" onclick="vgCloseSheet()">Tutup</button>';
        open.style.display = 'block';
    }
}

function vgRenderSugg() {
    const box = document.getElementById('vgSugg');
    if (_vgMode === 'done') { box.innerHTML = ''; _vgSuggList = []; return; }
    const q = document.getElementById('vgName').value;
    const qn = vgNorm(q);
    _vgSuggList = vgSuggest(q, 4).filter(function(s) { return vgNorm(s.name) !== qn; });
    box.innerHTML = _vgSuggList.map(function(s, i) {
        return '<button type="button" class="vg-chip" onclick="vgApplySuggestion(' + i + ')">' + escapeHTML(s.name) +
               (s.price ? ' <small>' + escapeHTML(formatRupiahCompact(s.price)) + '</small>' : '') + '</button>';
    }).join('');
}

function vgApplySuggestion(i) {
    const s = _vgSuggList[i];
    if (!s) return;
    document.getElementById('vgName').value  = s.name;
    document.getElementById('vgPrice').value = s.price ? formatRupiah(s.price) : '';
    _vgPick = s;
    vgRenderSugg();
    vgRenderNotes();
}

function vgOnNameInput() {
    vgRenderSugg();
    vgRenderNotes();
}

// Kolom harga: tampil bertitik ribuan (37.700.000), posisi kursor dijaga saat mengetik.
function vgOnPriceInput(el) {
    const pos = el.selectionStart || 0;
    const digitsBefore = el.value.slice(0, pos).replace(/\D/g, '').length;
    const digits = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12);
    el.value = digits ? formatRupiah(parseInt(digits, 10)) : '';

    let seen = 0, newPos = 0;
    while (newPos < el.value.length && seen < digitsBefore) {
        if (/\d/.test(el.value.charAt(newPos))) seen++;
        newPos++;
    }
    try { el.setSelectionRange(newPos, newPos); } catch (e) { /* tidak semua input mendukung */ }
    vgRenderNotes();
}

function vgRenderNotes() {
    const name  = document.getElementById('vgName').value.trim();
    const price = vgParsePrice(document.getElementById('vgPrice').value);
    const pick  = _vgPick;

    // Catatan di bawah nama: dari mana nama ini berasal
    let nn = '';
    if (pick && pick.name && name === pick.name) {
        if (pick.src === 'file')         nn = 'Diambil dari nama file gambar — cek lagi ya.';
        else if (pick.src === 'history') nn = 'Dari ' + (pick.label || 'catatanmu sendiri') + '.';
        else if (pick.src === 'catalog') nn = 'Cocok dengan daftar estimasi Moonbow.';
    } else if (!name && _vgMode === 'offer') {
        nn = 'Moonbow belum bisa mengenali isi foto, jadi ketik saja nama impiannya — nanti dicocokkan dengan perkiraan harga.';
    }
    document.getElementById('vgNameNote').textContent = nn;

    // Catatan di bawah harga: angka ringkas (menangkap salah ketik jumlah nol) + asal estimasi
    let pn = '';
    if (!price) {
        pn = (_vgMode === 'offer') ? 'Boleh dikosongkan dulu — target bisa diisi nanti.' : '';
    } else {
        pn = '<b>' + escapeHTML(formatRupiahCompact(price)) + '</b>';
        if (pick && pick.price === price && pick.src === 'catalog') {
            const range = vgRangeText(pick.lo, pick.hi);
            pn += ' · ' + (pick.generic ? 'kisaran kasar' : 'perkiraan') +
                  (range ? ' (kisaran ' + escapeHTML(range) + ')' : '') +
                  (pick.t ? ' · ' + escapeHTML(pick.t) : '') +
                  '. Harga bisa berubah — ubah kapan saja.';
        } else if (pick && pick.price === price && pick.src === 'history') {
            pn += ' · dari catatanmu sendiri. Ubah kalau sudah berbeda.';
        } else {
            pn += ' · harga dari kamu.';
        }
    }
    document.getElementById('vgPriceNote').innerHTML = pn;
}

function vgShake(el) {
    el.classList.remove('vg-shake');
    void el.offsetWidth;                  // restart animasi
    el.classList.add('vg-shake');
    el.focus();
}

/* ── Kirim ke Saving Tracker (hanya setelah user menekan tombolnya) ── */
function vgConfirmSend() {
    if (_vgBusy) return;
    const meta = mbGalleryMeta[_vgIdx];
    if (!meta) { vgCloseSheet(false); return; }

    const nameEl = document.getElementById('vgName');
    const name   = nameEl.value.trim().slice(0, 80);
    if (!name) { vgShake(nameEl); return; }
    _vgBusy = true;

    const price = vgParsePrice(document.getElementById('vgPrice').value);
    const ref   = (_vgPick && _vgPick.src === 'catalog' && _vgPick.name === name) ? _vgPick.ref : '';
    const goal  = vgLinkAndFill(meta, name, price, vgPriceSrc(price), ref);

    vgCloseSheet(false);
    setTimeout(function() {
        vgGoToSaving(goal.id);
        moonAlert('Target tabungan dibuat — bisa kamu ubah kapan saja.', 'success');
    }, 250);
}

// Mengisi kolom Saving Tracker: pakai kartu kosong yang sudah ada (bukan menambah kartu kosong
// yang menganggur), atau membuat kartu baru. Lalu menautkannya ke gambar.
function vgLinkAndFill(meta, name, price, priceSrc, ref) {
    let goal = vgGoalFor(meta);
    if (!goal) {
        goal = savingGoals.find(function(g) {
            return !g.archived && !g.visualId &&
                   !String(g.purpose || '').trim() && !(parseFloat(g.target) > 0) &&
                   !Object.keys(g.amounts || {}).length;
        });
        if (!goal) goal = createSavingGoalFromLink(name, price > 0 ? price : '');
    }
    vgWriteGoalFields(goal, name, price);

    goal.visualId = meta.id;
    goal.priceAt  = Date.now();
    goal.priceSrc = priceSrc || '';

    meta.goalId  = goal.id;
    meta.name    = name;
    meta.price   = price;
    meta.src     = priceSrc || '';
    meta.ref     = ref || '';
    meta.priceAt = goal.priceAt;
    meta.asked   = true;

    saveToLocalStorage();
    vgSaveMeta();
    updateSavingProgress(goal.id, true);
    refreshLinkSelectors();
    vgRenderGoalVisual(goal.id);
    return goal;
}

// Menulis nama & target ke data goal sekaligus ke kolom yang sudah tergambar di Saving Tracker.
function vgWriteGoalFields(goal, name, price) {
    goal.purpose = name;
    goal.target  = price > 0 ? price : '';
    const pEl = document.getElementById('savingPurpose-' + goal.id);
    const tEl = document.getElementById('targetAmount-' + goal.id);
    if (pEl) pEl.value = name;
    if (tEl) tEl.value = price > 0 ? price : '';
}

/* ── Simpan perubahan nama/harga dari dialog (goal sudah terhubung) ── */
function vgConfirmUpdate() {
    if (_vgBusy) return;
    const meta = mbGalleryMeta[_vgIdx];
    const goal = meta ? vgGoalFor(meta) : null;
    if (!meta || !goal) { vgCloseSheet(false); return; }

    const nameEl = document.getElementById('vgName');
    const name   = nameEl.value.trim().slice(0, 80);
    if (!name) { vgShake(nameEl); return; }
    _vgBusy = true;

    const price    = vgParsePrice(document.getElementById('vgPrice').value);
    const oldPrice = parseFloat(goal.target) || 0;
    vgWriteGoalFields(goal, name, price);
    if (price !== oldPrice) {
        goal.priceAt  = Date.now();
        goal.priceSrc = vgPriceSrc(price);
    }
    meta.name    = name;
    meta.price   = price;
    meta.src     = goal.priceSrc || '';
    meta.ref     = (_vgPick && _vgPick.src === 'catalog' && _vgPick.name === name) ? _vgPick.ref : meta.ref;
    meta.priceAt = goal.priceAt || 0;

    saveToLocalStorage();
    vgSaveMeta();
    updateSavingProgress(goal.id, true);
    refreshLinkSelectors();
    vgUpdateGoalPriceLine(goal.id);

    vgCloseSheet(false);
    moonAlert('Perubahan disimpan — Saving Tracker ikut diperbarui.', 'success');
}

function vgOpenSavingFromSheet() {
    const meta = mbGalleryMeta[_vgIdx];
    const goal = meta ? vgGoalFor(meta) : null;
    vgCloseSheet(false);
    if (goal) setTimeout(function() { vgGoToSaving(goal.id); }, 250);
}

// Pindah ke Saving Tracker dan menyorot kartu goal-nya sebentar.
function vgGoToSaving(goalId) {
    // Sidebar ikut ditandai (showPage sendiri hanya menandai tab saat dipanggil dari klik tab)
    document.querySelectorAll('.sidebar-item').forEach(function(item) {
        item.classList.toggle('active', /navigateToPage\('saving'\)/.test(item.getAttribute('onclick') || ''));
    });
    showPage('saving');
    setTimeout(function() {
        const block = document.getElementById('saving-block-' + goalId);
        if (!block) return;
        // Kartu goal itu tinggi (grid bulan), jadi yang disejajarkan adalah bagian ATAS-nya —
        // gambar, nama, dan target — bukan tengahnya.
        const top = Math.max(0, block.getBoundingClientRect().top + window.pageYOffset - 110);
        try { window.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, top); }
        block.classList.add('vg-goal-flash');
        setTimeout(function() { block.classList.remove('vg-goal-flash'); }, 2600);
    }, 380);
}

/* ══════════════════════════════════════════════
   SISI SAVING TRACKER
══════════════════════════════════════════════ */
// Strip gambar di atas kartu goal (hanya untuk goal yang berasal dari Visual Goals).
function vgRenderGoalVisual(goalId) {
    const host = document.getElementById('vgGoalVisual-' + goalId);
    if (!host) return;
    const goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!goal || !goal.visualId) { host.innerHTML = ''; return; }

    const idx  = vgIndexById(goal.visualId);
    const meta = idx >= 0 ? mbGalleryMeta[idx] : null;
    if (!meta || !mbGallery[idx]) {
        // Gambarnya sudah tidak ada — lepas tautan; goal-nya sendiri tetap utuh.
        vgClearGoalLink(goal);
        saveToLocalStorage();
        host.innerHTML = '';
        return;
    }
    if (meta.goalId === null || meta.goalId === undefined) {
        meta.goalId = goal.id;
        vgSaveMeta();
    } else if (String(meta.goalId) !== String(goal.id)) {
        // Gambar ini sudah dipakai goal lain.
        vgClearGoalLink(goal);
        saveToLocalStorage();
        host.innerHTML = '';
        return;
    }

    host.innerHTML =
        '<div class="vg-goal-visual">' +
            '<div class="vg-goal-main">' +
                '<img class="vg-goal-thumb" src="' + escapeAttr(mbGallery[idx]) + '" alt="Gambar impian" decoding="async">' +
                '<div class="vg-goal-info">' +
                    '<div class="vg-goal-tag"><svg class="icon" aria-hidden="true"><use href="#i-image"></use></svg> Dari Visual Goals</div>' +
                    '<div class="vg-goal-price" id="vgGoalPrice-' + goalId + '"></div>' +
                '</div>' +
            '</div>' +
            '<div class="vg-goal-actions">' +
                '<button type="button" class="vg-pill" onclick="vgFocusPrice(' + goalId + ')">Perbarui harga</button>' +
                '<button type="button" class="vg-pill" onclick="vgConfirmPriceSame(' + goalId + ')">Masih sama</button>' +
            '</div>' +
        '</div>';
    vgUpdateGoalPriceLine(goalId);
}

function vgUpdateGoalPriceLine(goalId) {
    const el   = document.getElementById('vgGoalPrice-' + goalId);
    const goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!el || !goal) return;
    const target = parseFloat(goal.target) || 0;
    if (!(target > 0)) {
        el.textContent = 'Harga belum diisi — isi di kolom Target.';
        el.classList.remove('stale');
        return;
    }
    const days  = vgDaysSince(goal.priceAt);
    const stale = days === null || days >= VG_STALE_DAYS;
    el.textContent = 'Estimasi harga · ' + (goal.priceAt ? 'dicek ' + vgAgoLabel(goal.priceAt) : 'belum pernah dicek') +
                     (stale ? ' — harganya mungkin sudah berubah.' : '');
    el.classList.toggle('stale', stale);
}

// "Perbarui harga" → langsung ke kolom Target di kartu yang sama.
function vgFocusPrice(goalId) {
    const el = document.getElementById('targetAmount-' + goalId);
    if (!el) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* abaikan */ }
    el.focus();
    if (el.select) el.select();
}

// "Masih sama" → user sudah mengecek, harganya tidak berubah.
function vgConfirmPriceSame(goalId) {
    const goal = savingGoals.find(function(g) { return g.id === goalId; });
    if (!goal) return;
    if (!(parseFloat(goal.target) > 0)) { vgFocusPrice(goalId); return; }
    goal.priceAt = Date.now();
    const idx = goal.visualId ? vgIndexById(goal.visualId) : -1;
    if (idx >= 0) { mbGalleryMeta[idx].priceAt = goal.priceAt; vgSaveMeta(); }
    saveToLocalStorage();
    vgUpdateGoalPriceLine(goalId);
    moonAlert('Oke, harga ditandai masih sama hari ini.', 'success');
}

// Dipanggil setiap saveSavingData(): salin nama & harga ke gambar sebagai draft cadangan,
// dan catat tanggal cek harga hanya kalau angka targetnya benar-benar berubah.
function vgOnGoalSaved(goal, prevTarget) {
    if (!goal || !goal.visualId) return;
    const now = parseFloat(goal.target) || 0;
    if (now !== prevTarget) {
        goal.priceAt  = Date.now();
        goal.priceSrc = now > 0 ? 'user' : '';
    }
    const idx = vgIndexById(goal.visualId);
    if (idx >= 0) {
        const m = mbGalleryMeta[idx];
        m.name    = String(goal.purpose || '').slice(0, 80);
        m.price   = now;
        m.priceAt = goal.priceAt || 0;
        if (now !== prevTarget) m.src = goal.priceSrc;
        vgSaveMeta();
    }
    if (now !== prevTarget) vgUpdateGoalPriceLine(goal.id);
}

// Goal di-reset (nama, target, progres dikosongkan) → lepas dari gambar, draft ikut dikosongkan.
function vgUnlinkGoal(goalId) {
    const goal = savingGoals.find(function(g) { return g.id === goalId; });
    vgClearGoalLink(goal);
    mbGalleryMeta.forEach(function(m) {
        if (String(m.goalId) === String(goalId)) {
            m.goalId = null; m.name = ''; m.price = 0; m.src = ''; m.ref = ''; m.priceAt = 0;
        }
    });
    vgSaveMeta();
    vgRenderGoalVisual(goalId);
    vgRefreshTiles();
}

// Goal dihapus → gambar kembali jadi gambar biasa (draft nama/harga tetap tersimpan).
function vgOnGoalRemoved(goalId) {
    let touched = false;
    mbGalleryMeta.forEach(function(m) {
        if (String(m.goalId) === String(goalId)) { m.goalId = null; touched = true; }
    });
    if (touched) { vgSaveMeta(); vgRefreshTiles(); }
}

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const overlay = document.getElementById('vgOverlay');
        if (overlay && overlay.classList.contains('active')) vgCloseSheet();
    }
});

// Dijalankan saat file ini dimuat: mbGallery (10-moodboard.js) sudah ada, dan
// renderAllSavingGoals() di window.onload nanti sudah bisa membaca meta.
vgInit();
