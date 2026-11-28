/* ══════════════════════════════════════════
   💭 FINANCIAL REFLECTION — REVAMPED
══════════════════════════════════════════ */

// ── State ──
/* ══════════════════════════════════════════
   💭 FINANCIAL REFLECTION — 3 MODE SYSTEM
   360 unique prompts: 30 × 4 pools × 3 modes
══════════════════════════════════════════ */

let currentReflectionMode = 'daily';
let currentReflectionMood = '';
let currentPromptIndices  = [0, 0, 0, 0];
let reflectionJournal     = JSON.parse(localStorage.getItem('reflectionJournal')) || [];

/* ─────────────────────────────────────────
   PROMPT BANKS — 360 total
───────────────────────────────────────── */
const PROMPT_BANKS = {

    /* ══ HARIAN (Daily) ══ */
    daily: [
        /* Pool 1 — Syukur / Momen Positif Hari Ini */
        [
            "Pembelian apa hari ini yang benar-benar berguna buatmu, bukan cuma menyenangkan sesaat?",
            "Apakah cara uangmu mengalir hari ini sejalan dengan nilai hidup yang paling kamu pegang?",
            "Tindakan kecil apa hari ini yang kamu lakukan sebagai bentuk merawat dirimu secara finansial?",
            "Apa yang kamu pilih untuk TIDAK beli hari ini — dan bagaimana rasanya?",
            "Di mana kemurahan hati, sekecil apapun, muncul dalam harimu?",
            "Kelimpahan apa yang sebenarnya sudah ada dalam hidupmu, yang hari ini mengingatkanmu?",
            "Momen mana hari ini yang terasa bebas secara finansial, walau sebentar?",
            "Apa yang kamu bayar hari ini yang benar-benar membawa ketenangan atau kenyamanan?",
            "Kebiasaan finansial apa yang kamu jaga hari ini, meski itu sulit?",
            "Kapan momen hari ini kamu merasa 'cukup'?",
            "Pembelian paling sederhana hari ini bicara apa soal kebutuhanmu yang sesungguhnya?",
            "Di mana kesabaran menang melawan dorongan impulsif hari ini?",
            "Pengeluaran hari ini mengungkap apa tentang dirimu yang sedang bertumbuh?",
            "Kebenaran finansial apa yang kamu hormati hari ini, walau diam-diam?",
            "Momen mana hari ini yang menunjukkan kamu semakin baik mengelola uang?",
            "Apa yang kamu ciptakan, simpan, atau lindungi hari ini secara finansial?",
            "Keputusan apa hari ini yang akan disyukuri oleh dirimu di masa depan?",
            "Di mana kesadaran penuh muncul dalam dompetmu hari ini?",
            "Uang membantumu hadir untuk apa hari ini?",
            "Batasan finansial apa yang berhasil kamu jaga hari ini?",
            "Apa yang terasa lebih ringan secara finansial hari ini dibanding setahun lalu?",
            "Hal tidak perlu apa yang kamu lewatkan hari ini — dan apa artinya?",
            "Transaksi mana hari ini yang paling bermakna?",
            "Apa yang hari ini ambil darimu secara uang, dan apa yang ia berikan balik secara nilai?",
            "Apa yang kamu investasikan hari ini — meski bukan uang?",
            "Bagaimana pilihan hari ini mencerminkan nilai finansial yang kamu pegang sekarang?",
            "Momen mana hari ini yang mengingatkanmu kenapa kamu melakukan semua ini?",
            "Apa hal finansial yang sebenarnya kamu syukuri, tapi jarang kamu akui?",
            "Kemenangan kecil apa hari ini yang pantas mendapat apresiasi lebih dari yang kamu berikan?",
            "Bagaimana pilihan finansial hari ini mencerminkan kepedulian — untuk dirimu atau orang lain?"
        ],
        /* Pool 2 — Pencapaian Kecil Hari Ini */
        [
            "Kemenangan kecil apa yang terjadi dalam keuanganmu hari ini?",
            "Apakah kamu mengecek angka-angkamu hari ini? Bagaimana rasanya?",
            "Tugas finansial apa yang kamu selesaikan atau majukan hari ini?",
            "Di mana kesadaran muncul sebelum kamu membeli sesuatu hari ini?",
            "Dorongan apa yang berhasil kamu tahan sebelum bertindak hari ini?",
            "Apa yang kamu lakukan hari ini yang tidak akan dilakukan oleh dirimu di masa lalu?",
            "Seberapa dekat pengeluaran nyatamu hari ini dengan niat awalmu?",
            "Bagaimana rasanya menahan diri hari ini, secara fisik?",
            "Percakapan finansial apa yang kamu lakukan hari ini — dengan dirimu sendiri atau orang lain?",
            "Satu hal apa yang kamu lakukan untuk melindungi kesehatan finansialmu hari ini?",
            "Pertanyaan soal uang apa yang kamu hadapi dengan jujur hari ini?",
            "Apa yang kamu putuskan untuk TIDAK masukkan ke wishlist hari ini?",
            "Di mana kamu memilih kualitas pengalaman dibanding kuantitas belanja hari ini?",
            "Kebiasaan finansial apa, sekecil apapun, yang kamu banggakan karena berhasil dilanjutkan hari ini?",
            "Seberapa sadar kamu akan pemicu belanjamu hari ini?",
            "Seperti apa 'cukup untuk hari ini' menurutmu?",
            "Apa yang kamu pilih untuk penasaran, bukan cemas, hari ini?",
            "Neraca keuangan hari ini bicara apa soal rasa hormatmu pada diri sendiri?",
            "Apa yang kamu lakukan hari ini yang membuat besok sedikit lebih ringan secara finansial?",
            "Seberapa hadir kamu secara penuh saat bertransaksi hari ini?",
            "Apa yang kamu hemat hari ini — uang, energi, atau waktu?",
            "Tindakan finansial apa, sekecil apapun, yang memajukanmu hari ini?",
            "Di mana disiplin dan kelembutan hadir bersamaan dalam hidup finansialmu hari ini?",
            "Apa yang kamu latih hari ini dalam hubunganmu dengan uang?",
            "Masalah finansial apa yang berhasil kamu hindari karena bertindak sadar hari ini?",
            "Berapa nilai kesadaran finansialmu hari ini dari skala 1-10 — dan kenapa?",
            "Di mana kamu hadir sebagai sosok yang sedang kamu tuju secara finansial hari ini?",
            "Apa yang hari ini ajarkan soal ritme belanjamu?",
            "Langkah apa — sekecil apapun — yang kamu ambil menuju kebebasan finansial hari ini?",
            "Kebiasaan finansial apa yang terasa sedikit lebih alami hari ini dibanding kemarin?"
        ],
        /* Pool 3 — Tantangan / Godaan Hari Ini */
        [
            "Apa yang memicumu belanja karena emosi hari ini — kalau ada?",
            "Adakah momen hari ini di mana uang terasa membebani? Apa penyebabnya?",
            "Pembelian apa hari ini yang mungkin akan kamu sesali nanti?",
            "Di mana kamu menghindar untuk melihat keuanganmu hari ini — dan kenapa?",
            "Kebohongan apa yang kamu katakan ke dirimu sendiri soal suatu pembelian hari ini?",
            "Keinginan apa yang muncul hari ini yang sebenarnya bukan soal barangnya?",
            "Di mana perbandingan atau tekanan sosial memengaruhi belanjamu hari ini?",
            "Ketakutan finansial apa yang muncul hari ini, walau sebentar?",
            "Apa yang kamu belanjakan berlebihan hari ini, dan emosi apa di baliknya?",
            "Di mana kepraktisan mengalahkan niat awalmu hari ini?",
            "Ketidaknyamanan finansial apa yang kamu bius hari ini?",
            "Apa yang kamu lihat sambil scroll dan hampir kamu beli hari ini?",
            "Di mana pikiran 'sekali ini aja' muncul hari ini?",
            "Apa yang membuat sulit untuk tetap on-track secara finansial hari ini?",
            "Apa yang akan dikatakan dirimu besok soal pilihan finansial hari ini?",
            "Di mana kamu merasa kekurangan hari ini — padahal sebenarnya tidak perlu?",
            "Kebiasaan apa yang muncul otomatis hari ini yang ingin kamu ubah?",
            "Adakah pembelian hari ini yang berasal dari rasa bosan, kesepian, atau menghindar?",
            "Kebenaran finansial apa yang hampir kamu hindari hari ini?",
            "Di mana nilai hidupmu dan dompetmu bertabrakan hari ini?",
            "Pola belanja hari ini apa yang siap kamu telaah dengan jujur?",
            "Momen paling impulsif hari ini menghabiskan apa darimu — selain uang?",
            "Beban finansial apa yang sedang kamu pikul hari ini — yang sebenarnya bisa lebih ringan?",
            "Di mana kepuasan instan menang melawan niat jangka panjang hari ini?",
            "Batasan finansial apa yang kamu langgar hari ini — dan apa artinya?",
            "Emosi apa yang paling banyak mengeluarkan uang dari rekeningmu hari ini?",
            "Di mana kamu bertindak dari rasa kekurangan, bukan kelimpahan, hari ini?",
            "Keputusan finansial apa hari ini yang belum sepenuhnya kamu rasa nyaman?",
            "Apa yang hari ini ungkap soal hubunganmu dengan menunda kepuasan?",
            "Hal jujur apa soal keuangan hari ini yang kamu hindari untuk dituliskan?"
        ],
        /* Pool 4 — Niat untuk Besok */
        [
            "Niat finansial apa yang akan kamu bawa ke esok hari?",
            "Kalau besok adalah awal yang baru, apa yang akan kamu lakukan berbeda?",
            "Pemicu belanja apa yang akan kamu waspadai besok?",
            "Seperti apa besok yang sadar secara finansial menurutmu?",
            "Batasan apa yang akan kamu tetapkan untuk dirimu dalam 24 jam ke depan?",
            "Pertanyaan apa yang akan kamu tanyakan pada diri sendiri sebelum pembelian berikutnya?",
            "Bagaimana versi dirimu besok bisa lebih sadar lagi dengan uang?",
            "Pola lama apa yang akan kamu sadari — tanpa menghakimi — besok?",
            "Apa yang akan membuat refleksi finansial besok layak dituliskan?",
            "Bagaimana caranya membuat belanja yang baik lebih mudah besok?",
            "Perubahan lingkungan apa yang akan mendukung keputusan finansial lebih baik besok?",
            "Satu hal apa yang akan kamu lakukan besok agar bangga dengan keuanganmu?",
            "Seperti apa rasanya besok yang tenang secara finansial?",
            "Percakapan seperti apa yang ingin kamu lakukan dengan diri sendiri sebelum pembelian pertama besok?",
            "Bagaimana kamu akan menghormati nilai hidupmu dalam pilihan finansial besok?",
            "Izin apa yang kamu berikan pada dirimu sendiri untuk besok?",
            "Apa yang kamu lepaskan hari ini agar esok terasa lebih lega?",
            "Apa yang dilakukan versi finansial idealmu di pagi hari besok?",
            "Bagaimana kamu bisa membawa lebih banyak kesadaran — bukan kontrol — ke belanja besok?",
            "Kebiasaan finansial apa yang ingin kamu perkuat besok?",
            "Kalau uang hanyalah alat untuk kebaikan besok, bagaimana kamu akan memakainya?",
            "Seperti apa 'kehadiran finansial' menurutmu untuk besok?",
            "Apa yang akan kamu katakan pada diri sendiri saat godaan muncul besok?",
            "Ketakutan finansial apa yang akan kamu hadapi dengan rasa ingin tahu, bukan menghindar, besok?",
            "Bagaimana besok bisa jadi langkah kecil tapi nyata menuju visi finansialmu?",
            "Ritme atau ritual apa yang akan membantu hari finansialmu mengalir lebih baik besok?",
            "Apa yang dibutuhkan dirimu di masa depan darimu secara finansial, mulai besok?",
            "Bagaimana kamu akan melatih rasa syukur dalam keuanganmu besok?",
            "Seperti apa kemurahan hati dalam dompetmu besok?",
            "Apa niat finansial paling jujur yang bisa kamu tetapkan untuk besok?"
        ]
    ],

    /* ══ BULANAN (Monthly) ══ */
    monthly: [
        /* Pool 1 — Syukur / Pola Positif Bulan Ini */
        [
            "Pola finansial apa bulan ini yang benar-benar kamu syukuri?",
            "Pengeluaran mana bulan ini yang membawa kepuasan paling bertahan lama?",
            "Keputusan finansial mana bulan ini yang paling sejalan dengan nilai hidupmu?",
            "Apa yang uangmu wujudkan bulan ini yang benar-benar berarti?",
            "Area keuangan mana yang menunjukkan pergeseran paling positif bulan ini?",
            "Kebiasaan apa, yang dibangun dari banyak hari kecil, menunjukkan hasilnya bulan ini?",
            "Siapa atau apa yang mendukung kesehatan finansialmu bulan ini?",
            "Apa yang kamu tahan bulan ini yang sekarang kamu syukuri?",
            "Di mana kelimpahan muncul dengan cara tak terduga bulan ini?",
            "Kemenangan finansial bulan ini yang mana yang pantas dirayakan sungguhan?",
            "Kemajuan apa menuju tujuan menabung yang terjadi bulan ini?",
            "Bagaimana hubunganmu dengan uang semakin dalam atau membaik bulan ini?",
            "Kategori belanja mana yang menunjukkan kesadaran paling tinggi bulan ini?",
            "Di mana kamu merasa paling bebas secara finansial bulan ini?",
            "Angka-angka bulan ini mengungkap apa yang membuatmu bangga?",
            "Keterampilan finansial apa yang kamu latih atau tingkatkan bulan ini?",
            "Batasan belanja apa yang paling lama bertahan kuat bulan ini?",
            "Di mana kesabaran berbuah jadi sesuatu yang nyata bulan ini?",
            "Momen mana bulan ini yang menunjukkan kamu sedang membangun sesuatu?",
            "Apa yang bisa kamu jangkau bulan ini yang dulu terasa mustahil?",
            "Milestone menabung apa yang kamu capai atau hampir capai bulan ini?",
            "Apa yang uang izinkan kamu berikan atau bagikan bulan ini?",
            "Bagaimana belanja bulan ini selaras dengan apa yang sebenarnya kamu pedulikan?",
            "Keberanian finansial apa yang kamu tunjukkan bulan ini?",
            "Neraca bulan ini bicara apa soal pertumbuhanmu?",
            "Tantangan mana yang kamu selesaikan bulan ini yang paling bermakna?",
            "Kebiasaan finansial apa yang kamu banggakan karena berhasil dijaga sepanjang bulan?",
            "Kesadaran finansial baru apa yang kamu kembangkan bulan ini?",
            "Konsistensi bulan ini membuktikan apa tentang dirimu?",
            "Pelajaran apa dari bulan ini yang akan kamu bawa ke bulan depan?"
        ],
        /* Pool 2 — Kemajuan & Pergeseran Pola Bulanan */
        [
            "Pola belanja apa yang bergeser ke arah bermakna bulan ini?",
            "Bagaimana total tabungan bulan ini dibanding targetmu?",
            "Kategori mana yang paling mengejutkanmu — secara positif — bulan ini?",
            "Niat dari bulan lalu yang mana yang benar-benar kamu jalankan?",
            "Bagaimana kesadaran finansialmu berkembang hanya dalam sebulan ini?",
            "Apa yang bulan ini ajarkan soal ritme belanjamu sendiri?",
            "Pengeluaran rutin apa yang berhasil kamu kurangi bulan ini?",
            "Berapa kali bulan ini kamu berhenti sejenak sebelum belanja?",
            "Kemajuan apa pada tujuan jangka panjang yang terlihat bulan ini?",
            "Di mana kamu menunjukkan disiplin finansial lebih dari bulan sebelumnya?",
            "Percakapan dengan diri sendiri soal uang seperti apa yang berubah bulan ini?",
            "Keputusan finansial apa yang butuh keberanian bulan ini — dan apa hasilnya?",
            "Dari semua pemasukan bulan ini, berapa yang benar-benar kamu jaga?",
            "Tinjauan bulan ini mengungkap apa yang ingin kamu kembangkan lebih lanjut?",
            "Ketakutan soal uang apa yang kamu hadapi lebih jujur bulan ini?",
            "Bagaimana hubunganmu dengan 'ingin' versus 'butuh' terlihat berbeda sekarang?",
            "Keterampilan apa yang kamu bangun soal budgeting atau pencatatan bulan ini?",
            "Tujuan finansial apa yang terasa nyata lebih dekat bulan ini?",
            "Di mana kamu memilih jangka panjang dibanding jangka pendek bulan ini?",
            "Konsistensi bulan ini bicara apa soal sosok yang sedang kamu tuju?",
            "Bagian keuangan mana yang sudah lebih tertata dibanding 30 hari lalu?",
            "Pola pikir soal uang apa yang berubah, walau sedikit, bulan ini?",
            "Apa yang kamu buktikan pada diri sendiri secara finansial bulan ini?",
            "Bagaimana bulan ini melanjutkan usaha dari bulan lalu?",
            "Keputusan finansial bulan ini yang mana yang akan berbuah jadi sesuatu lebih besar?",
            "Di mana nilai hidupmu paling jelas terlihat dalam belanja bulan ini?",
            "Angka tabungan bersihmu bulan ini mengungkap apa?",
            "Satu angka apa yang membaik bulan ini yang ingin kamu sebutkan di sini?",
            "Cerita finansial bulan ini bicara apa soal karaktermu?",
            "Seberapa banyak kamu berhasil mengurangi pengeluaran impulsif bulan ini?"
        ],
        /* Pool 3 — Tantangan & Pembelajaran Bulan Ini */
        [
            "Kategori mana yang konsisten melebihi niat awalmu bulan ini — dan kenapa?",
            "Emosi apa yang paling banyak mendorong belanja bulan ini?",
            "Di mana kamu menghindar melihat angka-angkamu bulan ini, dan kenapa?",
            "Pengeluaran berlebih terbesar bulan ini mencoba bicara apa padamu?",
            "Pemicu belanja apa yang paling sering muncul bulan ini?",
            "Di mana perbandingan dengan orang lain memengaruhi pilihan finansialmu bulan ini?",
            "Penghindaran finansial apa yang muncul bulan ini yang butuh perhatian jujur?",
            "Keyakinan soal uang apa yang paling banyak bikin gesekan bulan ini?",
            "Apa yang kamu sesali belanjakan bulan ini — dan apa yang ada di baliknya?",
            "Di mana kepraktisan paling sering mengalahkan niat bulan ini?",
            "Percakapan finansial sulit apa yang kamu hindari bulan ini?",
            "Angka paling menyakitkan bulan ini ingin kamu pahami apa?",
            "Di mana pikiran 'sekali ini aja' paling merugikanmu bulan ini?",
            "Inflasi gaya hidup apa yang menyelinap bulan ini tanpa kamu sadari?",
            "Kebiasaan finansial apa yang masih kamu perjuangkan untuk diubah bulan ini?",
            "Apa yang bulan ini ungkap soal hubunganmu dengan belanja demi kenyamanan?",
            "Di mana stres, kesepian, atau kebosanan paling memengaruhi dompetmu bulan ini?",
            "Kebenaran finansial apa yang kamu tahu sepanjang bulan tapi terus ditunda hadapi?",
            "Seberapa banyak stres bulan ini terkait uang — dan apakah itu perlu terjadi?",
            "Pola dari bulan-bulan sebelumnya apa yang terulang lagi bulan ini?",
            "Tujuan finansial apa yang kamu tinggalkan atau lupakan bulan ini?",
            "Di mana FOMO muncul dalam belanjamu bulan ini?",
            "Pembelian impulsif termahal bulan ini mengungkap apa tentangmu?",
            "Di mana kamu terlalu berjanji pada diri sendiri secara finansial bulan ini?",
            "Kebiasaan finansial apa yang masih terasa seperti milik kehidupan orang lain?",
            "Apa yang masih kamu tutupi dengan belanja, yang sebenarnya butuh solusi lain?",
            "Di mana kelegaan jangka pendek merugikan ketenangan jangka panjangmu bulan ini?",
            "Tantangan dari bulan ini yang mana yang ingin kamu hadapi langsung bulan depan?",
            "Kebenaran sulit soal keuangan bulan ini apa yang kamu hindari untuk dituliskan?",
            "Momen tersulit bulan ini mengajarkan apa soal psikologimu?"
        ],
        /* Pool 4 — Niat untuk Bulan Depan */
        [
            "Niat finansial apa yang akan menentukan kualitas bulan depan?",
            "Batasan spesifik apa yang akan kamu tetapkan untuk bulan depan?",
            "Kebiasaan apa yang kamu komit untuk dibangun dalam 30 hari ke depan?",
            "Kalau refleksi bulan depan bisa bilang 'aku bangga akan satu hal,' apa itu?",
            "Ketakutan finansial apa yang akan kamu hadapi lebih jujur bulan depan?",
            "Kategori belanja mana yang akan mendapat perhatian lebih sadar bulan depan?",
            "Tujuan menabung mana yang akan kamu majukan secara nyata bulan depan?",
            "Bagaimana kamu akan menangani pemicu belanja paling umum bulan depan?",
            "Seperti apa 'ketenangan finansial' sebagai pengalaman harian bulan depan?",
            "Percakapan dengan diri sendiri soal uang apa yang kamu komit untuk dilakukan bulan depan?",
            "Seperti apa arus kas ideal bulan depan menurutmu — secara spesifik?",
            "Apa yang akan kamu lakukan berbeda saat belanja impulsif muncul bulan depan?",
            "Hubungan finansial apa yang akan kamu investasikan bulan depan?",
            "Apa yang kamu ingin saldo bulan depan bicarakan soal prioritasmu?",
            "Bagaimana kamu akan membuat pencatatan dan peninjauan lebih mudah bulan depan?",
            "Cerita lama soal uang apa yang akan kamu ganti secara sadar bulan depan?",
            "Izin apa yang kamu berikan pada diri sendiri agar bulan depan berkelanjutan?",
            "Apa yang akan dilakukan versi paling bijak finansialmu pertama kali bulan depan?",
            "Komitmen pada dirimu di masa depan apa yang akan kamu hormati bulan depan?",
            "Kategori mana yang akhirnya akan kamu kendalikan bulan depan?",
            "Kebiasaan finansial dari bulan ini yang mana yang akan kamu perkuat bulan depan?",
            "Bagaimana kamu akan merayakan kemenangan kecil bulan depan agar tetap termotivasi?",
            "Tugas finansial yang kamu tunda apa yang harus terjadi bulan depan?",
            "Seperti apa versi finansial terbaikmu bulan depan dalam keseharian?",
            "Bagaimana kamu akan merespons stres finansial secara berbeda bulan depan?",
            "Seperti apa 'cukup' untuk bulan depan — secara konkret?",
            "Sistem atau alat finansial apa yang akan kamu pakai lebih sadar bulan depan?",
            "Alasan 'mengapa' yang lebih dalam di balik tujuan finansialmu apa yang akan kamu hubungkan kembali?",
            "Batasan finansial apa yang akan kamu tegakkan meski tidak nyaman?",
            "Apa satu langkah finansial paling penting dalam 30 hari ke depan?"
        ]
    ],

    /* ══ TAHUNAN (Yearly) ══ */
    yearly: [
        /* Pool 1 — Transformasi & Rasa Syukur Besar */
        [
            "Momen finansial paling bermakna tahun ini yang mana?",
            "Bagaimana hubunganmu dengan uang secara mendasar berbeda dibanding setahun lalu?",
            "Apa yang kamu bangun secara finansial tahun ini yang akan bertahan lebih lama dari tahun itu sendiri?",
            "Kebenaran finansial apa yang akhirnya bisa kamu terima berkat tahun ini?",
            "Siapa yang diuntungkan dari pilihan finansialmu tahun ini — termasuk dirimu sendiri?",
            "Kelimpahan apa, di luar angka, yang tahun ini bawa untukmu?",
            "Apa yang kamu lindungi tahun ini yang dibantu jaga oleh uang?",
            "Keputusan finansial tahun ini yang mana yang paling membuatmu damai?",
            "Bagaimana uang melayani cinta, koneksi, atau tujuan hidupmu tahun ini?",
            "Kebiasaan finansial apa yang mengakar tahun ini yang kamu bangga untuk dibawa terus?",
            "Apa hal paling berdampak yang kamu investasikan tahun ini?",
            "Bagaimana definisimu tentang 'cukup' berkembang tahun ini?",
            "Ketakutan finansial apa yang kamu hadapi tahun ini yang kamu syukuri karena berani dihadapi?",
            "Stabilitas atau rasa aman apa yang kamu ciptakan untuk dirimu tahun ini?",
            "Seberapa jauh perjalananmu — secara finansial dan personal — dalam 12 bulan?",
            "Cerita finansial tahun ini bicara apa soal karaktermu?",
            "Kemurahan hati apa yang bisa kamu berikan tahun ini karena pilihan-pilihanmu?",
            "Apa kesamaan dari bulan-bulan finansial terbaikmu tahun ini?",
            "Apa yang kamu peroleh — dalam bentuk uang, kebijaksanaan, atau ketahanan — tahun ini?",
            "Apa yang akan paling mengejutkan dirimu setahun lalu kalau tahu kondisimu sekarang?",
            "Babak finansial hidupmu yang mana yang akhirnya ditutup tahun ini?",
            "Kebebasan apa, sekecil apapun, yang uang berikan padamu tahun ini?",
            "Keyakinan tentang dirimu apa yang dikonfirmasi oleh kemajuan finansial tahun ini?",
            "Untuk apa pengeluaran tahun ini yang paling kamu syukuri?",
            "Berkah finansial tak terduga apa yang tahun ini bawa?",
            "Apa arti 'aku berhasil melewati tahun ini' bagimu secara finansial?",
            "Kekuatan finansial apa yang kamu temukan dalam dirimu tahun ini?",
            "Tahun ini membuktikan apa yang mungkin bagimu secara finansial?",
            "Apa yang ingin kamu ucapkan terima kasih pada diri sendiri soal uang tahun ini?",
            "Bagaimana rasanya jarak antara Januari dan sekarang, secara finansial?"
        ],
        /* Pool 2 — Pencapaian & Pertumbuhan Besar */
        [
            "Pencapaian finansial paling signifikan tahun ini apa?",
            "Berapa yang berhasil kamu simpan tahun ini — dan apa arti angka itu bagimu?",
            "Tujuan finansial mana yang mencapai garis akhir tahun ini?",
            "Tantangan yang dulu terasa mustahil apa yang berhasil kamu taklukkan secara finansial tahun ini?",
            "Bagaimana disiplin atau kesadaran finansialmu terukur membaik tahun ini?",
            "Pola belanja apa yang berhasil kamu hentikan tahun ini — untuk selamanya?",
            "Keterampilan atau pengetahuan finansial apa yang kamu kembangkan sepanjang tahun ini?",
            "Bagaimana tabungan bersihmu dibanding tepat setahun lalu?",
            "Milestone finansial apa yang terjadi tahun ini yang pantas dirayakan sungguhan?",
            "Di mana kesabaranmu dengan keuangan paling berbuah tahun ini?",
            "Konsistensi selama 12 bulan mewujudkan apa yang tidak bisa dicapai bulan-bulan tunggal?",
            "Kemajuan apa pada tujuan terbesarmu yang terjadi tahun ini?",
            "Standar finansial untuk dirimu sendiri apa yang kamu naikkan tahun ini?",
            "Pendapatanmu mengungkap apa soal nilai dan pertumbuhanmu tahun ini?",
            "Di mana keberanian finansial membawa hasil nyata tahun ini?",
            "Apa yang kamu buktikan pada diri sendiri bahwa kamu mampu secara finansial tahun ini?",
            "Aspek keuangan mana yang sudah jauh lebih baik dibanding awal tahun?",
            "Keputusan apa yang dibuat awal tahun ini berbuah hasil di penghujung tahun?",
            "Pergeseran identitas finansial apa yang terjadi padamu selama 12 bulan ini?",
            "Tindakan finansial yang lama tertunda apa yang akhirnya kamu ambil tahun ini?",
            "Tujuan menabung mana yang kamu capai — penuh atau sebagian — tahun ini?",
            "Sistem atau kebiasaan finansial apa yang benar-benar jadi otomatis tahun ini?",
            "Secara finansial, kamu lebih baik di hal apa sekarang dibanding tahun-tahun sebelumnya?",
            "Bulan terbaik tahun ini mengajarkan apa soal apa yang mungkin?",
            "Bagaimana hubunganmu dengan pencatatan finansial berubah tahun ini?",
            "Apa yang kamu hentikan belanjakan tahun ini — dan bagaimana rasanya?",
            "Zona nyaman finansial apa yang kamu perluas tahun ini?",
            "Arah tahun ini menunjukkan apa soal di mana kamu akan berada 5 tahun lagi?",
            "Pencapaian finansial tahun ini yang mana yang masih akan berarti dalam 10 tahun?",
            "Berapa banyak tantangan yang kamu selesaikan, dan apa yang itu bangun dalam dirimu?"
        ],
        /* Pool 3 — Pelajaran Besar & Pertanyaan Paling Sulit */
        [
            "Kesalahan finansial terbesar tahun ini apa — dan apa yang ia ajarkan?",
            "Pola apa yang terulang tiap bulan tahun ini yang belum kamu ubah?",
            "Kebenaran finansial apa yang dipaksa tahun ini untuk kamu hadapi?",
            "Di mana tahun ini mengungkap bahwa nilai hidupmu dan dompetmu masih belum sejalan?",
            "Bulan finansial terburukmu tahun ini mencoba bicara apa padamu?",
            "Keyakinan finansial apa yang tahun ini ungkap sebagai keliru atau tidak membantu?",
            "Di mana kamu menyabotase diri sendiri secara finansial tahun ini — dan kenapa?",
            "Tujuan finansial apa yang kamu tinggalkan tahun ini, dan apa artinya?",
            "Pengeluaran paling menyakitkan tahun ini mengungkap apa soal psikologimu?",
            "Masalah belanja berulang apa yang tetap tidak terpecahkan sepanjang tahun ini?",
            "Kebiasaan finansial apa yang kamu bilang akan diubah tiap bulan tapi tidak pernah terjadi?",
            "Di mana ketakutan, rasa kekurangan, atau rasa malu paling mendistorsi keputusan finansialmu tahun ini?",
            "Periode finansial tersulit tahun ini mengajarkan apa soal ketahananmu?",
            "Sistem, struktur, atau dukungan apa yang kamu tidak punya tahun ini yang merugikanmu?",
            "Di mana kamu konsisten mengutamakan kenyamanan dibanding pertumbuhan tahun ini?",
            "Babak finansial tahun ini yang mana yang paling enggan kamu baca ulang dengan jujur?",
            "Apa yang paling konsisten kamu belanjakan berlebihan — dan kebutuhan apa di baliknya?",
            "Di mana tekanan luar paling banyak mengalahkan nilai finansialmu sendiri tahun ini?",
            "Penyesalan finansial tahun ini yang mana yang berani kamu sebutkan lalu lepaskan?",
            "Jarak antara niat dan kenyataan tahun ini mengungkap apa soal dirimu?",
            "Penghindaran finansial tahun ini yang mana yang berakar dari sesuatu yang lebih dalam?",
            "Di mana gaya hidup bergeser pelan-pelan dan diam-diam tahun ini?",
            "Pola finansial masa lalu apa yang muncul lagi tahun ini — tanpa diundang?",
            "Uang menjadi simbol apa bagimu tahun ini yang seharusnya tidak?",
            "Apa yang akan dikatakan kejujuran finansial radikal soal tahun ini yang belum kamu ucapkan?",
            "Di mana perbandingan paling banyak mencuri ketenanganmu tahun ini?",
            "Cerita finansial yang tak terucap apa yang kamu ceritakan pada diri sendiri sepanjang tahun?",
            "Perjuangan finansial tahun ini mengungkap apa soal nilai hidupmu yang paling dalam?",
            "Kalau tahun ini adalah satu babak dalam autobiografi finansialmu, apa judulnya?",
            "Pelajaran finansial tersulit tahun ini apa — yang paling perlu kamu dengar?"
        ],
        /* Pool 4 — Visi & Identitas ke Depan */
        [
            "Siapa versi finansial dirimu yang kamu komit untuk jadi tahun depan?",
            "Transformasi finansial apa yang akan mendefinisikan tahun depan bagimu?",
            "Kalau refleksi tahun depan dimulai dengan 'Aku bangga karena...' — apa lanjutannya?",
            "Babak finansial apa yang siap kamu tulis, yang tahun ini persiapkan untukmu?",
            "Apa yang akhirnya, sungguh-sungguh, akan kamu komit secara finansial tahun depan?",
            "Seperti apa ketenangan finansial sebagai kenyataan harian tahun depan?",
            "Ketakutan finansial apa yang kamu putuskan tidak lagi boleh mengendalikan keputusanmu?",
            "Angka spesifik apa — tabungan, pendapatan, atau memberi — yang akan kamu tuju tahun depan?",
            "Keyakinan soal uang apa yang akan kamu bawa terus, dan mana yang akan kamu tinggalkan?",
            "Apa satu pergeseran finansial paling penting yang bisa kamu buat dalam 12 bulan ke depan?",
            "Bagaimana kamu akan membangun kehidupan finansial yang lebih mencerminkan nilai hidupmu tahun depan?",
            "Apa artinya bebas dari beban finansial terbesarmu tahun depan?",
            "Seperti apa kehidupan finansial idealmu — secara konkret — 12 bulan dari sekarang?",
            "Apa yang kamu rela lepaskan selama setahun demi tujuan yang benar-benar berarti?",
            "Warisan finansial apa yang sedang kamu bangun — dan bagaimana tahun depan memajukannya?",
            "Hubungan dengan uang seperti apa yang kamu ingin dirimu di masa depan kenang dengan bangga?",
            "Kebiasaan apa, yang dibangun tiap hari tahun depan, akan berbuah jadi sesuatu yang transformatif?",
            "Versi 'cukup' seperti apa yang akan kamu definisikan untuk dirimu — dan lindungi — tahun depan?",
            "Percakapan dengan dirimu di masa depan apa yang perlu kamu lakukan sekarang?",
            "Identitas finansial apa yang kamu klaim sebagai benar untuk dirimu mulai hari ini?",
            "Seperti apa mendekati uang dengan kebijaksanaan sekaligus kelembutan tahun depan?",
            "Keberanian finansial apa yang akan kamu latih sampai terasa alami tahun depan?",
            "Sistem, rutinitas, atau ritual apa yang akan menjadi jangkar kehidupan finansialmu tahun depan?",
            "Kalau uang hanyalah energi, bagaimana kamu akan mengarahkannya tahun depan?",
            "Batasan finansial apa yang akan menjadi tidak bisa ditawar bagimu tahun depan?",
            "Bagaimana rasanya kelimpahan bagimu — dan bagaimana kamu akan menciptakan lebih banyak lagi tahun depan?",
            "Bagaimana kamu akan mengukur kesuksesan finansial secara berbeda tahun depan dibanding sebelumnya?",
            "Seperti apa rupa, rasa, dan tindakan versi dirimu yang paling berdaya finansial tahun depan?",
            "Apa yang akan kamu katakan pada diri sendiri di hari refleksi tahun depan, yang paling kamu butuhkan sekarang?",
            "Apa niat finansial paling dalam yang bisa kamu tetapkan — untuk hidupmu, bukan hanya dompetmu?"
        ]
    ]
};

