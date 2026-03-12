// State Management
const state = {
    user: null, // { id, username, role }
    transactions: [],
    adminUsers: [],
    adminTransactions: []
};

// DOM Elements
const views = {
    login: document.getElementById('loginView'),
    userDashboard: document.getElementById('userDashboardView'),
    adminDashboard: document.getElementById('adminDashboardView')
};

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already logged in (using sessionStorage for simple persistence)
    const storedUser = sessionStorage.getItem('vaultUser');
    if (storedUser) {
        state.user = JSON.parse(storedUser);
        switchView();
    }
});

// Navigation / View Switching
function switchView() {
    Object.values(views).forEach(v => {
        v.classList.remove('active');
        v.classList.add('hidden');
    });

    if (!state.user) {
        views.login.classList.remove('hidden');
        views.login.classList.add('active');
    } else if (state.user.role === 'Admin') {
        views.adminDashboard.classList.remove('hidden');
        views.adminDashboard.classList.add('active');
        loadAdminData();
    } else {
        views.userDashboard.classList.remove('hidden');
        views.userDashboard.classList.add('active');
        document.getElementById('userNameDisplay').textContent = state.user.username;
        loadUserData();
    }
}

// --- API Helpers ---
async function apiCall(endpoint, method = 'GET', body = null) {
    const headers = {
        'Content-Type': 'application/json'
    };

    const config = {
        method,
        headers,
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(`/api${endpoint}`, config);
        const data = await response.json().catch(() => ({}));
        
        if (!response.ok) {
            throw new Error(data.message || data || 'API Error');
        }
        return data;
    } catch (error) {
        showToast(error.message, 'error');
        throw error;
    }
}

// --- Authentication ---
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        const user = await apiCall('/auth/login', 'POST', { username, password });
        state.user = user;
        sessionStorage.setItem('vaultUser', JSON.stringify(user));
        showToast(`Welcome back, ${user.username}!`, 'success');
        document.getElementById('loginForm').reset();
        switchView();
    } catch (e) {
        // Handled in apiCall
    }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;

    try {
        await apiCall('/auth/register', 'POST', { username, password });
        showToast('Registration successful! Please log in.', 'success');
        document.getElementById('registerForm').reset();
        // optionally auto-login, but requiring manual login is fine
    } catch (e) {
        // Handled in apiCall
    }
});

function logout() {
    state.user = null;
    sessionStorage.removeItem('vaultUser');
    switchView();
    showToast('Logged out successfully.', 'success');
}

document.getElementById('userLogoutBtn').addEventListener('click', logout);
document.getElementById('adminLogoutBtn').addEventListener('click', logout);

// --- User Operations ---
async function loadUserData() {
    if (!state.user) return;
    
    try {
        // Load Balance
        const balanceData = await apiCall(`/user/${state.user.id}/balance`);
        document.getElementById('userBalance').textContent = formatCurrency(balanceData.balance);

        // Load Transactions
        state.transactions = await apiCall(`/user/${state.user.id}/transactions`);
        renderUserTransactions();
    } catch (e) {
        console.error(e);
    }
}

function renderUserTransactions() {
    const tbody = document.querySelector('#userTransactionsTable tbody');
    tbody.innerHTML = '';
    
    if (state.transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-muted)">No transactions yet.</td></tr>';
        return;
    }

    state.transactions.forEach(tx => {
        const isPositive = tx.type === 'Deposit' || tx.type === 'Transfer In';
        const color = isPositive ? 'var(--secondary-color)' : 'var(--text-main)';
        const prefix = isPositive ? '+' : '-';
        
        tbody.innerHTML += `
            <tr>
                <td>${formatDate(tx.timestamp)}</td>
                <td><strong>${tx.type}</strong></td>
                <td>${tx.description}</td>
                <td style="color: ${color}; font-weight: 600;">
                    ${prefix}${formatCurrency(tx.amount)}
                </td>
            </tr>
        `;
    });
}

// Deposit
document.getElementById('depositBtn').addEventListener('click', async () => {
    const amount = parseFloat(document.getElementById('depositAmount').value);
    if (!amount || amount <= 0) return showToast('Enter a valid amount', 'error');

    try {
        const res = await apiCall(`/user/${state.user.id}/deposit`, 'POST', { amount });
        showToast('Deposit processing...', 'success');
        document.getElementById('depositAmount').value = '';
        setTimeout(loadUserData, 500); // Reload data after slight delay for realism
    } catch(e) {}
});

// Withdraw
document.getElementById('withdrawBtn').addEventListener('click', async () => {
    const amount = parseFloat(document.getElementById('withdrawAmount').value);
    if (!amount || amount <= 0) return showToast('Enter a valid amount', 'error');

    try {
        const res = await apiCall(`/user/${state.user.id}/withdraw`, 'POST', { amount });
        showToast('Withdrawal successful', 'success');
        document.getElementById('withdrawAmount').value = '';
        setTimeout(loadUserData, 500);
    } catch(e) {}
});

// Transfer
document.getElementById('transferBtn').addEventListener('click', async () => {
    const toUserId = parseInt(document.getElementById('transferToUserId').value);
    const amount = parseFloat(document.getElementById('transferAmount').value);
    
    if (!toUserId || !amount || amount <= 0) return showToast('Enter valid ID and amount', 'error');

    try {
        const res = await apiCall(`/user/${state.user.id}/transfer`, 'POST', { toUserId, amount });
        showToast('Transfer complete', 'success');
        document.getElementById('transferToUserId').value = '';
        document.getElementById('transferAmount').value = '';
        setTimeout(loadUserData, 500);
    } catch(e) {}
});

// --- Admin Operations ---
async function loadAdminData() {
    try {
        state.adminUsers = await apiCall('/admin/users');
        state.adminTransactions = await apiCall('/admin/transactions');
        
        renderAdminUsers();
        renderAdminTransactions();
    } catch (e) {
        console.error(e);
    }
}

function renderAdminUsers() {
    const tbody = document.querySelector('#adminUsersTable tbody');
    tbody.innerHTML = '';
    
    state.adminUsers.forEach(u => {
        tbody.innerHTML += `
            <tr>
                <td>${u.id}</td>
                <td><strong>${u.username}</strong></td>
                <td><span class="${u.role === 'Admin' ? 'badge' : ''}">${u.role}</span></td>
                <td>${formatCurrency(u.balance)}</td>
            </tr>
        `;
    });
}

function renderAdminTransactions() {
    const tbody = document.querySelector('#adminTransactionsTable tbody');
    tbody.innerHTML = '';
    
    state.adminTransactions.forEach(tx => {
        tbody.innerHTML += `
            <tr>
                <td>#${tx.id}</td>
                <td>User ${tx.userId}</td>
                <td>${formatDate(tx.timestamp)}</td>
                <td>${tx.type}</td>
                <td>${tx.description}</td>
                <td>${formatCurrency(tx.amount)}</td>
            </tr>
        `;
    });
}

// --- Utilities ---
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.className = 'toast hidden';
    }, 3000);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
