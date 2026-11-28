/* ══ Perf: debounce for text-input auto-save handlers ══
   Typing triggers a localStorage write on every keystroke by default;
   this delays the write until the user pauses, so long textareas
   (reflection, notes, moodboard) don't re-serialize on every letter. */
const _debounceTimers = {};
function debounced(key, fn, delay) {
    clearTimeout(_debounceTimers[key]);
    _debounceTimers[key] = setTimeout(fn, delay || 400);
}

// Storage - Load from localStorage or initialize empty
let challengeRewards = JSON.parse(localStorage.getItem('challengeRewards')) || [];
let personalRewards = JSON.parse(localStorage.getItem('personalRewards')) || [];
let rewardBudgetMonthly = parseFloat(localStorage.getItem('rewardBudgetMonthly')) || 0;
let savingGoals = JSON.parse(localStorage.getItem('savingGoals')) || [];
let weeklyCashFlow = JSON.parse(localStorage.getItem('weeklyCashFlow')) || {};
let annualOverview = JSON.parse(localStorage.getItem('annualOverview')) || {};
let reflectionData = JSON.parse(localStorage.getItem('reflectionData')) || {};
let intentionData = JSON.parse(localStorage.getItem('intentionData')) || {};
let moodboardData = JSON.parse(localStorage.getItem('moodboardData')) || {};
let noSpendData = JSON.parse(localStorage.getItem('noSpendData')) || {};
let noSpendMoons = JSON.parse(localStorage.getItem('noSpendMoons')) || [];
let moonbowMoments = JSON.parse(localStorage.getItem('moonbow_moments')) || [];
let currentWeekKey = '';
let currentYear = new Date().getFullYear();

// Migrate old saving data to new format if needed
function migrateOldSavingData() {
    const oldAmounts = localStorage.getItem('savingAmounts');
    const oldMetadata = localStorage.getItem('savingMetadata');
    
    if ((oldAmounts || oldMetadata) && savingGoals.length === 0) {
        const amounts = oldAmounts ? JSON.parse(oldAmounts) : {};
        const metadata = oldMetadata ? JSON.parse(oldMetadata) : {};
        
        // Create a single goal from old data
        const migratedGoal = {
            id: Date.now(),
            purpose: metadata.purpose || '',
            target: metadata.target || '',
            amounts: amounts
        };
        
        savingGoals = [migratedGoal];
        saveToLocalStorage();
        
        // Clean up old data
        localStorage.removeItem('savingAmounts');
        localStorage.removeItem('savingMetadata');
        
        console.log('<svg class="icon" aria-hidden="true"><use href="#i-check-circle"></use></svg> Old saving data migrated to new format');
    }
}

// Save to localStorage
function saveToLocalStorage() {
    localStorage.setItem('challengeRewards', JSON.stringify(challengeRewards));
    localStorage.setItem('personalRewards', JSON.stringify(personalRewards));
    localStorage.setItem('rewardBudgetMonthly', rewardBudgetMonthly);
    localStorage.setItem('savingGoals', JSON.stringify(savingGoals));
    localStorage.setItem('weeklyCashFlow', JSON.stringify(weeklyCashFlow));
    localStorage.setItem('annualOverview', JSON.stringify(annualOverview));
    localStorage.setItem('reflectionData', JSON.stringify(reflectionData));
    localStorage.setItem('intentionData', JSON.stringify(intentionData));
    localStorage.setItem('moodboardData', JSON.stringify(moodboardData));
    localStorage.setItem('noSpendData', JSON.stringify(noSpendData));
    localStorage.setItem('noSpendMoons', JSON.stringify(noSpendMoons));
}

/* ══════════════════════════════════════════════
   💾 EXPORT / IMPORT DATA
   Karena Moonbow tidak punya server (murni offline,
   localStorage saja), satu-satunya cara melindungi
   data dari terhapus (cache browser, ganti perangkat)
   adalah backup manual berupa file .json.

   Export mengambil SELURUH isi localStorage secara
   otomatis (bukan whitelist manual per-key) — supaya
   key baru yang ditambahkan di masa depan, atau key
   dinamis (mis. penanda per-tahun), tidak pernah
   tertinggal tanpa sengaja.
══════════════════════════════════════════════ */