const MODE_META = {
    daily:   { icon: '<svg class="icon" aria-hidden="true"><use href="#i-sunrise"></use></svg>', label: 'Harian',  snapshotTitle: '<svg class="icon" aria-hidden="true"><use href="#i-trending-up"></use></svg> Snapshot — Hari Ini',    badgeClass: 'daily'   },
    monthly: { icon: '<svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>', label: 'Bulanan', snapshotTitle: '<svg class="icon" aria-hidden="true"><use href="#i-trending-up"></use></svg> Snapshot — Bulan Ini',   badgeClass: 'monthly' },
    yearly:  { icon: '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>', label: 'Tahunan', snapshotTitle: '<svg class="icon" aria-hidden="true"><use href="#i-trending-up"></use></svg> Snapshot — Tahun Ini',   badgeClass: 'yearly'  }
};

/* ── Mode Switch ── */
/* ── Mode Switch (swipe-driven; dots/programmatic calls still supported) ── */
function setReflectionMode(mode) {
    currentReflectionMode = mode;
    scrollToSnapshotCard(mode);
    initPromptIndices();
}

/* ── Prompt System ── */

/* ══════════════════════════════════════════════
   🔍 P4: ADAPTIVE PROMPT — Sesuaikan pertanyaan
   refleksi dengan kondisi nyata, di keempat kolom
   sekaligus (Syukur, Progress, Tantangan, Niat),
   bukan hanya satu kolom. Setiap kolom punya sinyal
   deteksinya sendiri per mode:

   HARIAN (dari Cash Flow minggu ini):
     1. Syukur    → hari dengan saving rate terbaik minggu ini
     2. Progress  → jumlah hari user berhasil pause sebelum beli besar
     3. Tantangan → pengeluaran tak terduga (≥2.5x rata-rata entry)
     4. Niat      → kategori dengan pengeluaran terbanyak, untuk diperhatikan besok

   BULANAN (dari Annual Overview, vs rata-rata 3 bulan lalu):
     1. Syukur    → turun signifikan (≤70% dari rata-rata)
     2. Progress  → saving rate bulan ini vs bulan lalu
     3. Tantangan → naik signifikan (≥140% dari rata-rata)
     4. Niat      → arah bulan depan berdasar tren 3 bulan

   TAHUNAN (dari Annual Overview, vs tahun sebelumnya):
     1. Syukur    → total tersimpan tahun ini
     2. Progress  → saving rate membaik ≥10 poin vs tahun lalu
     3. Tantangan → saving rate menurun ≥10 poin vs tahun lalu
     4. Niat      → proyeksi sederhana ke tahun depan

   Setiap kolom yang tidak punya sinyal kuat akan tetap
   memakai bank pertanyaan acak normal. Tetap bisa
   di-reroll kembali ke bank normal kapan saja per kolom.
══════════════════════════════════════════════ */
let _adaptivePromptMap = {}; // { slotNum: text } — bisa berisi lebih dari satu slot sekaligus

