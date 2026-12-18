/**
 * Collapsible Sidebar Functionality
 * Sidebar visible by default, click logo/button to collapse
 */

document.addEventListener('DOMContentLoaded', function() {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.getElementById('menuToggle');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const sidebarToggleBtn = document.getElementById('sidebarToggle');
    
    // Check if user prefers sidebar collapsed (from localStorage)
    const sidebarCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
    if (sidebarCollapsed && sidebar) {
        sidebar.classList.add('collapsed');
    }
    
    // Toggle sidebar when logo is clicked
    if (menuToggle) {
        menuToggle.addEventListener('click', function(e) {
            e.preventDefault();
            if (sidebar) {
                sidebar.classList.toggle('collapsed');
                // Save preference
                localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
            }
        });
    }
    
    // Close sidebar when X button clicked
    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', function() {
            if (sidebar) {
                sidebar.classList.add('collapsed');
                localStorage.setItem('sidebarCollapsed', 'true');
            }
        });
    }
    
    // Mobile: close sidebar when clicking overlay
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', function() {
            if (window.innerWidth < 1024 && sidebar) {
                sidebar.classList.add('collapsed');
            }
        });
    }
});
