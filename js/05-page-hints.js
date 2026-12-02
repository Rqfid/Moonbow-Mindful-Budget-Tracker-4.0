/* ══════════════════════════════════════════════
   💭 PAGE HINT — undangan reflektif per halaman
   Berbeda dari FAQ (jawaban teknis) dan Daftar
   Istilah (definisi fitur), hint ini bukan tentang
   "apa yang bisa dilakukan di sini" — tapi "apa
   niat baik yang bisa kamu bawa ke halaman ini".
   Isinya berubah otomatis mengikuti halaman yang
   sedang dibuka user, diperbarui lewat updatePageHint()
   yang dipanggil dari showPage().
══════════════════════════════════════════════ */
const PAGE_HINTS = {
    welcome: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>', title: 'Beranda',
        subtitle: 'Tempat kamu memulai',
        body: 'Sebelum melihat angka apa pun, tarik napas dulu. Kamu di sini bukan untuk dihakimi oleh masa lalumu, tapi untuk mengenal dirimu yang sekarang — pelan-pelan, tanpa terburu-buru.'
    },
    moodboard: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-palette"></use></svg>', title: 'Financial Moodboard',
        subtitle: 'Mengingat alasanmu',
        body: 'Sebelum menabung untuk sesuatu, ingat dulu untuk siapa dan untuk apa. Halaman ini bukan tentang gambar yang indah — tapi tentang menyimpan alasan yang membuatmu ingin terus melangkah.'
    },
    cashflow: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>', title: 'Mindful Cash Flow',
        subtitle: 'Mengamati, bukan menghitung',
        body: 'Setiap angka yang kamu catat di sini bukan nilai rapormu. Ini hanya cermin — kamu sedang belajar melihat pola tanpa buru-buru menyalahkan diri sendiri atas apa yang kamu temukan.'
    },
    intention: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-feather"></use></svg>', title: 'Spend with Intention',
        subtitle: 'Jeda sebelum melangkah',
        body: 'Kamu tidak sedang meminta izin untuk membeli sesuatu. Kamu sedang memberi dirimu satu jeda kecil — cukup untuk bertanya, "apakah ini benar-benar untukku, atau untuk versi diriku yang sedang terburu-buru?"'
    },
    nospend: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-ban"></use></svg>', title: 'No Spend Challenge',
        subtitle: 'Latihan, bukan perlombaan',
        body: 'Kalau ada hari yang gagal, itu bukan kegagalanmu sebagai orang yang mengelola uang. Anggap saja begini: kamu sedang berlatih menyadari dorongan, dan latihan yang jujur selalu punya hari yang tidak sempurna.'
    },
    saving: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-gem"></use></svg>', title: 'Saving Tracker',
        subtitle: 'Perjalanan, bukan target',
        body: 'Moon yang belum terisi bukan kekurangan — itu ruang yang menunggu waktumu sendiri. Kecepatanmu menabung tidak perlu dibandingkan dengan siapa pun, termasuk dirimu di masa lalu.'
    },
    reward: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg>', title: 'Reward',
        subtitle: 'Merayakan tanpa syarat',
        body: 'Kamu tidak perlu menunggu pencapaian besar untuk pantas dirayakan. Reward di sini bukan hadiah yang harus diperjuangkan mati-matian — kalau hari ini terasa berat dan kamu masih bertahan, itu sudah alasan yang sah untuk memberi dirimu sedikit kebaikan.'
    },
    annual: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>', title: 'Annual Overview',
        subtitle: 'Gambar besar, bukan skor akhir',
        body: 'Satu tahun penuh naik-turun tidak bisa diringkas jadi baik atau buruk. Lihat pola dari jauh, tapi biarkan dirimu tetap lembut pada bulan-bulan yang terasa berat saat itu terjadi.'
    },
    reflection: {
        emoji: '<svg class="icon" aria-hidden="true"><use href="#i-message-circle"></use></svg>', title: 'Financial Reflection',
        subtitle: 'Jujur pada kertas kosong',
        body: 'Tidak ada jawaban yang salah di sini. Tulisan ini hanya untukmu — tempat paling aman untuk mengakui hal yang mungkin belum berani kamu ucapkan pada siapa pun, termasuk dirimu sendiri.'
    }
};