function detectAdaptivePrompt() {
    _adaptivePromptMap = {};
    if (currentReflectionMode === 'daily')   detectAdaptiveDaily();
    if (currentReflectionMode === 'monthly') detectAdaptiveMonthly();
    if (currentReflectionMode === 'yearly')  detectAdaptiveYearly();
    return _adaptivePromptMap;
}

function detectAdaptiveDaily() {
    const days = ['sun','mon','tue','wed','thu','fri','sat'];
    const DAY_NAMES = { sun:'Minggu', mon:'Senin', tue:'Selasa', wed:'Rabu', thu:'Kamis', fri:'Jumat', sat:'Sabtu' };
    const todayWeek = weeklyCashFlow[currentWeekKey] || {};

    let allExpenses = [];
    let dayTotals = {};
    let catTotals = {}; // baseKey <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg> { amount, name, emoji }
    days.forEach(d => {
        let dayIn = 0, dayOut = 0;
        if (todayWeek[d]) {
            (todayWeek[d].incomeEntries || []).forEach(e => dayIn += parseFloat(e.amount) || 0);
            (todayWeek[d].expenseEntries || []).forEach(e => {
                const amt = parseFloat(e.amount) || 0;
                dayOut += amt;
                allExpenses.push({ amount: amt, day: d, categoryName: e.categoryName, category: e.category });
                if (e.category) {
                    const baseKey = e.category.split(' - ')[0].trim();
                    if (!catTotals[baseKey]) {
                        // Simpan nama asli entry-nya — penting untuk kategori custom
                        // yang key-nya "custom_<timestamp>" dan tidak terdaftar di
                        // expenseCategories.
                        catTotals[baseKey] = { amount: 0, name: e.categoryName || '' };
                    }
                    catTotals[baseKey].amount += amt;
                }
            });
        }
        dayTotals[d] = { income: dayIn, expense: dayOut, net: dayIn - dayOut };
    });

    const activeDays = days.filter(d => dayTotals[d].income > 0 || dayTotals[d].expense > 0);

    // Slot 1 — Syukur: hari dengan saving rate/net terbaik minggu ini
    if (activeDays.length > 0) {
        const bestDay = activeDays.reduce((best, d) =>
            dayTotals[d].net > dayTotals[best].net ? d : best, activeDays[0]);
        if (dayTotals[bestDay].net > 0) {
            _adaptivePromptMap[1] = DAY_NAMES[bestDay] + ' terlihat jadi hari paling seimbang secara finansial minggu ini. Apa yang kamu lakukan berbeda di hari itu?';
        }
    }

    // Slot 3 — Tantangan: pengeluaran tak terduga (≥2.5x rata-rata entry)
    if (allExpenses.length >= 2) {
        const total = allExpenses.reduce((s, e) => s + e.amount, 0);
        const avg   = total / allExpenses.length;
        const biggest = allExpenses.reduce((max, e) => e.amount > max.amount ? e : max, allExpenses[0]);
        if (biggest.amount >= avg * 2.5 && biggest.amount > 0) {
            _adaptivePromptMap[3] = 'Ada pengeluaran cukup besar minggu ini' +
                (biggest.categoryName ? ' (' + biggest.categoryName + ')' : '') +
                '. Apa yang mendorongmu mengambil keputusan itu?';
        }
    }

    // Slot 4 — Niat: kategori dengan pengeluaran terbanyak, untuk diperhatikan ke depan
    const catEntries = Object.entries(catTotals).sort((a, b) => b[1].amount - a[1].amount);
    if (catEntries.length > 0) {
        const topCat     = catEntries[0][0];
        const topCatData = catEntries[0][1];
        // Kategori bawaan pakai nama resmi dari expenseCategories; kategori
        // custom (mis. "Beli Bitcoin") langsung pakai nama asli dari entry-nya.
        const catInfo  = (typeof expenseCategories !== 'undefined') ? expenseCategories.find(c => c.key === topCat) : null;
        const catLabel = catInfo ? catInfo.name : (topCatData.name || topCat);
        _adaptivePromptMap[4] = 'Kategori "' + catLabel + '" paling banyak menyerap pengeluaran minggu ini. Apa niatmu terhadap kategori ini untuk minggu depan?';
    }
}

