// Authentication System

// Demo users
const users = [
    {
        id: 1,
        username: 'admin',
        password: 'admin123',
        role: 'admin',
        name: 'Admin User',
        email: 'admin@inventorypro.com',
        warehouse: 'All Warehouses'
    },
    {
        id: 2,
        username: 'worker',
        password: 'worker123',
        role: 'worker',
        name: 'John Doe',
        email: 'john@inventorypro.com',
        warehouse: 'Lagos Main Warehouse'
    },
    {
        id: 3,
        username: 'worker2',
        password: 'worker123',
        role: 'worker',
        name: 'Jane Smith',
        email: 'jane@inventorypro.com',
        warehouse: 'Abuja Branch'
    }
];

// Check if already logged in
if (window.location.pathname.includes('login.html')) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (currentUser) {
        redirectToDashboard(currentUser.role);
    }
}

// Login form handler
document.getElementById('loginForm')?.addEventListener('submit', handleLogin);

function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        // Store user session
        const userSession = {
            id: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            email: user.email,
            warehouse: user.warehouse,
            loginTime: new Date().toISOString()
        };
        
        localStorage.setItem('currentUser', JSON.stringify(userSession));
        
        // Log activity
        logActivity({
            userId: user.id,
            userName: user.name,
            action: 'login',
            description: 'User logged in successfully',
            timestamp: new Date().toISOString()
        });
        
        // Show success message
        showNotification('Login successful! Redirecting...', 'success');
        
        // Redirect based on role
        setTimeout(() => {
            redirectToDashboard(user.role);
        }, 1000);
    } else {
        showNotification('Invalid username or password', 'error');
    }
}

function quickLogin(username, password) {
    document.getElementById('username').value = username;
    document.getElementById('password').value = password;
    document.getElementById('loginForm').dispatchEvent(new Event('submit'));
}

function redirectToDashboard(role) {
    if (role === 'admin') {
        window.location.href = 'admin.html';
    } else {
        window.location.href = 'worker.html';
    }
}

function logout() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    
    if (currentUser) {
        logActivity({
            userId: currentUser.id,
            userName: currentUser.name,
            action: 'logout',
            description: 'User logged out',
            timestamp: new Date().toISOString()
        });
    }
    
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

function requireAuth(allowedRoles = []) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    
    if (!currentUser) {
        window.location.href = 'login.html';
        return null;
    }
    
    if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
        showNotification('Access denied. Insufficient permissions.', 'error');
        setTimeout(() => logout(), 2000);
        return null;
    }
    
    return currentUser;
}

function logActivity(activity) {
    const logs = JSON.parse(localStorage.getItem('activityLogs') || '[]');
    logs.unshift(activity);
    
    // Keep only last 500 logs
    if (logs.length > 500) {
        logs.splice(500);
    }
    
    localStorage.setItem('activityLogs', JSON.stringify(logs));
}

function showNotification(message, type = 'info') {
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        background: ${colors[type]};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        animation: slideInUp 0.3s ease-out;
        font-weight: 500;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOutDown 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
