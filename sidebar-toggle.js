/**
 * Collapsible Sidebar Functionality with Mobile Overlay
 * Desktop: Sidebar visible by default, click to collapse
 * Mobile: Sidebar hidden by default, click to show with overlay
 */

document.addEventListener('DOMContentLoaded', function() {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.getElementById('menuToggle');
    const sidebarToggleBtn = document.getElementById('sidebarToggle');
    
    // Create overlay if it doesn't exist
    let sidebarOverlay = document.getElementById('sidebarOverlay');
    if (!sidebarOverlay) {
        sidebarOverlay = document.createElement('div');
        sidebarOverlay.id = 'sidebarOverlay';
        sidebarOverlay.className = 'sidebar-overlay';
        document.body.appendChild(sidebarOverlay);
    }
    
    // Function to check if mobile
    function isMobile() {
        return window.innerWidth <= 1024;
    }
    
    // Initialize sidebar state on mobile
    if (sidebar && isMobile()) {
        sidebar.classList.remove('active');
        document.body.classList.remove('sidebar-open');
    }
    
    // Function to open sidebar
    function openSidebar() {
        if (sidebar) {
            sidebar.classList.add('active');
            if (isMobile()) {
                sidebarOverlay.classList.add('active');
                document.body.classList.add('sidebar-open');
            }
        }
    }
    
    // Function to close sidebar
    function closeSidebar() {
        if (sidebar) {
            sidebar.classList.remove('active');
            sidebarOverlay.classList.remove('active');
            document.body.classList.remove('sidebar-open');
        }
    }
    
    // Function to toggle sidebar
    function toggleSidebar() {
        if (sidebar && sidebar.classList.contains('active')) {
            closeSidebar();
        } else {
            openSidebar();
        }
    }
    
    // Check if user prefers sidebar collapsed on desktop (from localStorage)
    if (!isMobile()) {
        const sidebarCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
        if (sidebarCollapsed && sidebar) {
            sidebar.classList.add('collapsed');
        }
    }
    
    // Toggle sidebar when logo/menu button is clicked
    if (menuToggle) {
        menuToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            if (isMobile()) {
                // Mobile: toggle active state with overlay
                toggleSidebar();
            } else {
                // Desktop: toggle collapsed state
                if (sidebar) {
                    sidebar.classList.toggle('collapsed');
                    localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
                }
            }
        });
    }
    
    // Close sidebar when X button clicked (inside sidebar)
    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('❌ X button clicked! Closing sidebar...');
            closeSidebar();
            
            if (!isMobile()) {
                sidebar.classList.add('collapsed');
                localStorage.setItem('sidebarCollapsed', 'true');
            }
        });
    }
    
    // Close sidebar when clicking overlay
    sidebarOverlay.addEventListener('click', function(e) {
        console.log('🌫️ Overlay clicked!');
        closeSidebar();
    });
    
    // Close sidebar on window resize if switching from mobile to desktop
    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            if (!isMobile() && sidebar && sidebar.classList.contains('active')) {
                closeSidebar();
            }
        }, 250);
    });
    
    console.log('✅ Sidebar toggle initialized', {
        sidebar: !!sidebar,
        menuToggle: !!menuToggle,
        sidebarToggleBtn: !!sidebarToggleBtn,
        overlay: !!sidebarOverlay,
        isMobile: isMobile()
    });
});
