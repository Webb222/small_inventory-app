/**
 * Theme Toggle Functionality
 * Handles dark/light mode switching across all admin pages
 */

// Initialize theme from localStorage
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        updateThemeIcon(true);
    }
}

// Toggle theme
function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    updateThemeIcon(isDark);
}

// Update theme toggle icon
function updateThemeIcon(isDark) {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        const icon = themeToggle.querySelector('i');
        if (icon) {
            icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
        }
        themeToggle.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
}

// Initialize theme on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    
    // Add event listener to theme toggle button
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
});

// Update pending accounts badge on all pages
async function updatePendingAccountsBadge() {
    try {
        // Only run if on an admin page
        if (!window.location.pathname.includes('admin')) return;
        
        const response = await window.apiRequest('/users/', { method: 'GET' });
        const pendingCount = response.filter(u => !u.is_active && u.role === 'worker').length;
        
        // Update badge on all sidebar nav items
        const badges = document.querySelectorAll('#pendingAccountsBadge');
        badges.forEach(badge => {
            if (pendingCount > 0) {
                badge.textContent = pendingCount;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        });
    } catch (error) {
        console.log('Could not update pending accounts badge:', error);
    }
}

// Update badge when page loads (after a delay to ensure API is ready)
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(updatePendingAccountsBadge, 1000);
});