function detectAdaptiveMonthly() {
    const now      = new Date();
    const year     = now.getFullYear();
    const MK       = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const MNAME    = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const monthIdx = now.getMonth();
    const yearData = annualOverview[year] || {};

    const thisIncome  = parseFloat((yearData[MK[monthIdx]] || {}).income)  || 0;
    const thisExpense = parseFloat((yearData[MK[monthIdx]] || {}).expense) || 0;
    if (thisIncome === 0 && thisExpense === 0) return; // belum ada data bulan ini

    // Bulan sebelumnya (untuk perbandingan progress langsung)
    let prevIdx = monthIdx - 1, prevYr = year;
    if (prevIdx < 0) { prevIdx += 12; prevYr -= 1; }
    const prevData = (annualOverview[prevYr] || {})[MK[prevIdx]] || {};
    const prevIncome  = parseFloat(prevData.income)  || 0;
    const prevExpense = parseFloat(prevData.expense) || 0;

    // Rata-rata 3 bulan sebelumnya (baseline untuk syukur/tantangan)
    let priorTotal = 0, priorCount = 0;
    for (let back = 1; back <= 3; back++) {
        let idx = monthIdx - back, yr = year;
        if (idx < 0) { idx += 12; yr -= 1; }
        const exp = parseFloat(((annualOverview[yr] || {})[MK[idx]] || {}).expense) || 0;
        if (exp > 0) { priorTotal += exp; priorCount++; }
    }
    const priorAvg = priorCount > 0 ? priorTotal / priorCount : 0;

    // Slot 1 — Syukur: pengeluaran turun signifikan dari rata-rata 3 bulan
    if (priorCount > 0 && thisExpense <= priorAvg * 0.7 && thisExpense > 0) {
        _adaptivePromptMap[1] = 'Pengeluaran bulan ' + MNAME[monthIdx] + ' ini lebih rendah dari rata-rata 3 bulan terakhir. Apa yang kamu lakukan berbeda hingga ini terjadi?';
    }

    // Slot 2 — Progress: saving rate bulan ini vs bulan lalu
    if (prevIncome > 0 && thisIncome > 0) {
        const thisSaveRate = (thisIncome - thisExpense) / thisIncome;
        const prevSaveRate = (prevIncome - prevExpense) / prevIncome;
        const diff = thisSaveRate - prevSaveRate;
        if (Math.abs(diff) >= 0.05) {
            _adaptivePromptMap[2] = diff > 0
                ? 'Saving rate bulan ' + MNAME[monthIdx] + ' terlihat membaik dibanding bulan lalu. Kemajuan apa yang membuat itu terjadi?'
                : 'Saving rate bulan ' + MNAME[monthIdx] + ' terlihat menurun dibanding bulan lalu. Progress apa yang tetap ingin kamu akui, meski begitu?';
        }
    }

    // Slot 3 — Tantangan: pengeluaran naik signifikan dari rata-rata 3 bulan
    if (priorCount > 0 && thisExpense >= priorAvg * 1.4) {
        _adaptivePromptMap[3] = 'Pengeluaran bulan ' + MNAME[monthIdx] + ' ini terlihat lebih tinggi dari rata-rata 3 bulan terakhir. Apa yang berbeda bulan ini?';
    }

    // Slot 4 — Niat: arah bulan depan berdasar tren 3 bulan
    if (priorCount >= 2) {
        const trending = thisExpense > priorAvg ? 'naik' : 'turun';
        _adaptivePromptMap[4] = 'Tren pengeluaran 3 bulan terakhir terlihat ' + trending + '. Apa satu niat yang ingin kamu bawa ke bulan depan terkait tren ini?';
    }
}