let _currentHintPage = 'welcome';

function updatePageHint(pageName) {
    _currentHintPage = pageName;
}

function togglePageHint() {
    const modal = document.getElementById('pageHintModal');
    if (!modal.classList.contains('active')) {
        const hint = PAGE_HINTS[_currentHintPage] || PAGE_HINTS.welcome;
        document.getElementById('pageHintEmoji').innerHTML    = hint.emoji;
        document.getElementById('pageHintTitle').textContent    = hint.title;
        document.getElementById('pageHintSubtitle').textContent = hint.subtitle;
        document.getElementById('pageHintBody').textContent     = hint.body;
    }
    modal.classList.toggle('active');
    document.body.style.overflow = modal.classList.contains('active') ? 'hidden' : '';
}

function closePageHintOnOverlay(event) {
    if (event.target.id === 'pageHintModal') {
        togglePageHint();
    }
}

// Close Page Hint with Escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const hintModal = document.getElementById('pageHintModal');
        if (hintModal.classList.contains('active')) {
            togglePageHint();
        }
    }
});

// Close FAQ with Escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const faqModal = document.getElementById('faqModal');
        if (faqModal.classList.contains('active')) {
            toggleFAQ();
        }
    }
});

// Week Management
function getWeekKey(date) {
    const selectedDate = new Date(date);
    const dayOfWeek = selectedDate.getDay();
    const sunday = new Date(selectedDate);
    sunday.setDate(selectedDate.getDate() - dayOfWeek);
    return sunday.toISOString().split('T')[0];
}

function saveWeekData() {
    if (!currentWeekKey) return;
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const weekData = {
        notes: document.getElementById('cashflowNotes').value || '',
        reflections: weekReflections
    };
    days.forEach(day => {
        // Save entries array (not single value)
        weekData[day] = {
            incomeEntries: window.cashflowEntries[day]?.income || [],
            expenseEntries: window.cashflowEntries[day]?.expense || [],
            mood: getMoodValue(day)
        };
    });
    weeklyCashFlow[currentWeekKey] = weekData;
    saveToLocalStorage();
}

function loadWeekData(weekKey) {
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    if (weeklyCashFlow[weekKey]) {
        const weekData = weeklyCashFlow[weekKey];
        days.forEach(day => {
            if (weekData[day]) {
                // Load entries arrays
                window.cashflowEntries[day].income = weekData[day].incomeEntries || [];
                window.cashflowEntries[day].expense = weekData[day].expenseEntries || [];
                
                // Update display based on entries
                updateDayDisplay(day);
                
                // Load mood — setMoodValue otomatis mendaftarkan custom emoji kalau belum dikenal
                setMoodValue(day, weekData[day].mood || '');
            } else {
                // Clear if no data
                window.cashflowEntries[day].income = [];
                window.cashflowEntries[day].expense = [];
                updateDayDisplay(day);
                setMoodValue(day, '');
            }
        });
        document.getElementById('cashflowNotes').value = weekData.notes || '';
        // Load persisted reflection list for this week
        weekReflections = weekData.reflections || [];
        renderReflectionList();
    } else {
        // No data for this week - clear everything
        days.forEach(day => {
            window.cashflowEntries[day].income = [];
            window.cashflowEntries[day].expense = [];
            updateDayDisplay(day);
            setMoodValue(day, '');
        });
        document.getElementById('cashflowNotes').value = '';
        weekReflections = [];
        renderReflectionList();
    }
    calculateTotal();
    loadWeekGoal();
    loadWeekBudget();
}

