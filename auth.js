// Authentication System

// Get users from data.js
function getStoredUsers() {
    return JSON.parse(localStorage.getItem('users') || '[]');
}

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
    
    // Get users from localStorage (populated by data.js)
    let users = getStoredUsers();
    
    // If no users in localStorage, try to get from DEMO_USERS (from data.js)
    if (users.length === 0 && typeof DEMO_USERS !== 'undefined') {
        localStorage.setItem('users', JSON.stringify(DEMO_USERS));
        users = DEMO_USERS;
    }
    
    console.log('Available users:', users.length); // Debug
    
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        // Store user session
        const userSession = {
            id: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            email: user.email,
            locationId: user.locationId,
            locationName: user.locationName,
            loginTime: new Date().toISOString()
        };
        
        localStorage.setItem('currentUser', JSON.stringify(userSession));
        
        // Log activity
        logActivity({
            userId: user.id,
            userName: user.name,
            locationId: user.locationId,
            locationName: user.locationName,
            action: 'login',
            description: `${user.name} logged in`,
            timestamp: new Date().toISOString()
        });
        
        // Show success message
        showNotification('Login successful! Redirecting...', 'success');
        
        // Redirect based on role
        setTimeout(() => {
            redirectToDashboard(user.role);
        }, 1000);
    } else {
        console.log('Login failed for:', username); // Debug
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
            locationId: currentUser.locationId,
            locationName: currentUser.locationName,
            action: 'logout',
            description: `${currentUser.name} logged out`,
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
    const logs = getActivityLogs();
    logs.unshift(activity);
    
    // Keep only last 1000 logs
    if (logs.length > 1000) {
        logs.splice(1000);
    }
    
    saveActivityLogs(logs);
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