function detectAdaptiveYearly() {
    const MK = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const year = new Date().getFullYear();

    function sumYear(yr) {
        const yd = annualOverview[yr] || {};
        let income = 0, expense = 0;
        MK.forEach(mk => {
            if (yd[mk]) {
                income  += parseFloat(yd[mk].income)  || 0;
                expense += parseFloat(yd[mk].expense) || 0;
            }
        });
        return { income, expense, saved: income - expense };
    }

    const thisYear = sumYear(year);
    const lastYear = sumYear(year - 1);
    if (thisYear.income === 0 && thisYear.expense === 0) return; // belum ada data tahun ini

    // Slot 1 — Syukur: total tersimpan tahun ini
    if (thisYear.saved > 0) {
        _adaptivePromptMap[1] = 'Sepanjang tahun ini, sekitar Rp ' + formatRupiah(thisYear.saved) + ' berhasil tersisa dan tersimpan. Apa yang paling berperan di balik angka ini?';
    }

    const hasLastYearBaseline = lastYear.income > 0 || lastYear.expense > 0;
    if (hasLastYearBaseline) {
        const thisSaveRate = thisYear.income > 0 ? thisYear.saved / thisYear.income : 0;
        const lastSaveRate = lastYear.income > 0 ? lastYear.saved / lastYear.income : 0;
        const diff = thisSaveRate - lastSaveRate;

        // Slot 2 — Progress: saving rate membaik ≥10 poin
        if (diff >= 0.10) {
            _adaptivePromptMap[2] = 'Saving rate tahun ini terlihat lebih baik dibanding tahun lalu. Apa yang paling berkontribusi pada perubahan ini?';
        }
        // Slot 3 — Tantangan: saving rate menurun ≥10 poin
        if (diff <= -0.10) {
            _adaptivePromptMap[3] = 'Saving rate tahun ini terlihat lebih rendah dibanding tahun lalu. Apa yang terjadi, dan apa yang ingin kamu pahami dari itu?';
        }
    }

    // Slot 4 — Niat: proyeksi sederhana ke tahun depan
    if (thisYear.income > 0) {
        const rate = Math.round((thisYear.saved / thisYear.income) * 100);
        _adaptivePromptMap[4] = 'Dengan ritme saving rate sekitar ' + rate + '% tahun ini, apa satu niat yang ingin kamu bawa ke tahun depan?';
    }
}