function exportMoonbowData() {
    // Pastikan semua state di memori sudah tersinkron ke localStorage dulu
    saveToLocalStorage();

    const payload = {
        app: 'Moonbow Financial Wellness Journal',
        exportedAt: new Date().toISOString(),
        version: 1,
        data: {}
    };

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        payload.data[key] = localStorage.getItem(key);
    }

    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);

    const today = new Date();
    const pad   = n => String(n).padStart(2, '0');
    const dateStr = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());

    const a = document.createElement('a');
    a.href = url;
    a.download = `moonbow-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    moonAlert('📤 Data berhasil diekspor. Simpan file-nya di tempat yang aman.', 'success');
}

function handleMoonbowImportFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = ''; // reset supaya file yang sama bisa dipilih ulang nanti
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.json')) {
        moonAlert('File harus berformat .json — pilih file hasil ekspor Moonbow sebelumnya.', 'warning');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        let parsed;
        try {
            parsed = JSON.parse(e.target.result);
        } catch (err) {
            moonAlert('File tidak bisa dibaca. Pastikan ini file ekspor Moonbow yang valid.', 'error');
            return;
        }

        // Validasi struktur dasar sebelum menawarkan import
        if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
            moonAlert('Format file tidak dikenali. Pastikan ini file ekspor dari Moonbow.', 'error');
            return;
        }

        const keyCount = Object.keys(parsed.data).length;
        if (keyCount === 0) {
            moonAlert('File ekspor ini kosong — tidak ada data untuk diimpor.', 'warning');
            return;
        }

        const exportDate = parsed.exportedAt
            ? new Date(parsed.exportedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
            : 'tanggal tidak diketahui';

        moonConfirm(
            `File ini berisi ${keyCount} bagian data, diekspor pada ${exportDate}.\n\n` +
            `Mengimpor akan MENGGANTI seluruh data Moonbow yang ada sekarang di perangkat ini. Tindakan ini tidak bisa dibatalkan.`,
            function() { importMoonbowData(parsed.data); },
            { danger: true, title: '📥 Impor & Timpa Data?', okLabel: 'Ya, Timpa Data' }
        );
    };
    reader.onerror = function() {
        moonAlert('Gagal membaca file. Coba lagi.', 'error');
    };
    reader.readAsText(file);
}

function importMoonbowData(dataObj) {
    try {
        // Kosongkan localStorage lama, lalu tulis ulang persis sesuai file impor
        localStorage.clear();
        Object.keys(dataObj).forEach(key => {
            localStorage.setItem(key, dataObj[key]);
        });

        moonAlert('✅ Data berhasil diimpor. Memuat ulang...', 'success');
        setTimeout(() => { location.reload(); }, 1200);
    } catch (err) {
        moonAlert('Terjadi kesalahan saat mengimpor data. Data lama tidak diubah.', 'error');
    }
}

/* ══════════════════════════════════════════════
   🗑️ RESET SEMUA DATA — jalan mudah lewat UI,
   menggantikan cara lama lewat DevTools Console
   yang terlalu teknis untuk kebanyakan pengguna.
   Konfirmasi dua tahap karena ini aksi permanen
   yang menghapus SELURUH data tanpa bisa dibatalkan.
══════════════════════════════════════════════ */
function startResetAllData() {
    _moonOpen(
        '<svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg>',
        'Reset Semua Data?',
        'Ini akan menghapus semua catatan, tabungan, dan riwayatmu di Moonbow — lalu kembali seperti pertama kali dibuka.\n\nMau ekspor dulu sebagai cadangan sebelum dihapus? (disarankan)',
        [
            {
                label: 'Lewati, Lanjut Saja',
                cls: '',
                fn: function() { _moonClose(); confirmResetAllData(); }
            },
            {
                label: 'Ekspor Dulu',
                cls: 'primary',
                fn: function() {
                    _moonClose();
                    exportMoonbowData();
                    setTimeout(confirmResetAllData, 1000);
                }
            }
        ]
    );
}

function confirmResetAllData() {
    _moonOpen(
        '<svg class="icon" aria-hidden="true"><use href="#i-triangle-alert"></use></svg>',
        'Yakin Ingin Menghapus Semuanya?',
        'Langkah ini tidak bisa dibatalkan. Semua catatan Cash Flow, tujuan menabung, refleksi, dan pengaturan akan hilang secara permanen dari perangkat ini.',
        [
            { label: 'Batal', cls: '', fn: _moonClose },
            {
                label: 'Ya, Hapus Semua',
                cls: 'danger',
                fn: function() {
                    _moonClose();
                    localStorage.clear();
                    moonAlert('🗑️ Semua data telah dihapus. Memuat ulang...', 'success');
                    setTimeout(() => { location.reload(); }, 1200);
                }
            }
        ]
    );
}

// Intention Data Functions
function saveIntentionData() {
    intentionData = {
        needs: document.getElementById('intentionNeeds').value,
        wants: document.getElementById('intentionWants').value,
        joys: document.getElementById('intentionJoys').value,
        priority: document.querySelector('input[name="priority"]:checked')?.value || '',
        reflection: document.getElementById('intentionReflection').value
    };
    saveToLocalStorage();
}

function loadIntentionDataOld() {
    // Deprecated - textarea system no longer used
    if (intentionData.needs !== undefined) {
        // Keep for backward compatibility but no longer active
    }
}

/* ── Auto-Bullet System for Intention Textareas ── */

const BULLET = '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg> '; // Moonbow bullet symbol

/**
 * Handle Enter key: insert newline + bullet
 */
function handleIntentionEnter(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        
        const textarea = e.target;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        
        // Insert newline + bullet at cursor position
        const before = value.substring(0, start);
        const after = value.substring(end);
        textarea.value = before + '\n' + BULLET + after;
        
        // Move cursor after the bullet
        const newPos = start + 1 + BULLET.length;
        textarea.setSelectionRange(newPos, newPos);
        
        // Trigger save
        saveIntentionData();
    }
}

/**
 * Handle Backspace: smart removal of empty bullet lines
 */
function handleIntentionBackspace(e) {
    if (e.key === 'Backspace') {
        const textarea = e.target;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        
        // Only intervene if no text is selected (simple cursor)
        if (start === end && start > 0) {
            // Get current line
            const beforeCursor = value.substring(0, start);
            const lastNewline = beforeCursor.lastIndexOf('\n');
            const lineStart = lastNewline === -1 ? 0 : lastNewline + 1;
            const currentLine = value.substring(lineStart, start);
            
            // If line is exactly the bullet (empty bullet line)
            if (currentLine === BULLET) {
                e.preventDefault();
                
                // Remove the entire bullet
                const before = value.substring(0, lineStart);
                const after = value.substring(start);
                textarea.value = before + after;
                
                // Set cursor at the line start
                textarea.setSelectionRange(lineStart, lineStart);
                
                // Trigger save
                saveIntentionData();
            }
        }
    }
}

/**
 * Context-aware: add initial bullet if user starts typing in empty textarea
 */
function handleIntentionInput(e) {
    const textarea = e.target;
    const value = textarea.value;
    
    // If user is typing and textarea only has non-bullet content
    // and doesn't start with bullet, prepend bullet
    if (value.length > 0 && !value.startsWith(BULLET) && !value.includes('\n')) {
        // User just started typing - add bullet at start
        const cursorPos = textarea.selectionStart;
        textarea.value = BULLET + value;
        // Adjust cursor position
        textarea.setSelectionRange(cursorPos + BULLET.length, cursorPos + BULLET.length);
    }
    
    // Call original save function
    saveIntentionData();
}

/**
 * Initialize auto-bullet for all three intention textareas
 */
function initIntentionAutoBullet() {
    const textareaIds = ['intentionNeeds', 'intentionWants', 'intentionJoys'];
    
    textareaIds.forEach(function(id) {
        const textarea = document.getElementById(id);
        if (!textarea) return;
        
        // Attach event listeners
        textarea.addEventListener('keydown', handleIntentionEnter);
        textarea.addEventListener('keydown', handleIntentionBackspace);
        textarea.addEventListener('input', handleIntentionInput);
    });
}



// Reflection Data Functions
