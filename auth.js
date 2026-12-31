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
    
    console.log('🔐 Attempting backend login for:', username);
    
    // Check if AuthAPI is available
    if (typeof window.AuthAPI === 'undefined') {
        console.error('❌ AuthAPI not available! Make sure api.js is loaded.');
        showNotification('System error: API not loaded', 'error');
        return;
    }
    
    // Call backend API
    window.AuthAPI.login(username, password)
        .then(response => {
            console.log('✅ Login successful!', response);
            console.log('🔑 Access token received:', response.access_token?.substring(0, 30) + '...');
            
            // CRITICAL: Store JWT token separately for easy access
            localStorage.setItem('token', response.access_token);
            console.log('💾 Token saved to localStorage');
            
            // Verify token was saved
            const savedToken = localStorage.getItem('token');
            console.log('🔍 Verification - Token in localStorage:', savedToken ? 'YES ✅' : 'NO ❌');
            
            // Store user session with token
            const userSession = {
                id: response.user.id,
                username: response.user.username,
                role: response.user.role,
                name: response.user.name,
                email: response.user.email,
                locationId: response.user.location_id,
                locationName: response.user.location_name,
                token: response.access_token,  // Also keep it here for compatibility
                loginTime: new Date().toISOString()
            };
            
            localStorage.setItem('currentUser', JSON.stringify(userSession));
            console.log('💾 User session saved to localStorage');
            
            // Verify everything was saved
            console.log('🔍 Final verification:');
            console.log('   - token exists:', !!localStorage.getItem('token'));
            console.log('   - currentUser exists:', !!localStorage.getItem('currentUser'));
            
            // Log activity to database (non-blocking - don't wait for it)
            addActivityLog('login', `${response.user.name} logged in`)
                .catch(err => console.warn('⚠️  Activity log failed (non-critical):', err));
            
            // Show success message
            showNotification('Login successful! Redirecting...', 'success');
            
            // Redirect based on role
            setTimeout(() => {
                console.log('🚀 Redirecting to dashboard...');
                redirectToDashboard(response.user.role);
            }, 500);  // Reduced from 1000ms to 500ms but keeping delay to ensure token is saved
        })
        .catch(error => {
            console.error('❌ Login failed:', error);
            showNotification('Invalid username or password', 'error');
        });
}

async function quickLogin(username, password) {
    document.getElementById('username').value = username;
    document.getElementById('password').value = password;
    
    // Trigger the form submit which will call handleLogin
    const form = document.getElementById('loginForm');
    if (form) {
        form.dispatchEvent(new Event('submit'));
    }
}

function redirectToDashboard(role) {
    if (role === 'admin') {
        window.location.href = 'admin.html';
    } else if (role === 'worker') {
        window.location.href = 'worker.html';
    } else {
        console.error('Unknown role:', role);
        showNotification('Invalid user role', 'error');
        logout();
    }
}

function logout() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    
    if (currentUser) {
        addActivityLog('logout', `${currentUser.name} logged out`);
    }
    
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');  // Also remove the separate token
    window.location.href = 'login.html';
}

function requireAuth(allowedRoles = []) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    
    console.log('🔐 requireAuth called');
    console.log('   Current user:', currentUser);
    console.log('   Allowed roles:', allowedRoles);
    
    if (!currentUser) {
        console.error('❌ No user found in localStorage');
        window.location.href = 'login.html';
        return null;
    }
    
    console.log('   User role:', currentUser.role);
    
    if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
        console.error('❌ Access denied. User role:', currentUser.role, 'Allowed:', allowedRoles);
        showNotification('Access denied. Insufficient permissions.', 'error');
        setTimeout(() => logout(), 2000);
        return null;
    }
    
    console.log('✅ Auth check passed');
    return currentUser;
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