function initPromptIndices() {
    const bank = PROMPT_BANKS[currentReflectionMode];
    currentPromptIndices = bank.map(pool =>
        Math.floor(Math.random() * pool.length)
    );

    // P4: cek kondisi adaptif di keempat kolom sekaligus
    detectAdaptivePrompt();
    renderAllPrompts();
}

function renderAllPrompts() {
    const bank = PROMPT_BANKS[currentReflectionMode];
    for (let i = 1; i <= 4; i++) {
        const el = document.getElementById(`promptText${i}`);
        if (!el) continue;

        if (_adaptivePromptMap[i]) {
            el.textContent = _adaptivePromptMap[i];
            el.parentElement.classList.add('adaptive-prompt');
        } else {
            el.textContent = bank[i-1][currentPromptIndices[i-1]];
            el.parentElement.classList.remove('adaptive-prompt');
        }
    }
}

function rerollPrompt(slotNum) {
    const el = document.getElementById(`promptText${slotNum}`);

    // Kalau slot ini sedang pakai adaptive prompt, reroll = kembali ke bank normal
    if (_adaptivePromptMap[slotNum]) {
        delete _adaptivePromptMap[slotNum];
        if (el) el.parentElement.classList.remove('adaptive-prompt');
    }

    const bank = PROMPT_BANKS[currentReflectionMode];
    const pool = bank[slotNum - 1];
    let newIdx;
    do {
        newIdx = Math.floor(Math.random() * pool.length);
    } while (newIdx === currentPromptIndices[slotNum - 1] && pool.length > 1);
    currentPromptIndices[slotNum - 1] = newIdx;
    if (el) {
        el.style.opacity = '0';
        setTimeout(() => {
            el.textContent = pool[newIdx];
            el.style.opacity = '1';
            el.style.transition = 'opacity 0.3s';
        }, 150);
    }
}