function updateWeekRange() {
    const dateInput = document.getElementById('weekDate');
    if (!dateInput.value) {
        dateInput.valueAsDate = new Date();
    }

    const selectedDate = new Date(dateInput.value);
    const dayOfWeek = selectedDate.getDay();
    const sunday = new Date(selectedDate);
    sunday.setDate(selectedDate.getDate() - dayOfWeek);
    const saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 6);
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    // Satu tahun → tahun cukup ditulis sekali di ujung ("29 Nov – 5 Des 2026"); lintas tahun → lengkap
    const sameYear = sunday.getFullYear() === saturday.getFullYear();
    const sundayStr = sunday.toLocaleDateString('id-ID', sameYear ? { month: 'short', day: 'numeric' } : options);
    const saturdayStr = saturday.toLocaleDateString('id-ID', options);
    document.getElementById('weekRange').textContent = `${sundayStr} – ${saturdayStr}`;

    // Get new week key
    const newWeekKey = getWeekKey(dateInput.value);

    // Save old week data if switching to a different week
    if (currentWeekKey && currentWeekKey !== newWeekKey) {
        saveWeekData();
    }

    // Update current week key
    currentWeekKey = newWeekKey;

    // Load data for this week
    loadWeekData(currentWeekKey);

    // Tandai kartu hari ini / tampilkan tombol "kembali ke minggu ini"
    if (typeof cfMarkToday === 'function') cfMarkToday();

    // Sync annual year to match cash flow date
    const yearFromDate = selectedDate.getFullYear();
    const yearInput = document.getElementById('yearInput');
    if (yearInput.value != yearFromDate) {
        yearInput.value = yearFromDate;
        loadAnnualData(yearFromDate);
    }
}

function onCashFlowInput() {
    calculateTotal();
    saveWeekData();
    // toggle the subtle Enter hint based on textarea content
    var hint = document.getElementById('reflectionEnterHint');
    hint.classList.toggle('visible', document.getElementById('cashflowNotes').value.trim().length > 0);
}

/* ── Cash Flow Category System ── */

// Income categories with emojis
const incomeCategories = [
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-briefcase"></use></svg>', name: 'Salary', key: 'salary' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-trending-up"></use></svg>', name: 'Investment', key: 'investment' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-laptop"></use></svg>', name: 'Freelance', key: 'freelance' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-building"></use></svg>', name: 'Business', key: 'business' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg>', name: 'Gift', key: 'gift' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>', name: 'Passive', key: 'passive' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg>', name: 'Bonus', key: 'bonus' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>', name: 'Prize', key: 'prize' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-target"></use></svg>', name: 'Commission', key: 'commission' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-refresh-cw"></use></svg>', name: 'Refund', key: 'refund' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>', name: 'Other', key: 'other' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg>', name: 'Custom...', key: 'custom' }
];

// Expense categories with emojis
const expenseCategories = [
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-utensils"></use></svg>', name: 'Food', key: 'food' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-car"></use></svg>', name: 'Transport', key: 'transport' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-home"></use></svg>', name: 'Housing', key: 'housing' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-lightbulb"></use></svg>', name: 'Utilities', key: 'utilities' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-shopping-bag"></use></svg>', name: 'Shopping', key: 'shopping' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-clapperboard"></use></svg>', name: 'Entertainment', key: 'entertainment' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-pill"></use></svg>', name: 'Health', key: 'health' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg>', name: 'Education', key: 'education' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-shirt"></use></svg>', name: 'Fashion', key: 'fashion' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-plane"></use></svg>', name: 'Travel', key: 'travel' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-paw-print"></use></svg>', name: 'Pets', key: 'pets' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-gift"></use></svg>', name: 'Gifts', key: 'gifts' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-credit-card"></use></svg>', name: 'Debt', key: 'debt' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-smartphone"></use></svg>', name: 'Subscription', key: 'subscription' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>', name: 'Other', key: 'other' },
    { emoji: '<svg class="icon" aria-hidden="true"><use href="#i-pencil"></use></svg>', name: 'Custom...', key: 'custom' }
];

// Current modal state
let currentModalInputId = null;
let currentModalType = null; // 'income' or 'expense'
let selectedInputType = null; // 'casual' or 'category'
let selectedCategory = null;

// Global cashflow entries storage (in-memory for current week)
window.cashflowEntries = {
    sun: { income: [], expense: [] },
    mon: { income: [], expense: [] },
    tue: { income: [], expense: [] },
    wed: { income: [], expense: [] },
    thu: { income: [], expense: [] },
    fri: { income: [], expense: [] },
    sat: { income: [], expense: [] }
};

