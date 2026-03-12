// ═════════════════════════════════ STATE ══
const state = {
    user: null, // { id, username, role, accountNumber, isFrozen }
    tabs: ['overview', 'transactions', 'settings'],
    activeTab: 'overview',
    adminSections: ['overview', 'users', 'transactions'],
    activeAdminSection: 'overview'
};

// ═════════════════════════════════ INIT ══
document.addEventListener('DOMContentLoaded', () => {
    const storedUser = sessionStorage.getItem('vaultUser');
    if (storedUser) {
        state.user = JSON.parse(storedUser);
        initApp();
    }
});

function initApp() {
    switchView();
    if (state.user) {
        if (state.user.role === 'Admin') initAdmin();
        else initUser();
    }
}

// ═════════════════════════════════ VIEW SWITCHER ══
function switchView() {
    const loginView = document.getElementById('loginView');
    const userView  = document.getElementById('userDashboardView');
    const adminView = document.getElementById('adminDashboardView');

    [loginView, userView, adminView].forEach(v => v.classList.add('hidden'));

    if (!state.user) {
        loginView.classList.remove('hidden');
    } else if (state.user.role === 'Admin') {
        adminView.classList.remove('hidden');
    } else {
        userView.classList.remove('hidden');
    }
}

// ═════════════════════════════════ AUTH ══
document.getElementById('showRegisterBtn').addEventListener('click', () => {
    document.getElementById('loginPanel').classList.remove('shown');
    document.getElementById('registerPanel').classList.add('shown');
});

document.getElementById('showLoginBtn').addEventListener('click', () => {
    document.getElementById('registerPanel').classList.remove('shown');
    document.getElementById('loginPanel').classList.add('shown');
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    try {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const user = await apiCall('/auth/login', 'POST', { username, password });
        state.user = user;
        sessionStorage.setItem('vaultUser', JSON.stringify(user));
        showToast(`Welcome back, ${user.username}`, 'success');
        initApp();
    } catch (err) {} finally { btn.disabled = false; }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('registerBtn');
    btn.disabled = true;
    try {
        const username = document.getElementById('regUsername').value;
        const password = document.getElementById('regPassword').value;
        await apiCall('/auth/register', 'POST', { username, password });
        showToast('Account created. Logging you in...', 'success');
        const user = await apiCall('/auth/login', 'POST', { username, password });
        state.user = user;
        sessionStorage.setItem('vaultUser', JSON.stringify(user));
        initApp();
    } catch (err) {} finally { btn.disabled = false; }
});

function logout() {
    state.user = null;
    sessionStorage.removeItem('vaultUser');
    switchView();
    showToast('Signed out successfully');
}
document.getElementById('userLogoutBtn').addEventListener('click', logout);
document.getElementById('adminLogoutBtn').addEventListener('click', logout);

// ═════════════════════════════════ USER DASHBOARD ══
function initUser() {
    document.getElementById('userNameDisplay').textContent = state.user.username;
    document.getElementById('userAvatar').textContent = state.user.username.charAt(0).toUpperCase();
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.activeTab = btn.dataset.tab;
            refreshTabs();
        });
    });

    document.getElementById('viewAllTxBtn').addEventListener('click', () => {
        const txTab = document.querySelector('.tab-btn[data-tab="transactions"]');
        txTab.click();
    });

    refreshUserData();
}

async function refreshUserData() {
    try {
        const data = await apiCall(`/user/${state.user.id}/balance`);
        state.user.balance = data.balance;
        state.user.isFrozen = data.isFrozen;
        state.user.accountNumber = data.accountNumber;
        
        updateUserUI();
        
        const txns = await apiCall(`/user/${state.user.id}/transactions`);
        renderUserTransactions(txns);
    } catch (e) {}
}

function updateUserUI() {
    document.getElementById('userBalance').textContent = formatCurrency(state.user.balance);
    document.getElementById('userAccountNumber').textContent = `Account: ${state.user.accountNumber}`;
    
    const banner = document.getElementById('frozenBanner');
    if (state.user.isFrozen) banner.classList.remove('hidden');
    else banner.classList.add('hidden');

    // Disable actions if frozen
    ['depositBtn', 'withdrawBtn', 'transferBtn'].forEach(id => {
        document.getElementById(id).disabled = state.user.isFrozen;
    });

    // Settings tab
    document.getElementById('settingsUsername').textContent = state.user.username;
    document.getElementById('settingsAcctNum').textContent = state.user.accountNumber;
    document.getElementById('settingsStatus').textContent = state.user.isFrozen ? 'Frozen' : 'Active';
    document.getElementById('settingsStatus').className = state.user.isFrozen ? 'text-danger' : 'text-success';
}