/* ── Mood ── */
function selectReflectionMood(mood, el) {
    currentReflectionMood = currentReflectionMood === mood ? '' : mood;
    document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
    if (currentReflectionMood) el.classList.add('selected');
}

/* ── Financial Snapshot (mode-aware) ── */
function computeSnapshotForMode(mode) {
    const now        = new Date();
    const year       = now.getFullYear();
    const monthKeys  = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const monthIdx   = now.getMonth();
    let income = 0, expense = 0, metaText = '';

    if (mode === 'daily') {
        const days = ['sun','mon','tue','wed','thu','fri','sat'];
        const todayWeek = weeklyCashFlow[currentWeekKey] || {};
        days.forEach(day => {
            if (todayWeek[day]) {
                (todayWeek[day].incomeEntries  || []).forEach(e => income  += parseFloat(e.amount) || 0);
                (todayWeek[day].expenseEntries || []).forEach(e => expense += parseFloat(e.amount) || 0);
            }
        });
        metaText = 'This week · from Cash Flow';
    } else if (mode === 'monthly') {
        const yearData = annualOverview[year];
        if (yearData && yearData[monthKeys[monthIdx]]) {
            income  = parseFloat(yearData[monthKeys[monthIdx]].income)  || 0;
            expense = parseFloat(yearData[monthKeys[monthIdx]].expense) || 0;
        }
        metaText = monthNames[monthIdx] + ' ' + year + ' · dari Annual Overview';
    } else {
        const yearData = annualOverview[year];
        if (yearData) {
            monthKeys.forEach(mk => {
                if (yearData[mk]) {
                    income  += parseFloat(yearData[mk].income)  || 0;
                    expense += parseFloat(yearData[mk].expense) || 0;
                }
            });
        }
        metaText = 'Tahun ' + year + ' · dari Annual Overview';
    }

    return { income: income, expense: expense, saved: income - expense, metaText: metaText };
}