function openCategoryModal(inputId, type) {
    currentModalInputId = inputId;
    currentModalType = type;
    selectedInputType = null;
    selectedCategory = null;

    // Update modal title
    const modalTitle = document.getElementById('modalTitle');
    const modalSubtitle = document.getElementById('modalSubtitle');
    modalTitle.textContent = type === 'income' ? 'Add Income' : 'Add Expense';
    modalSubtitle.textContent = 'Choose input method';

    // Reset UI - always fresh for new entry
    document.getElementById('casualBtn').classList.remove('selected');
    document.getElementById('categoryBtn').classList.remove('selected');
    document.getElementById('categorySelection').classList.remove('active');
    document.getElementById('customCategoryInput').classList.remove('active');
    document.getElementById('modalAmount').value = '';
    document.getElementById('customCategoryName').value = '';
    document.getElementById('customCategoryEmoji').value = '';
    document.getElementById('autotagSuggestion').classList.remove('show');

    // Show modal
    document.getElementById('categoryModal').classList.add('active');
    document.body.style.overflow = 'hidden';

    // Focus on amount input
    setTimeout(() => document.getElementById('modalAmount').focus(), 100);
}

function selectInputType(type) {
    selectedInputType = type;

    // Update button styles
    const casualBtn = document.getElementById('casualBtn');
    const categoryBtn = document.getElementById('categoryBtn');
    casualBtn.classList.remove('selected');
    categoryBtn.classList.remove('selected');

    if (type === 'casual') {
        casualBtn.classList.add('selected');
        document.getElementById('categorySelection').classList.remove('active');
    } else {
        categoryBtn.classList.add('selected');
        document.getElementById('categorySelection').classList.add('active');
        
        // Populate category grid
        const categoryGrid = document.getElementById('categoryGrid');
        categoryGrid.innerHTML = '';
        
        const categories = currentModalType === 'income' ? incomeCategories : expenseCategories;
        categories.forEach(category => {
            const div = document.createElement('div');
            div.className = 'category-item';
            if (selectedCategory && selectedCategory.key === category.key) {
                div.classList.add('selected');
            }
            div.onclick = () => selectCategory(category, div);
            div.innerHTML = `
                        <span class="category-item-emoji">${category.emoji}</span>
                        <span class="category-item-name">${category.name}</span>
                    `;
            categoryGrid.appendChild(div);
        });
    }
}

function selectCategory(category, element) {
    selectedCategory = category;
    
    // Remove selected class from all
    document.querySelectorAll('.category-item').forEach(item => {
        item.classList.remove('selected');
    });
    
    // Add selected class to clicked element
    element.classList.add('selected');

    // Show custom input if custom category selected
    const customInput = document.getElementById('customCategoryInput');
    if (category.key === 'custom') {
        customInput.classList.add('active');
        // Focus on custom input
        setTimeout(() => document.getElementById('customCategoryName').focus(), 100);
    } else {
        customInput.classList.remove('active');
        document.getElementById('customCategoryName').value = '';
        document.getElementById('customCategoryEmoji').value = '';
    }
}