function refreshTabs() {
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('shown'));
    document.getElementById(`tab-${state.activeTab}`).classList.add('shown');
    if (state.activeTab === 'settings') {
        const sSince = document.getElementById('settingsMemberSince');
        if (state.user.createdAt) sSince.textContent = new Date(state.user.createdAt).toLocaleDateString();
    }
}

function renderUserTransactions(txns) {
    const tbody = document.querySelector('#userTransactionsTable tbody');
    const mini  = document.getElementById('recentTxList');
    tbody.innerHTML = '';
    mini.innerHTML = '';

    document.getElementById('txCount').textContent = txns.length;
    document.getElementById('txTotalCount').textContent = `${txns.length} Total`;

    if (txns.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No transactions yet</td></tr>';
        mini.innerHTML  = '<p class="text-muted text-center py-4">No recent activity</p>';
        return;
    }

    txns.forEach((tx, idx) => {
        const isPos = tx.type === 'Deposit' || tx.type === 'Transfer In' || tx.type === 'Admin Credit';
        const color = isPos ? 'pos' : 'neg';
        const sign  = isPos ? '+' : '-';

        // Table row
        tbody.innerHTML += `
            <tr>
                <td class="text-muted font-mono">${tx.reference}</td>
                <td>${formatDate(tx.timestamp)}</td>
                <td><span class="badge ${isPos ? 'badge-active' : 'badge-frozen'}">${tx.type}</span></td>
                <td class="text-muted">${tx.description}</td>
                <td class="text-right tx-amt ${color}">${sign}${formatCurrency(tx.amount)}</td>
            </tr>
        `;

        // Mini list (show top 5)
        if (idx < 5) {
            mini.innerHTML += `
                <div class="tx-item">
                    <div class="tx-status-icon" style="background: ${isPos ? '#d1fae5' : '#fee2e2'}">
                        <svg viewBox="0 0 20 20" fill="${isPos ? '#059669' : '#b91c1c'}" width="16"><path d="${isPos ? 'M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z' : 'M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z'}"/></svg>
                    </div>
                    <div class="tx-info">
                        <p class="tx-title">${tx.description}</p>
                        <p class="tx-meta">${formatDate(tx.timestamp)} · Ref: ${tx.reference}</p>
                    </div>
                    <div class="tx-amt ${color}">${sign}${formatCurrency(tx.amount)}</div>
                </div>
            `;
        }
    });
}

// User Actions
document.getElementById('depositBtn').addEventListener('click', async () => {
    const amount = parseFloat(document.getElementById('depositAmount').value);
    if (!amount || amount <= 0) return showToast('Enter valid amount', 'error');
    try {
        await apiCall(`/user/${state.user.id}/deposit`, 'POST', { amount });
        showToast('Deposit processed');
        document.getElementById('depositAmount').value = '';
        refreshUserData();
    } catch(e){}
});

document.getElementById('withdrawBtn').addEventListener('click', async () => {
    const amount = parseFloat(document.getElementById('withdrawAmount').value);
    if (!amount || amount <= 0) return showToast('Enter valid amount', 'error');
    try {
        await apiCall(`/user/${state.user.id}/withdraw`, 'POST', { amount });
        showToast('Withdrawal successful');
        document.getElementById('withdrawAmount').value = '';
        refreshUserData();
    } catch(e){}
});

document.getElementById('transferBtn').addEventListener('click', async () => {
    const toId = parseInt(document.getElementById('transferToUserId').value);
    const amount = parseFloat(document.getElementById('transferAmount').value);
    if (!toId || !amount) return showToast('Enter recipient ID and amount', 'error');
    try {
        await apiCall(`/user/${state.user.id}/transfer`, 'POST', { toUserId: toId, amount });
        showToast('Transfer completed');
        document.getElementById('transferToUserId').value = '';
        document.getElementById('transferAmount').value   = '';
        refreshUserData();
    } catch(e){}
});

document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = document.getElementById('currentPassword').value;
    const nxt = document.getElementById('newPassword').value;
    try {
        await apiCall(`/user/${state.user.id}/changepassword`, 'POST', { currentPassword: cur, newPassword: nxt });
        showToast('Password updated');
        e.target.reset();
    } catch(e){}
});

