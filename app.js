// ===== E-Scan Installment Manager - Main Application =====

(function() {
    'use strict';

    // ===== Data Store =====
    const STORAGE_KEYS = {
        CUSTOMERS: 'escan_customers',
        INSTALLMENTS: 'escan_installments',
        PAYMENTS: 'escan_payments',
        THEME: 'escan_theme'
    };

    function loadData(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch { return []; }
    }

    function saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    let customers = loadData(STORAGE_KEYS.CUSTOMERS);
    let installments = loadData(STORAGE_KEYS.INSTALLMENTS);
    let payments = loadData(STORAGE_KEYS.PAYMENTS);

    // ===== DOM Elements =====
    const sidebar = document.getElementById('sidebar');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const mainContent = document.getElementById('main-content');

    // Navigation
    const navItems = document.querySelectorAll('.nav-item');

    // Modals
    const modalCustomer = document.getElementById('modal-customer');
    const modalInstallment = document.getElementById('modal-installment');
    const modalCustomerDetail = document.getElementById('modal-customer-detail');
    const modalInstallmentDetail = document.getElementById('modal-installment-detail');
    const modalConfirm = document.getElementById('modal-confirm');

    // Forms
    const formCustomer = document.getElementById('form-customer');
    const formInstallment = document.getElementById('form-installment');

    // ===== Theme =====
    function initTheme() {
        const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(STORAGE_KEYS.THEME, next);
    });

    initTheme();

    // ===== Navigation =====
    function navigate(pageName) {
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        navItems.forEach(n => n.classList.remove('active'));

        const page = document.getElementById('page-' + pageName);
        const nav = document.querySelector(`[data-page="${pageName}"]`);

        if (page) page.classList.add('active');
        if (nav) nav.classList.add('active');

        // Close mobile sidebar
        sidebar.classList.remove('open');

        // Refresh page data
        refreshPageData(pageName);
    }

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navigate(item.dataset.page);
        });
    });

    mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    // Close sidebar on outside click
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
            sidebar.classList.remove('open');
        }
    });

    // ===== Utilities =====
    function formatCurrency(amount) {
        return new Intl.NumberFormat('ar-IQ').format(amount) + ' د.ع';
    }

    function formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('ar-IQ', { year: 'numeric', month: 'long', day: 'numeric' });
    }

    function formatDateShort(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('ar-IQ', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    function getInitials(name) {
        return name.split(' ').map(w => w[0]).join('').slice(0, 2);
    }

    function daysDiff(date1, date2) {
        const d1 = new Date(date1);
        const d2 = new Date(date2);
        return Math.floor((d1 - d2) / (1000 * 60 * 60 * 24));
    }

    function addDays(date, days) {
        const d = new Date(date);
        d.setDate(d.getDate() + days);
        return d.toISOString().split('T')[0];
    }

    function addMonths(date, months) {
        const d = new Date(date);
        d.setMonth(d.getMonth() + months);
        return d.toISOString().split('T')[0];
    }

    function today() {
        return new Date().toISOString().split('T')[0];
    }

    // ===== Toast Notifications =====
    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const icons = {
            success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
            error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${message}</span>
            <button class="toast-close">&times;</button>
        `;

        container.appendChild(toast);

        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.style.animation = 'toastIn 0.3s reverse';
            setTimeout(() => toast.remove(), 300);
        });

        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'toastIn 0.3s reverse';
                setTimeout(() => toast.remove(), 300);
            }
        }, 4000);
    }

    // ===== Confirm Dialog =====
    function showConfirm(title, message) {
        return new Promise((resolve) => {
            document.getElementById('confirm-title').textContent = title;
            document.getElementById('confirm-message').textContent = message;
            modalConfirm.classList.add('active');

            const yesBtn = document.getElementById('btn-confirm-yes');
            const noBtn = document.getElementById('btn-confirm-no');

            function cleanup() {
                modalConfirm.classList.remove('active');
                yesBtn.removeEventListener('click', onYes);
                noBtn.removeEventListener('click', onNo);
            }

            function onYes() { cleanup(); resolve(true); }
            function onNo() { cleanup(); resolve(false); }

            yesBtn.addEventListener('click', onYes);
            noBtn.addEventListener('click', onNo);
        });
    }

    // ===== Modal Helpers =====
    function openModal(modal) {
        modal.classList.add('active');
    }

    function closeModal(modal) {
        modal.classList.remove('active');
    }

    // Close modals
    document.getElementById('close-customer-modal').addEventListener('click', () => closeModal(modalCustomer));
    document.getElementById('btn-cancel-customer').addEventListener('click', () => closeModal(modalCustomer));
    document.getElementById('close-installment-modal').addEventListener('click', () => closeModal(modalInstallment));
    document.getElementById('btn-cancel-installment').addEventListener('click', () => closeModal(modalInstallment));
    document.getElementById('close-detail-modal').addEventListener('click', () => closeModal(modalCustomerDetail));
    document.getElementById('close-installment-detail-modal').addEventListener('click', () => closeModal(modalInstallmentDetail));

    // Close on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal(overlay);
        });
    });

    // ===== Customer Management =====
    document.getElementById('btn-add-customer').addEventListener('click', () => {
        formCustomer.reset();
        document.getElementById('customer-id').value = '';
        document.getElementById('modal-customer-title').textContent = 'إضافة زبون جديد';
        document.getElementById('btn-save-customer').textContent = 'حفظ الزبون';
        document.getElementById('id-photo-preview').style.display = 'none';
        document.querySelector('#file-upload-area span').textContent = 'اضغط لرفع صورة الهوية';
        openModal(modalCustomer);
    });

    // File Upload
    const fileUploadArea = document.getElementById('file-upload-area');
    const fileInput = document.getElementById('customer-id-photo');
    const photoPreview = document.getElementById('id-photo-preview');

    fileUploadArea.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                photoPreview.src = ev.target.result;
                photoPreview.style.display = 'block';
                document.querySelector('#file-upload-area span').textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });

    // Save Customer
    formCustomer.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('customer-id').value;
        const name = document.getElementById('customer-name').value.trim();
        const phone = document.getElementById('customer-phone').value.trim();
        const notes = document.getElementById('customer-notes').value.trim();
        const photo = photoPreview.style.display !== 'none' ? photoPreview.src : null;

        if (!name || !phone) {
            showToast('الرجاء ملء جميع الحقول المطلوبة', 'error');
            return;
        }

        if (id) {
            // Edit
            const idx = customers.findIndex(c => c.id === id);
            if (idx !== -1) {
                customers[idx].name = name;
                customers[idx].phone = phone;
                customers[idx].notes = notes;
                if (photo) customers[idx].photo = photo;
                showToast('تم تحديث بيانات الزبون بنجاح');
            }
        } else {
            // Add
            customers.push({
                id: generateId(),
                name,
                phone,
                notes,
                photo,
                createdAt: today()
            });
            showToast('تمت إضافة الزبون بنجاح');
        }

        saveData(STORAGE_KEYS.CUSTOMERS, customers);
        closeModal(modalCustomer);
        renderCustomers();
        refreshDashboard();
    });

    function renderCustomers(filter = '') {
        const grid = document.getElementById('customers-grid');
        let filtered = customers;

        if (filter) {
            filtered = customers.filter(c =>
                c.name.includes(filter) || c.phone.includes(filter)
            );
        }

        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="empty-state large">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
                    </svg>
                    <h3>${filter ? 'لا توجد نتائج' : 'لا يوجد زبائن بعد'}</h3>
                    <p>${filter ? 'جرب كلمة بحث مختلفة' : 'ابدأ بإضافة أول زبون لك'}</p>
                </div>`;
            return;
        }

        grid.innerHTML = filtered.map(c => {
            const custInstallments = installments.filter(i => i.customerId === c.id);
            const activeCount = custInstallments.filter(i => getInstallmentStatus(i) !== 'completed').length;
            const totalAmount = custInstallments.reduce((sum, i) => sum + i.totalAmount, 0);

            return `
                <div class="customer-card" data-id="${c.id}">
                    <div class="customer-card-header">
                        <div class="customer-avatar">${getInitials(c.name)}</div>
                        <div class="customer-card-info">
                            <h3>${c.name}</h3>
                            <p>${c.phone}</p>
                        </div>
                    </div>
                    <div class="customer-card-stats">
                        <div class="customer-stat">
                            <span>أقساط نشطة</span>
                            <span>${activeCount}</span>
                        </div>
                        <div class="customer-stat">
                            <span>إجمالي المبالغ</span>
                            <span>${formatCurrency(totalAmount)}</span>
                        </div>
                    </div>
                    <div class="customer-card-actions">
                        <button class="btn btn-sm btn-primary" onclick="window.escan.viewCustomer('${c.id}')">عرض التفاصيل</button>
                        <button class="btn btn-sm btn-ghost" onclick="window.escan.editCustomer('${c.id}')">تعديل</button>
                        <button class="btn btn-sm btn-ghost" onclick="window.escan.deleteCustomer('${c.id}')" style="color:var(--danger)">حذف</button>
                    </div>
                </div>`;
        }).join('');
    }

    // Search
    document.getElementById('search-customer').addEventListener('input', (e) => {
        renderCustomers(e.target.value.trim());
    });

    // ===== Installment Status Helper =====
    function getInstallmentSchedule(inst) {
        const schedule = [];
        for (let i = 0; i < inst.installmentCount; i++) {
            let dueDate;
            if (inst.interval === 'weekly') {
                dueDate = addDays(inst.startDate, i * 7);
            } else if (inst.interval === 'biweekly') {
                dueDate = addDays(inst.startDate, i * 14);
            } else {
                dueDate = addMonths(inst.startDate, i);
            }

            const amount = Math.round(inst.totalAmount / inst.installmentCount);
            const paid = payments.filter(p => p.installmentId === inst.id && p.paymentNumber === (i + 1));
            const isPaid = paid.length > 0;

            schedule.push({
                number: i + 1,
                dueDate,
                amount,
                isPaid,
                paidDate: isPaid ? paid[0].paidDate : null
            });
        }
        return schedule;
    }

    function getInstallmentStatus(inst) {
        const schedule = getInstallmentSchedule(inst);
        const allPaid = schedule.every(s => s.isPaid);
        if (allPaid) return 'completed';

        const hasOverdue = schedule.some(s => !s.isPaid && daysDiff(today(), s.dueDate) > 0);
        if (hasOverdue) return 'overdue';

        return 'active';
    }

    function getInstallmentPaidCount(inst) {
        return payments.filter(p => p.installmentId === inst.id).length;
    }

    function getInstallmentPaidAmount(inst) {
        const paidCount = getInstallmentPaidCount(inst);
        const perInstallment = Math.round(inst.totalAmount / inst.installmentCount);
        return paidCount * perInstallment;
    }

    // ===== Installment Management =====
    document.getElementById('btn-add-installment').addEventListener('click', () => {
        if (customers.length === 0) {
            showToast('أضف زبون أولاً قبل إنشاء قسط', 'warning');
            return;
        }
        formInstallment.reset();
        populateCustomerSelect();
        document.getElementById('installment-preview').style.display = 'none';
        document.getElementById('installment-start-date').value = today();
        openModal(modalInstallment);
    });

    function populateCustomerSelect() {
        const select = document.getElementById('installment-customer');
        select.innerHTML = '<option value="">-- اختر زبون --</option>';
        customers.forEach(c => {
            select.innerHTML += `<option value="${c.id}">${c.name} - ${c.phone}</option>`;
        });
    }

    // Preview installment calculation
    const totalInput = document.getElementById('installment-total');
    const countInput = document.getElementById('installment-count');
    const startDateInput = document.getElementById('installment-start-date');
    const intervalSelect = document.getElementById('installment-interval');

    function updatePreview() {
        const total = parseFloat(totalInput.value);
        const count = parseInt(countInput.value);
        const startDate = startDateInput.value;
        const interval = intervalSelect.value;

        if (total && count && startDate) {
            const perInstallment = Math.round(total / count);
            let lastDate;
            if (interval === 'weekly') lastDate = addDays(startDate, (count - 1) * 7);
            else if (interval === 'biweekly') lastDate = addDays(startDate, (count - 1) * 14);
            else lastDate = addMonths(startDate, count - 1);

            document.getElementById('preview-amount').textContent = formatCurrency(perInstallment);
            document.getElementById('preview-last-date').textContent = formatDate(lastDate);
            document.getElementById('installment-preview').style.display = 'block';
        } else {
            document.getElementById('installment-preview').style.display = 'none';
        }
    }

    [totalInput, countInput, startDateInput, intervalSelect].forEach(el => {
        el.addEventListener('input', updatePreview);
        el.addEventListener('change', updatePreview);
    });

    // Save Installment
    formInstallment.addEventListener('submit', (e) => {
        e.preventDefault();
        const customerId = document.getElementById('installment-customer').value;
        const totalAmount = parseFloat(totalInput.value);
        const installmentCount = parseInt(countInput.value);
        const startDate = startDateInput.value;
        const interval = intervalSelect.value;
        const notes = document.getElementById('installment-notes').value.trim();

        if (!customerId || !totalAmount || !installmentCount || !startDate) {
            showToast('الرجاء ملء جميع الحقول المطلوبة', 'error');
            return;
        }

        installments.push({
            id: generateId(),
            customerId,
            totalAmount,
            installmentCount,
            startDate,
            interval,
            notes,
            createdAt: today()
        });

        saveData(STORAGE_KEYS.INSTALLMENTS, installments);
        closeModal(modalInstallment);
        renderInstallments();
        refreshDashboard();
        showToast('تم إنشاء القسط بنجاح');
    });

    function renderInstallments(filter = 'all') {
        const list = document.getElementById('installments-list');
        let filtered = installments;

        if (filter !== 'all') {
            filtered = installments.filter(i => getInstallmentStatus(i) === filter);
        }

        if (filtered.length === 0) {
            list.innerHTML = `
                <div class="empty-state large">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3">
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                        <line x1="1" y1="10" x2="23" y2="10"/>
                    </svg>
                    <h3>لا توجد أقساط</h3>
                    <p>${filter !== 'all' ? 'لا توجد أقساط بهذه الحالة' : 'أنشئ أول قسط لأحد زبائنك'}</p>
                </div>`;
            return;
        }

        list.innerHTML = filtered.map(inst => {
            const customer = customers.find(c => c.id === inst.customerId);
            const status = getInstallmentStatus(inst);
            const paidCount = getInstallmentPaidCount(inst);
            const paidAmount = getInstallmentPaidAmount(inst);
            const remaining = inst.totalAmount - paidAmount;
            const progress = (paidCount / inst.installmentCount) * 100;
            const perInstallment = Math.round(inst.totalAmount / inst.installmentCount);

            const statusLabels = {
                active: 'نشط',
                completed: 'مكتمل',
                overdue: 'متأخر'
            };

            return `
                <div class="installment-card" onclick="window.escan.viewInstallment('${inst.id}')">
                    <div class="installment-card-header">
                        <h3>${customer ? customer.name : 'زبون محذوف'}</h3>
                        <span class="status-badge ${status}">
                            <span class="status-dot"></span>
                            ${statusLabels[status]}
                        </span>
                    </div>
                    <div class="installment-card-body">
                        <div class="installment-info">
                            <span class="installment-info-label">المبلغ الكلي</span>
                            <span class="installment-info-value">${formatCurrency(inst.totalAmount)}</span>
                        </div>
                        <div class="installment-info">
                            <span class="installment-info-label">مبلغ القسط</span>
                            <span class="installment-info-value">${formatCurrency(perInstallment)}</span>
                        </div>
                        <div class="installment-info">
                            <span class="installment-info-label">المدفوع</span>
                            <span class="installment-info-value">${paidCount} / ${inst.installmentCount}</span>
                        </div>
                        <div class="installment-info">
                            <span class="installment-info-label">المتبقي</span>
                            <span class="installment-info-value">${formatCurrency(remaining)}</span>
                        </div>
                    </div>
                    <div class="installment-progress">
                        <div class="progress-bar">
                            <div class="progress-fill ${status === 'completed' ? 'complete' : ''} ${status === 'overdue' ? 'overdue' : ''}" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-label">
                            <span>${Math.round(progress)}% مكتمل</span>
                            <span>${formatDateShort(inst.startDate)}</span>
                        </div>
                    </div>
                </div>`;
        }).join('');
    }

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderInstallments(btn.dataset.filter);
        });
    });

    // ===== Installment Detail View =====
    function viewInstallment(instId) {
        const inst = installments.find(i => i.id === instId);
        if (!inst) return;

        const customer = customers.find(c => c.id === inst.customerId);
        const schedule = getInstallmentSchedule(inst);
        const status = getInstallmentStatus(inst);
        const paidAmount = getInstallmentPaidAmount(inst);
        const remaining = inst.totalAmount - paidAmount;
        const perInstallment = Math.round(inst.totalAmount / inst.installmentCount);

        const statusLabels = { active: 'نشط', completed: 'مكتمل', overdue: 'متأخر' };
        const intervalLabels = { monthly: 'شهري', weekly: 'أسبوعي', biweekly: 'كل أسبوعين' };

        const body = document.getElementById('installment-detail-body');
        document.getElementById('detail-installment-title').textContent = `قسط: ${customer ? customer.name : 'غير معروف'}`;

        body.innerHTML = `
            <div class="detail-section">
                <h3>معلومات القسط</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <span class="detail-label">الحالة</span>
                        <span class="status-badge ${status}"><span class="status-dot"></span>${statusLabels[status]}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">المبلغ الكلي</span>
                        <span class="detail-value">${formatCurrency(inst.totalAmount)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">مبلغ كل قسط</span>
                        <span class="detail-value">${formatCurrency(perInstallment)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">فترة الدفع</span>
                        <span class="detail-value">${intervalLabels[inst.interval]}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">المُحصّل</span>
                        <span class="detail-value" style="color:var(--success)">${formatCurrency(paidAmount)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">المتبقي</span>
                        <span class="detail-value" style="color:var(--danger)">${formatCurrency(remaining)}</span>
                    </div>
                </div>
                ${inst.notes ? `<p style="margin-top:12px;color:var(--text-secondary);font-size:0.88rem">📝 ${inst.notes}</p>` : ''}
            </div>
            <div class="detail-section">
                <h3>جدول الدفعات</h3>
                <div class="schedule-list">
                    ${schedule.map(s => {
                        let itemClass = '';
                        if (s.isPaid) itemClass = 'paid';
                        else if (daysDiff(today(), s.dueDate) > 0) itemClass = 'overdue';
                        else if (daysDiff(today(), s.dueDate) >= -3) itemClass = 'current';

                        return `
                            <div class="schedule-item ${itemClass}">
                                <div class="schedule-right">
                                    <span class="schedule-num">القسط ${s.number}</span>
                                    <span class="schedule-date">${formatDateShort(s.dueDate)}</span>
                                </div>
                                <div class="schedule-left">
                                    <span class="schedule-amount">${formatCurrency(s.amount)}</span>
                                    ${s.isPaid
                                        ? '<span class="status-badge completed"><span class="status-dot"></span>مدفوع</span>'
                                        : `<button class="btn btn-sm btn-success" onclick="window.escan.payInstallment('${inst.id}', ${s.number})">دفع الآن</button>`
                                    }
                                </div>
                            </div>`;
                    }).join('')}
                </div>
            </div>
            <div style="margin-top:16px;display:flex;gap:8px;">
                <button class="btn btn-danger btn-sm" onclick="window.escan.deleteInstallment('${inst.id}')">
                    حذف القسط
                </button>
            </div>
        `;

        openModal(modalInstallmentDetail);
    }

    // ===== Payment Recording =====
    function payInstallment(instId, paymentNumber) {
        const inst = installments.find(i => i.id === instId);
        if (!inst) return;

        const existing = payments.find(p => p.installmentId === instId && p.paymentNumber === paymentNumber);
        if (existing) {
            showToast('هذه الدفعة مسجلة مسبقاً', 'warning');
            return;
        }

        const amount = Math.round(inst.totalAmount / inst.installmentCount);

        payments.push({
            id: generateId(),
            installmentId: instId,
            customerId: inst.customerId,
            paymentNumber,
            amount,
            paidDate: today()
        });

        saveData(STORAGE_KEYS.PAYMENTS, payments);
        showToast('تم تسجيل الدفعة بنجاح ✅');

        // Refresh the detail view
        viewInstallment(instId);
        refreshDashboard();
    }

    // ===== Payments Table =====
    function renderPayments() {
        const tbody = document.getElementById('payments-tbody');
        const emptyState = document.getElementById('payments-empty');

        if (payments.length === 0) {
            tbody.innerHTML = '';
            emptyState.style.display = 'flex';
            return;
        }

        emptyState.style.display = 'none';
        const sorted = [...payments].sort((a, b) => new Date(b.paidDate) - new Date(a.paidDate));

        tbody.innerHTML = sorted.map(p => {
            const customer = customers.find(c => c.id === p.customerId);
            return `
                <tr>
                    <td>${customer ? customer.name : 'غير معروف'}</td>
                    <td>${formatCurrency(p.amount)}</td>
                    <td>${formatDateShort(p.paidDate)}</td>
                    <td>القسط ${p.paymentNumber}</td>
                    <td><span class="payment-status paid">✓ مدفوع</span></td>
                </tr>`;
        }).join('');
    }

    // ===== Reports =====
    function renderReports() {
        // Overdue report
        const overdueList = document.getElementById('report-overdue-list');
        const overdueInstallments = installments.filter(i => getInstallmentStatus(i) === 'overdue');

        if (overdueInstallments.length === 0) {
            overdueList.innerHTML = '<div class="empty-state"><p>لا يوجد متأخرون 🎉</p></div>';
        } else {
            overdueList.innerHTML = overdueInstallments.map(inst => {
                const customer = customers.find(c => c.id === inst.customerId);
                const schedule = getInstallmentSchedule(inst);
                const overduePayments = schedule.filter(s => !s.isPaid && daysDiff(today(), s.dueDate) > 0);
                const overdueAmount = overduePayments.reduce((sum, s) => sum + s.amount, 0);

                return `
                    <div class="report-item">
                        <div class="report-item-info">
                            <span class="report-item-name">${customer ? customer.name : 'غير معروف'}</span>
                            <span class="report-item-sub">${overduePayments.length} دفعة متأخرة</span>
                        </div>
                        <span class="report-item-amount overdue">${formatCurrency(overdueAmount)}</span>
                    </div>`;
            }).join('');
        }

        // Paid (completed) report
        const paidList = document.getElementById('report-paid-list');
        const completedInstallments = installments.filter(i => getInstallmentStatus(i) === 'completed');

        if (completedInstallments.length === 0) {
            paidList.innerHTML = '<div class="empty-state"><p>لا يوجد مسددون بعد</p></div>';
        } else {
            paidList.innerHTML = completedInstallments.map(inst => {
                const customer = customers.find(c => c.id === inst.customerId);
                return `
                    <div class="report-item">
                        <div class="report-item-info">
                            <span class="report-item-name">${customer ? customer.name : 'غير معروف'}</span>
                            <span class="report-item-sub">${inst.installmentCount} قسط - مكتمل ✅</span>
                        </div>
                        <span class="report-item-amount paid">${formatCurrency(inst.totalAmount)}</span>
                    </div>`;
            }).join('');
        }

        // Financial Summary
        const totalAmount = installments.reduce((sum, i) => sum + i.totalAmount, 0);
        const collectedAmount = payments.reduce((sum, p) => sum + p.amount, 0);
        const remainingAmount = totalAmount - collectedAmount;
        const percentage = totalAmount > 0 ? Math.round((collectedAmount / totalAmount) * 100) : 0;

        document.getElementById('report-total-amount').textContent = formatCurrency(totalAmount);
        document.getElementById('report-collected').textContent = formatCurrency(collectedAmount);
        document.getElementById('report-remaining').textContent = formatCurrency(remainingAmount);
        document.getElementById('report-percentage').textContent = percentage + '%';
        document.getElementById('report-progress').style.width = percentage + '%';
    }

    // ===== Reminders =====
    function renderReminders() {
        const list = document.getElementById('reminders-list');
        const badge = document.getElementById('reminder-badge');

        const upcoming = [];

        installments.forEach(inst => {
            const schedule = getInstallmentSchedule(inst);
            const customer = customers.find(c => c.id === inst.customerId);

            schedule.forEach(s => {
                if (s.isPaid) return;

                const diff = daysDiff(s.dueDate, today());
                let type = '';
                let label = '';

                if (diff < 0) {
                    // Overdue
                    type = 'overdue';
                    label = `متأخر ${Math.abs(diff)} يوم`;
                } else if (diff === 0) {
                    type = 'today';
                    label = 'اليوم!';
                } else if (diff <= 7) {
                    type = 'upcoming';
                    label = `بعد ${diff} ${diff === 1 ? 'يوم' : 'أيام'}`;
                } else {
                    return; // Don't show far future
                }

                upcoming.push({
                    type,
                    label,
                    dueDate: s.dueDate,
                    diff,
                    customerName: customer ? customer.name : 'غير معروف',
                    amount: s.amount,
                    installmentId: inst.id,
                    paymentNumber: s.number
                });
            });
        });

        // Sort: overdue first, then today, then upcoming
        upcoming.sort((a, b) => {
            const order = { overdue: 0, today: 1, upcoming: 2 };
            return (order[a.type] - order[b.type]) || (new Date(a.dueDate) - new Date(b.dueDate));
        });

        // Update badge
        const overdueAndTodayCount = upcoming.filter(r => r.type === 'overdue' || r.type === 'today').length;
        if (overdueAndTodayCount > 0) {
            badge.textContent = overdueAndTodayCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }

        if (upcoming.length === 0) {
            list.innerHTML = `
                <div class="empty-state large">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                    <h3>لا توجد تنبيهات</h3>
                    <p>جميع الدفعات بعيدة أو مسددة</p>
                </div>`;
            return;
        }

        list.innerHTML = upcoming.map(r => `
            <div class="reminder-item ${r.type}">
                <div class="reminder-info">
                    <span class="reminder-name">${r.customerName}</span>
                    <span class="reminder-detail">القسط ${r.paymentNumber} - ${formatCurrency(r.amount)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px;">
                    <span class="reminder-date ${r.type}">${r.label}</span>
                    <button class="btn btn-sm btn-success" onclick="window.escan.payInstallment('${r.installmentId}', ${r.paymentNumber})">دفع</button>
                </div>
            </div>
        `).join('');
    }

    // Browser notifications
    document.getElementById('btn-enable-notifications').addEventListener('click', () => {
        if ('Notification' in window) {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    showToast('تم تفعيل الإشعارات بنجاح', 'success');
                    checkAndSendNotifications();
                } else {
                    showToast('لم يتم السماح بالإشعارات', 'warning');
                }
            });
        } else {
            showToast('المتصفح لا يدعم الإشعارات', 'error');
        }
    });

    function checkAndSendNotifications() {
        if (Notification.permission !== 'granted') return;

        installments.forEach(inst => {
            const schedule = getInstallmentSchedule(inst);
            const customer = customers.find(c => c.id === inst.customerId);

            schedule.forEach(s => {
                if (s.isPaid) return;
                const diff = daysDiff(s.dueDate, today());

                if (diff >= 0 && diff <= 1) {
                    new Notification('تذكير بدفعة قسط - إي-سكان', {
                        body: `${customer ? customer.name : 'زبون'}: القسط ${s.number} بمبلغ ${formatCurrency(s.amount)} ${diff === 0 ? 'اليوم!' : 'غداً'}`,
                        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💰</text></svg>'
                    });
                }
            });
        });
    }

    // ===== Dashboard =====
    function refreshDashboard() {
        // Stats
        document.getElementById('stat-total-customers').textContent = customers.length;
        document.getElementById('stat-active-installments').textContent =
            installments.filter(i => getInstallmentStatus(i) !== 'completed').length;

        const collected = payments.reduce((sum, p) => sum + p.amount, 0);
        document.getElementById('stat-collected').textContent = formatCurrency(collected);

        const overdueCount = installments.filter(i => getInstallmentStatus(i) === 'overdue').length;
        document.getElementById('stat-overdue').textContent = overdueCount;

        // Upcoming payments
        const upcomingList = document.getElementById('upcoming-list');
        const upcoming = [];

        installments.forEach(inst => {
            const schedule = getInstallmentSchedule(inst);
            const customer = customers.find(c => c.id === inst.customerId);

            schedule.forEach(s => {
                if (s.isPaid) return;
                const diff = daysDiff(s.dueDate, today());
                if (diff >= 0 && diff <= 14) {
                    upcoming.push({
                        customerName: customer ? customer.name : '?',
                        amount: s.amount,
                        dueDate: s.dueDate,
                        diff
                    });
                }
            });
        });

        upcoming.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
        document.getElementById('upcoming-count').textContent = upcoming.length;

        if (upcoming.length === 0) {
            upcomingList.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    <p>لا توجد دفعات قادمة</p>
                </div>`;
        } else {
            upcomingList.innerHTML = upcoming.slice(0, 8).map(u => `
                <div class="dash-item">
                    <div class="dash-item-info">
                        <span class="dash-item-name">${u.customerName}</span>
                        <span class="dash-item-sub">${u.diff === 0 ? 'اليوم' : `بعد ${u.diff} يوم`} - ${formatDateShort(u.dueDate)}</span>
                    </div>
                    <span class="dash-item-amount">${formatCurrency(u.amount)}</span>
                </div>
            `).join('');
        }

        // Overdue
        const overdueList = document.getElementById('overdue-list');
        const overdueItems = [];

        installments.forEach(inst => {
            const schedule = getInstallmentSchedule(inst);
            const customer = customers.find(c => c.id === inst.customerId);

            schedule.forEach(s => {
                if (s.isPaid) return;
                const diff = daysDiff(today(), s.dueDate);
                if (diff > 0) {
                    overdueItems.push({
                        customerName: customer ? customer.name : '?',
                        amount: s.amount,
                        dueDate: s.dueDate,
                        daysLate: diff
                    });
                }
            });
        });

        overdueItems.sort((a, b) => b.daysLate - a.daysLate);
        document.getElementById('overdue-count').textContent = overdueItems.length;

        if (overdueItems.length === 0) {
            overdueList.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="8" x2="12" y2="12"/>
                        <line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    <p>لا توجد متأخرات 🎉</p>
                </div>`;
        } else {
            overdueList.innerHTML = overdueItems.slice(0, 8).map(o => `
                <div class="dash-item">
                    <div class="dash-item-info">
                        <span class="dash-item-name">${o.customerName}</span>
                        <span class="dash-item-sub">متأخر ${o.daysLate} يوم</span>
                    </div>
                    <span class="dash-item-amount overdue">${formatCurrency(o.amount)}</span>
                </div>
            `).join('');
        }
    }

    // ===== Customer Detail View =====
    function viewCustomer(customerId) {
        const customer = customers.find(c => c.id === customerId);
        if (!customer) return;

        const custInstallments = installments.filter(i => i.customerId === customerId);
        const body = document.getElementById('customer-detail-body');
        document.getElementById('detail-customer-name').textContent = customer.name;

        const totalAmount = custInstallments.reduce((sum, i) => sum + i.totalAmount, 0);
        const paidAmount = payments.filter(p => p.customerId === customerId).reduce((sum, p) => sum + p.amount, 0);
        const remaining = totalAmount - paidAmount;

        body.innerHTML = `
            <div class="detail-section">
                <h3>معلومات الزبون</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <span class="detail-label">الاسم</span>
                        <span class="detail-value">${customer.name}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">الهاتف</span>
                        <span class="detail-value" style="direction:ltr;text-align:right">${customer.phone}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">إجمالي المبالغ</span>
                        <span class="detail-value">${formatCurrency(totalAmount)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">المدفوع / المتبقي</span>
                        <span class="detail-value">
                            <span style="color:var(--success)">${formatCurrency(paidAmount)}</span> /
                            <span style="color:var(--danger)">${formatCurrency(remaining)}</span>
                        </span>
                    </div>
                </div>
                ${customer.notes ? `<p style="margin-top:12px;color:var(--text-secondary);font-size:0.88rem">📝 ${customer.notes}</p>` : ''}
                ${customer.photo ? `
                    <div class="id-photo-container">
                        <h3 style="margin-top:16px;margin-bottom:8px">صورة الهوية</h3>
                        <img src="${customer.photo}" alt="صورة الهوية">
                    </div>
                ` : ''}
            </div>
            <div class="detail-section">
                <h3>أقساط الزبون (${custInstallments.length})</h3>
                ${custInstallments.length === 0 ? '<p style="color:var(--text-muted)">لا توجد أقساط لهذا الزبون</p>' :
                    custInstallments.map(inst => {
                        const status = getInstallmentStatus(inst);
                        const paidCount = getInstallmentPaidCount(inst);
                        const statusLabels = { active: 'نشط', completed: 'مكتمل', overdue: 'متأخر' };
                        return `
                            <div class="schedule-item ${status === 'overdue' ? 'overdue' : status === 'completed' ? 'paid' : ''}" 
                                 style="cursor:pointer;margin-bottom:8px" onclick="window.escan.viewInstallment('${inst.id}');window.escan.closeCustomerDetail()">
                                <div class="schedule-right">
                                    <span class="schedule-num">${formatCurrency(inst.totalAmount)}</span>
                                    <span class="schedule-date">${paidCount}/${inst.installmentCount} دفعة</span>
                                </div>
                                <span class="status-badge ${status}"><span class="status-dot"></span>${statusLabels[status]}</span>
                            </div>`;
                    }).join('')
                }
            </div>
        `;

        openModal(modalCustomerDetail);
    }

    function editCustomer(customerId) {
        const customer = customers.find(c => c.id === customerId);
        if (!customer) return;

        document.getElementById('customer-id').value = customer.id;
        document.getElementById('customer-name').value = customer.name;
        document.getElementById('customer-phone').value = customer.phone;
        document.getElementById('customer-notes').value = customer.notes || '';
        document.getElementById('modal-customer-title').textContent = 'تعديل بيانات الزبون';
        document.getElementById('btn-save-customer').textContent = 'تحديث';

        if (customer.photo) {
            photoPreview.src = customer.photo;
            photoPreview.style.display = 'block';
        } else {
            photoPreview.style.display = 'none';
        }

        openModal(modalCustomer);
    }

    async function deleteCustomer(customerId) {
        const confirmed = await showConfirm('حذف الزبون', 'هل أنت متأكد من حذف هذا الزبون وجميع أقساطه ودفعاته؟');
        if (!confirmed) return;

        // Delete related installments and payments
        const custInstallments = installments.filter(i => i.customerId === customerId);
        custInstallments.forEach(inst => {
            payments = payments.filter(p => p.installmentId !== inst.id);
        });
        installments = installments.filter(i => i.customerId !== customerId);
        customers = customers.filter(c => c.id !== customerId);

        saveData(STORAGE_KEYS.CUSTOMERS, customers);
        saveData(STORAGE_KEYS.INSTALLMENTS, installments);
        saveData(STORAGE_KEYS.PAYMENTS, payments);

        renderCustomers();
        refreshDashboard();
        showToast('تم حذف الزبون بنجاح');
    }

    async function deleteInstallment(instId) {
        const confirmed = await showConfirm('حذف القسط', 'هل أنت متأكد من حذف هذا القسط وجميع دفعاته؟');
        if (!confirmed) return;

        payments = payments.filter(p => p.installmentId !== instId);
        installments = installments.filter(i => i.id !== instId);

        saveData(STORAGE_KEYS.INSTALLMENTS, installments);
        saveData(STORAGE_KEYS.PAYMENTS, payments);

        closeModal(modalInstallmentDetail);
        renderInstallments();
        refreshDashboard();
        showToast('تم حذف القسط بنجاح');
    }

    // ===== Refresh Page Data =====
    function refreshPageData(pageName) {
        switch (pageName) {
            case 'dashboard':
                refreshDashboard();
                break;
            case 'customers':
                renderCustomers();
                break;
            case 'installments':
                renderInstallments();
                break;
            case 'payments':
                renderPayments();
                break;
            case 'reports':
                renderReports();
                break;
            case 'reminders':
                renderReminders();
                break;
        }
    }

    // ===== Global API (for inline onclick handlers) =====
    window.escan = {
        viewCustomer,
        editCustomer,
        deleteCustomer,
        viewInstallment,
        payInstallment,
        deleteInstallment,
        closeCustomerDetail: () => closeModal(modalCustomerDetail)
    };

    // ===== Initialize =====
    refreshDashboard();
    renderReminders(); // For badge count

    // Auto-check notifications
    if ('Notification' in window && Notification.permission === 'granted') {
        checkAndSendNotifications();
    }

    // Periodic check (every 30 minutes)
    setInterval(() => {
        if ('Notification' in window && Notification.permission === 'granted') {
            checkAndSendNotifications();
        }
        renderReminders();
    }, 30 * 60 * 1000);

})();