function buildFinancialSnapshot() {
    ['daily', 'monthly', 'yearly'].forEach(mode => {
        const d     = computeSnapshotForMode(mode);
        const grid  = document.getElementById('snapshotGrid-' + mode);
        const meta  = document.getElementById('snapshotMeta-' + mode);
        if (!grid || !meta) return;

        grid.innerHTML = `
                    <div class="snapshot-hero">
                        <div class="snapshot-cell-label">Saved</div>
                        <div class="snapshot-hero-value ${d.saved >= 0 ? 'positive' : 'negative'}">Rp ${formatRupiah(d.saved)}</div>
                    </div>
                    <div class="snapshot-pair">
                        <div class="snapshot-cell">
                            <div class="snapshot-cell-label">Income</div>
                            <div class="snapshot-cell-value positive">Rp ${formatRupiah(d.income)}</div>
                        </div>
                        <div class="snapshot-cell">
                            <div class="snapshot-cell-label">Expense</div>
                            <div class="snapshot-cell-value negative">Rp ${formatRupiah(d.expense)}</div>
                        </div>
                    </div>`;
        meta.textContent = d.metaText;
    });
}

/* ── Snapshot carousel: swipe (or tap a dot) to change period ── */
function scrollToSnapshotCard(mode) {
    const carousel = document.getElementById('snapshotCarousel');
    const card = carousel && carousel.querySelector('.snapshot-card[data-mode="' + mode + '"]');
    if (carousel && card) {
        carousel.scrollTo({ left: card.offsetLeft - carousel.offsetLeft, behavior: 'smooth' });
    }
    updateSnapshotDots(mode);
}

function updateSnapshotDots(mode) {
    document.querySelectorAll('.snapshot-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.mode === mode);
    });
}

let _snapshotRAF = null;
function updateSnapshotCardScales() {
    const carousel = document.getElementById('snapshotCarousel');
    if (!carousel) return;
    const center = carousel.scrollLeft + carousel.clientWidth / 2;
    carousel.querySelectorAll('.snapshot-card').forEach(card => {
        const cardCenter = card.offsetLeft - carousel.offsetLeft + card.offsetWidth / 2;
        const isNear = Math.abs(cardCenter - center) < card.offsetWidth * 0.35;
        card.classList.toggle('is-active', isNear);
    });
}
function onSnapshotCarouselScrollFast() {
    if (_snapshotRAF) return;
    _snapshotRAF = requestAnimationFrame(() => {
        updateSnapshotCardScales();
        _snapshotRAF = null;
    });
}

let _snapshotScrollTimer = null;
function onSnapshotCarouselScroll() {
    onSnapshotCarouselScrollFast();
    clearTimeout(_snapshotScrollTimer);
    _snapshotScrollTimer = setTimeout(() => {
        const carousel = document.getElementById('snapshotCarousel');
        if (!carousel) return;
        let closest = null, closestDist = Infinity;
        carousel.querySelectorAll('.snapshot-card').forEach(card => {
            const dist = Math.abs(card.offsetLeft - carousel.offsetLeft - carousel.scrollLeft);
            if (dist < closestDist) { closestDist = dist; closest = card; }
        });
        if (closest && closest.dataset.mode !== currentReflectionMode) {
            currentReflectionMode = closest.dataset.mode;
            updateSnapshotDots(currentReflectionMode);
            initPromptIndices();
        } else if (closest) {
            updateSnapshotDots(currentReflectionMode);
        }
    }, 120);
}

/* ── Draft save/load ── */
function saveReflectionData() {
    reflectionData = {
        grateful:  document.getElementById('reflectionGrateful').value,
        progress:  document.getElementById('reflectionProgress').value,
        difficult: document.getElementById('reflectionDifficult').value,
        mindset:   document.getElementById('reflectionMindset').value,
        prompts:   currentPromptIndices.slice(),
        mode:      currentReflectionMode
    };
    saveToLocalStorage();
    applyReflectionGlow();
}

function loadReflectionData() {
    if (reflectionData.grateful !== undefined) {
        document.getElementById('reflectionGrateful').value  = reflectionData.grateful  || '';
        document.getElementById('reflectionProgress').value  = reflectionData.progress  || '';
        document.getElementById('reflectionDifficult').value = reflectionData.difficult || '';
        document.getElementById('reflectionMindset').value   = reflectionData.mindset   || '';
        if (reflectionData.mode) {
            currentReflectionMode = reflectionData.mode;
            setTimeout(() => scrollToSnapshotCard(currentReflectionMode), 50);
        }
        if (reflectionData.prompts && reflectionData.prompts.length === 4) {
            currentPromptIndices = reflectionData.prompts;
        }
        applyReflectionGlow();
    }
}

/* ── Save session to journal ── */