function submitCategoryInput() {
    let amount = parseFloat(document.getElementById('modalAmount').value);
    
    if (!amount || amount <= 0) {
        moonAlert('Please enter a valid amount.', 'warning');
        return;
    }
    if (amount > 999999999) amount = 999999999;

    if (!selectedInputType) {
        moonAlert('Please select input type — Casual or Category.', 'warning');
        return;
    }

    if (selectedInputType === 'category' && !selectedCategory) {
        moonAlert('Please select a category.', 'warning');
        return;
    }

    // Handle custom category
    let finalCategory = selectedCategory;
    if (selectedInputType === 'category' && selectedCategory.key === 'custom') {
        const customName = document.getElementById('customCategoryName').value.trim().slice(0, 40);
        const customEmoji = document.getElementById('customCategoryEmoji').value.trim().slice(0, 10);
        
        if (!customName) {
            moonAlert('Please enter a category name.', 'warning');
            return;
        }
        
        const emoji = customEmoji || '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>';
        
        finalCategory = {
            emoji: emoji,
            name: customName,
            key: 'custom_' + Date.now()
        };

        // Ingat pasangan nama+emoji ini untuk disarankan lagi lain kali
        saveAutoTagRule(customName, emoji);
    }

    // Get day from inputId (e.g., 'sun-in' -> 'sun')
    const day = currentModalInputId.split('-')[0];
    const type = currentModalType; // 'income' or 'expense'

    // Create entry object
    const entry = {
        id: Date.now(),
        amount: amount,
        type: selectedInputType, // 'casual' or 'category'
        category: selectedInputType === 'category' ? finalCategory.key : '',
        categoryEmoji: selectedInputType === 'category' ? finalCategory.emoji : '',
        categoryName: selectedInputType === 'category' ? finalCategory.name : '',
        timestamp: new Date().toISOString()
    };

    // Add entry to the appropriate array
    if (type === 'income') {
        window.cashflowEntries[day].income.push(entry);
    } else {
        window.cashflowEntries[day].expense.push(entry);
    }

    // Update display for this day
    updateDayDisplay(day);

    // Trigger calculation and save
    calculateTotal();
    saveWeekData();

    // Close modal
    closeCategoryModal();
}

// Update display for a specific day based on entries
function updateDayDisplay(day) {
    const incomeInput = document.getElementById(day + '-in');
    const expenseInput = document.getElementById(day + '-out');
    
    // Calculate totals
    const incomeTotal = window.cashflowEntries[day].income.reduce((sum, entry) => sum + entry.amount, 0);
    const expenseTotal = window.cashflowEntries[day].expense.reduce((sum, entry) => sum + entry.amount, 0);
    
    // Update display - show total only
    if (incomeTotal > 0) {
        incomeInput.value = `Rp ${incomeTotal.toLocaleString('id-ID')}`;
        incomeInput.dataset.numericValue = incomeTotal;
    } else {
        incomeInput.value = '';
        incomeInput.dataset.numericValue = '';
    }
    
    if (expenseTotal > 0) {
        expenseInput.value = `Rp ${expenseTotal.toLocaleString('id-ID')}`;
        expenseInput.dataset.numericValue = expenseTotal;
    } else {
        expenseInput.value = '';
        expenseInput.dataset.numericValue = '';
    }
}

function closeCategoryModal() {
    document.getElementById('categoryModal').classList.remove('active');
    document.body.style.overflow = '';
}

// Close modal when clicking outside
document.addEventListener('click', function(event) {
    const modal = document.getElementById('categoryModal');
    if (event.target === modal) {
        closeCategoryModal();
    }
});

/* ── Cash Flow History System ── */

// Initialize click handlers for all cashflow inputs after DOM loads.
// Hold-to-view mechanism dihapus — riwayat sekarang diakses lewat
// tombol 🕘 kecil di samping tiap kolom (menghindari native
// text-selection/inspect menu yang muncul saat tap-and-hold di iOS/Android/Chrome).
function initializeCashflowInputs() {
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    
    days.forEach(day => {
        const incomeInput  = document.getElementById(day + '-in');
        const expenseInput = document.getElementById(day + '-out');
        
        attachClickHandler(incomeInput,  day, 'income');
        attachClickHandler(expenseInput, day, 'expense');
    });
}

function attachClickHandler(el, day, type) {
    if (!el) return;
    el.addEventListener('click', function() {
        openCategoryModal(el.id, type);
    });
}

