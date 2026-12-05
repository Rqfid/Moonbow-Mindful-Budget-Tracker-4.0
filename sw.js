/* ══════════════════════════════════════════════
   🌙 MOONBOW — SERVICE WORKER
   Tujuan: app tetap terbuka saat sinyal hilang, tanpa pernah menyajikan
   versi lama ketika internet ada.

   Strategi — "jaringan dulu, salinan sebagai cadangan":
   • Online                      → ambil berkas terbaru dari server, simpan salinannya.
   • Offline / sinyal > 3 detik  → pakai salinan terakhir yang tersimpan.
   Jadi setelah deploy ke Vercel, versi baru langsung muncul di muat-ulang
   berikutnya — nomor VERSION di bawah tidak wajib dinaikkan agar update sampai
   (dipakai hanya untuk menamai & membersihkan cache lama).

   Service worker TIDAK menyentuh data pengguna (localStorage): ia hanya
   menyimpan salinan berkas app (HTML, CSS, JS, ikon).
══════════════════════════════════════════════ */
const VERSION = '17-2-25';
const CACHE   = 'moonbow-' + VERSION;
const NETWORK_TIMEOUT_MS = 3000;   // batas tunggu normal sebelum memakai salinan
const SLOW_TIMEOUT_MS    = 700;    // begitu jaringan terbukti lambat, berkas berikutnya tak perlu menunggu selama itu
const SLOW_MEMORY_MS     = 20000;  // berapa lama "jaringan lambat" diingat
let slowUntil = 0;

// Daftar awal untuk "siap offline sejak kunjungan pertama". Berkas yang tidak ada di sini
// tetap disimpan otomatis begitu pernah dibuka saat online.
const SHELL = [
    './',
    'index.html',
    'manifest.webmanifest',
    'css/01-base.css',
    'css/02-core-components.css',
    'css/03-cashflow.css',
    'css/04-faq-hint-modal.css',
    'css/05-sidebar-quote.css',
    'css/06-reflection.css',
    'css/07-tooltip-river-view.css',
    'css/08-annual.css',
    'css/09-moodboard.css',
    'css/10-moment-seed-modal.css',
    'css/11-welcome-onboarding.css',
    'css/12-rewards.css',
    'css/13-pickers.css',
    'css/14-modal-icons.css',
    'css/15-shell-theme-dial.css',
    'css/16-rewards-redesign.css',
    'css/17-annual-redesign.css',
    'css/18-reflection-redesign.css',
    'css/19-visual-goals.css',
    'css/20-shell-floating.css',
    'css/21-cashflow-redesign.css',
    'css/22-intention-redesign.css',
    'js/01-state-and-data.js',
    'js/02-reflection-prompts.js',
    'js/03-reflection-features.js',
    'js/04-savings-helpers-theme.js',
    'js/05-page-hints.js',
    'js/06-autotag-csv-recurring.js',
    'js/07-recurring-dial.js',
    'js/08-pickers.js',
    'js/09-cashflow-river-insights.js',
    'js/10-moodboard.js',
    'js/11-info-tip-and-rewards.js',
    'js/12-annual-overview.js',
    'js/13-modals-sw-init.js',
    'js/14-automation-onboarding.js',
    'js/15-visual-goals.js',
    'js/16-modern-ui.js',
    'icons/apple-touch-icon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png'
];

self.addEventListener('install', function(event) {
    event.waitUntil((async function() {
        const cache = await caches.open(CACHE);
        // allSettled: satu berkas yang hilang tidak boleh menggagalkan seluruh instalasi
        await Promise.allSettled(SHELL.map(function(url) {
            return cache.add(new Request(url, { cache: 'reload' }));
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', function(event) {
    event.waitUntil((async function() {
        // Buang cache versi lama (termasuk 'moonbow-v1' dari service worker sebelumnya)
        const names = await caches.keys();
        await Promise.all(names
            .filter(function(n) { return n.indexOf('moonbow-') === 0 && n !== CACHE; })
            .map(function(n) { return caches.delete(n); }));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', function(event) {
    const req = event.request;
    if (req.method !== 'GET') return;                              // simpan/kirim data: bukan urusan SW
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;               // font/CDN pihak lain: biarkan browser
    if (url.pathname.slice(-6) === '/sw.js') return;               // sw.js selalu diperiksa langsung oleh browser
    event.respondWith(networkFirst(req));
});

async function networkFirst(req) {
    const cache = await caches.open(CACHE);
    const isNav = req.mode === 'navigate';

    // Request baru + 'no-cache' → selalu divalidasi ke server, bukan ke cache HTTP browser
    const live = fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }))
        .then(function(res) {
            if (res && res.ok && res.type === 'basic') cache.put(req.url, res.clone());
            return res;
        });

    // Tanpa ini, memuat app di sinyal buruk menunggu 3 detik untuk HTML LALU 3 detik lagi untuk
    // tiap CSS/JS. Setelah satu kali habis waktu, sisanya cukup menunggu sebentar.
    const limit = Date.now() < slowUntil ? SLOW_TIMEOUT_MS : NETWORK_TIMEOUT_MS;
    const timeout = new Promise(function(_, reject) {
        setTimeout(function() { reject(new Error('timeout')); }, limit);
    });

    try {
        const res = await Promise.race([live, timeout]);
        slowUntil = 0;                          // jaringan ternyata cepat
        return isNav ? cleanRedirect(res) : res;
    } catch (err) {
        if (err && err.message === 'timeout') slowUntil = Date.now() + SLOW_MEMORY_MS;
        const cached = await findCached(cache, req, isNav);
        if (cached) {
            live.catch(function() {});          // biarkan unduhan di latar belakang menyegarkan cache
            return cached;
        }
        return live;                            // tak ada salinan: tunggu jaringan apa adanya
    }
}

async function findCached(cache, req, isNav) {
    let hit = await cache.match(req.url, { ignoreVary: true });
    if (!hit && isNav) {
        // Halaman dibuka dengan parameter/alamat lain → tetap sajikan app-nya
        hit = await cache.match(new URL('index.html', self.registration.scope).href, { ignoreVary: true }) ||
              await cache.match(self.registration.scope, { ignoreVary: true });
    }
    return hit;
}

// Navigasi tidak boleh dijawab dengan respons hasil redirect — bangun ulang respons bersih
function cleanRedirect(res) {
    if (!res || !res.redirected) return res;
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers });
}