// ═════════════════════════════════ ADMIN DASHBOARD ══
function initAdmin() {
    document.querySelectorAll('.sidebar-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.activeAdminSection = btn.dataset.section;
            refreshAdminSections();
        });
    });

    document.getElementById('adminViewAllTxBtn').addEventListener('click', () => {
        document.querySelector('.sidebar-btn[data-section="transactions"]').click();
    });

    refreshAdminData();
}

async function refreshAdminData() {
    try {
        const stats = await apiCall('/admin/stats');
        document.getElementById('statUsers').textContent = stats.totalUsers;
        document.getElementById('statFrozen').textContent = stats.frozenUsers;
        document.getElementById('statBalance').textContent = formatCurrency(stats.totalBalance);
        document.getElementById('statTxns').textContent = stats.totalTransactions;

        const users = await apiCall('/admin/users');
        renderAdminUsers(users);

        const txns = await apiCall('/admin/transactions');
        renderAdminTransactions(txns);
        renderAdminRecentTable(txns.slice(0, 10));
    } catch (e) {}
}

function refreshAdminSections() {
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('shown'));
    document.getElementById(`admin-${state.activeAdminSection}`).classList.add('shown');
}

function renderAdminUsers(users) {
    const tbody = document.querySelector('#adminUsersTable tbody');
    tbody.innerHTML = '';
    users.forEach(u => {
        tbody.innerHTML += `
            <tr class="clickable" onclick="showUserHistory(${u.id}, '${u.username}')">
                <td class="font-mono text-muted">${u.accountNumber}</td>
                <td><strong>${u.username}</strong></td>
                <td><span class="badge ${u.isFrozen ? 'badge-frozen' : 'badge-active'}">${u.isFrozen ? 'Frozen' : 'Active'}</span></td>
                <td class="text-right font-bold">${formatCurrency(u.balance)}</td>
                <td onclick="event.stopPropagation()">
                    <div class="flex gap-2">
                        <button class="btn btn-ghost sm" onclick="confirmFreeze(${u.id}, ${u.isFrozen})">${u.isFrozen ? 'Unfreeze' : 'Freeze'}</button>
                        <button class="btn btn-ghost sm" onclick="promptAdjust(${u.id}, '${u.username}')">Adjust</button>
                        <button class="btn btn-ghost sm danger-hover" onclick="confirmDelete(${u.id}, '${u.username}')">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });
}

function renderAdminTransactions(txns) {
    const tbody = document.querySelector('#adminTransactionsTable tbody');
    tbody.innerHTML = '';
    txns.forEach(tx => {
        const isPos = tx.type.includes('In') || tx.type === 'Deposit' || tx.type === 'Admin Credit';
        tbody.innerHTML += `
            <tr>
                <td class="text-muted font-mono">${tx.reference}</td>
                <td>User #${tx.userId}</td>
                <td>${formatDate(tx.timestamp)}</td>
                <td><span class="badge ${isPos ? 'badge-active' : 'badge-frozen'}">${tx.type}</span></td>
                <td class="text-muted">${tx.description}</td>
                <td class="text-right font-bold ${isPos ? 'pos' : 'neg'}">${isPos ? '+' : '-'}${formatCurrency(tx.amount)}</td>
            </tr>
        `;
    });
}

function renderAdminRecentTable(txns) {
    const tbody = document.querySelector('#adminRecentTxTable tbody');
    tbody.innerHTML = '';
    txns.forEach(tx => {
        const isPos = tx.type.includes('In') || tx.type === 'Deposit' || tx.type === 'Admin Credit';
        tbody.innerHTML += `
            <tr>
                <td class="text-muted font-mono">${tx.reference}</td>
                <td>User #${tx.userId}</td>
                <td>${formatDate(tx.timestamp)}</td>
                <td><span class="badge ${isPos ? 'badge-active' : 'badge-frozen'}">${tx.type}</span></td>
                <td class="text-right font-bold">${formatCurrency(tx.amount)}</td>
            </tr>
        `;
    });
}

// Admin Actions
window.confirmFreeze = (id, curStatus) => {
    const action = curStatus ? 'Unfreeze' : 'Freeze';
    showModal({
        title: `${action} Account`,
        body: `Are you sure you want to ${action.toLowerCase()} this account? The user will ${curStatus ? 'regain' : 'lose'} access to banking features.`,
        confirmText: action,
        confirmClass: curStatus ? 'btn-success' : 'btn-danger',
        onConfirm: async () => {
            await apiCall(`/admin/users/${id}/freeze`, 'POST');
            showToast(`Account ${action.toLowerCase()}d`);
            refreshAdminData();
        }
    });
};

window.confirmDelete = (id, name) => {
    showModal({
        title: 'Delete User',
        body: `Are you sure you want to delete <strong>${name}</strong>? This will permanentely remove the account and all transaction history. This cannot be undone.`,
        confirmText: 'Delete Forever',
        confirmClass: 'btn-danger',
        onConfirm: async () => {
            await apiCall(`/admin/users/${id}`, 'DELETE');
            showToast('User deleted');
            refreshAdminData();
        }
    });
};

window.promptAdjust = (id, name) => {
    showModal({
        title: `Adjust Balance: ${name}`,
        body: `
            <div class="field">
                <label>Adjustment Type</label>
                <select id="adjType" class="field input" style="width:100%">
                    <option value="Credit">Credit (Add Funds)</option>
                    <option value="Debit">Debit (Remove Funds)</option>
                </select>
            </div>
            <div class="field">
                <label>Amount ($)</label>
                <input type="number" id="adjAmount" step="0.01" class="field input" placeholder="0.00">
            </div>
            <div class="field">
                <label>Reason / Note</label>
                <input type="text" id="adjReason" class="field input" placeholder="e.g. Correction">
            </div>
        `,
        confirmText: 'Apply Adjustment',
        onConfirm: async () => {
            const amount = parseFloat(document.getElementById('adjAmount').value);
            const type   = document.getElementById('adjType').value;
            const reason = document.getElementById('adjReason').value;
            if (!amount) return showToast('Invalid amount', 'error');
            await apiCall(`/admin/users/${id}/adjust`, 'POST', { amount, adjType: type, reason });
            showToast('Balance adjusted');
            refreshAdminData();
        }
    });
};

window.showUserHistory = async (id, name) => {
    const drawerBackdrop = document.getElementById('drawerBackdrop');
    const title = document.getElementById('drawerTitle');
    const content = document.getElementById('drawerContent');
    
    title.textContent = name;
    content.innerHTML = '<p class="text-center py-8 text-muted">Loading history...</p>';
    drawerBackdrop.classList.remove('hidden');

    try {
        const txns = await apiCall(`/admin/users/${id}/transactions`);
        if (txns.length === 0) {
            content.innerHTML = '<p class="text-center py-8 text-muted">No transactions found for this user.</p>';
            return;
        }
        content.innerHTML = '<div class="tx-list"></div>';
        const list = content.querySelector('.tx-list');
        txns.forEach(tx => {
            const isPos = tx.type.includes('In') || tx.type === 'Deposit' || tx.type === 'Admin Credit';
            list.innerHTML += `
                <div class="tx-item">
                    <div class="tx-info">
                        <p class="tx-title">${tx.description}</p>
                        <p class="tx-meta">${formatDate(tx.timestamp)} · Ref: ${tx.reference}</p>
                        <p class="badge ${isPos ? 'badge-active' : 'badge-frozen'}" style="margin-top:0.5rem">${tx.type}</p>
                    </div>
                    <div class="tx-amt ${isPos ? 'pos' : 'neg'}">${isPos ? '+' : '-'}${formatCurrency(tx.amount)}</div>
                </div>
            `;
        });
    } catch(e) { content.innerHTML = '<p class="text-danger text-center">Failed to load history</p>'; }
};

// ═════════════════════════════════ MODAL / UTILS ══
function showModal({ title, body, confirmText = 'Confirm', confirmClass = 'btn-primary', onConfirm }) {
    const backdrop = document.getElementById('modalBackdrop');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = body;
    const confirmBtn = document.getElementById('modalConfirmBtn');
    confirmBtn.textContent = confirmText;
    confirmBtn.className = `btn ${confirmClass}`;
    
    backdrop.classList.remove('hidden');

    const cleanUp = () => {
        backdrop.classList.add('hidden');
        confirmBtn.onclick = null;
    };

    confirmBtn.onclick = async () => {
        await onConfirm();
        cleanUp();
    };

    document.getElementById('modalCloseBtn').onclick = cleanUp;
    document.getElementById('modalCancelBtn').onclick = cleanUp;
}

document.getElementById('drawerCloseBtn').addEventListener('click', () => {
    document.getElementById('drawerBackdrop').classList.add('hidden');
});

async function apiCall(endpoint, method = 'GET', body = null) {
    const config = { method, headers: { 'Content-Type': 'application/json' } };
    if (body) config.body = JSON.stringify(body);
    try {
        const response = await fetch(`/api${endpoint}`, config);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || data || 'API Error');
        return data;
    } catch (error) {
        showToast(error.message, 'error');
        throw error;
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    setTimeout(() => { toast.className = 'toast hidden'; }, 4000);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}