// Open history modal for specific day
function openHistoryModal(day, type) {
    const modal = document.getElementById('historyModal');
    const title = document.getElementById('historyTitle');
    const subtitle = document.getElementById('historySubtitle');
    
    const dayNames = {
        sun: 'Sunday',
        mon: 'Monday',
        tue: 'Tuesday',
        wed: 'Wednesday',
        thu: 'Thursday',
        fri: 'Friday',
        sat: 'Saturday'
    };
    
    const dayName = dayNames[day];
    const icon = type === 'income' ? '<svg class="icon" aria-hidden="true"><use href="#i-wallet"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-banknote"></use></svg>';
    
    title.innerHTML = `${icon} ${dayName} - ${type === 'income' ? 'Income' : 'Expense'}`;
    subtitle.textContent = `All ${type} entries for ${dayName}`;
    
    // Load and display history for this specific day
    loadHistory(day, type);
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close history modal
function closeHistoryModal() {
    document.getElementById('historyModal').classList.remove('active');
    document.body.style.overflow = '';
}

// Close history modal when clicking outside
document.addEventListener('click', function(event) {
    const modal = document.getElementById('historyModal');
    if (event.target === modal) {
        closeHistoryModal();
    }
});

// Load and display history for specific day
function loadHistory(day, type) {
    const historyList = document.getElementById('historyList');
    const historyEmpty = document.getElementById('historyEmpty');
    
    // Get entries for this day and type
    const entries = type === 'income' 
        ? window.cashflowEntries[day].income 
        : window.cashflowEntries[day].expense;
    
    // Display entries
    if (entries.length === 0) {
        historyList.style.display = 'none';
        historyEmpty.style.display = 'block';
    } else {
        historyList.style.display = 'flex';
        historyEmpty.style.display = 'none';
        
        // Calculate total
        const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
        
        historyList.innerHTML = entries.map((entry, index) => {
            const categoryDisplay = entry.categoryEmoji 
                ? `<span class="history-item-emoji">${entry.categoryEmoji}</span> ${escapeHTML(entry.categoryName) || getCategoryName(entry.category, type)}`
                : 'Casual Entry';

            // Source tag — kalau berasal dari Spend With Intention, buat clickable menuju halaman itu
            let sourceTag = '';
            if (entry.sourceTag) {
                const isIntention = entry.source === 'intention';
                sourceTag = isIntention
                    ? `<span onclick="closeHistoryModal(); showPage('intention');" style="display:inline-block;margin-top:5px;font-size:0.7em;padding:2px 8px;border-radius:20px;background:rgba(212,175,55,0.15);border:1px solid #d4af37;color:#b8962e;font-style:italic;cursor:pointer;text-decoration:underline;">${escapeHTML(entry.sourceTag)} <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></span>`
                    : `<span style="display:inline-block;margin-top:5px;font-size:0.7em;padding:2px 8px;border-radius:20px;background:var(--bg-beige);border:1px solid var(--border-color);color:var(--text-tertiary);font-style:italic;">${escapeHTML(entry.sourceTag)}</span>`;
            }

            return `
                        <div class="history-item">
                            <div class="history-item-header">
                                <div class="history-item-day">Entry ${index + 1}</div>
                                <div class="history-item-type ${type}">${type === 'income' ? 'Income' : 'Expense'}</div>
                            </div>
                            <div class="history-item-amount">Rp ${entry.amount.toLocaleString('en-US')}</div>
                            <div class="history-item-category">${categoryDisplay}</div>
                            ${sourceTag}
                            <button class="history-delete-btn" onclick="deleteEntry('${day}', '${type}', '${entry.id}')"><svg class="icon" aria-hidden="true"><use href="#i-trash-2"></use></svg> Delete</button>
                        </div>
                    `;
        }).join('') + `
                    <div class="history-total">
                        <div class="history-total-label">Total ${type === 'income' ? 'Income' : 'Expense'}:</div>
                        <div class="history-total-amount">Rp ${total.toLocaleString('en-US')}</div>
                    </div>
                `;
    }
}

function deleteEntry(day, type, entryId) {
    moonConfirm('This entry will be permanently removed.', function() {
        const entries = type === 'income'
            ? window.cashflowEntries[day].income
            : window.cashflowEntries[day].expense;
        const index = entries.findIndex(e => e.id == entryId);
        if (index !== -1) {
            entries.splice(index, 1);
            updateDayDisplay(day);
            calculateTotal();
            saveWeekData();
            loadHistory(day, type);
        }
    }, { danger: true, title: 'Hapus catatan ini?', okLabel: 'Hapus' });
}

// Helper function to get category name from key
function getCategoryName(categoryKey, type) {
    const categories = type === 'income' ? incomeCategories : expenseCategories;
    const category = categories.find(c => c.key === categoryKey);
    return category ? category.name : 'Unknown';
}
