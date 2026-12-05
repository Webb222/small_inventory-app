// Worker Dashboard JavaScript - Simplified for Dashboard Only

let currentUser = null;
let currentLocation = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    currentUser = requireAuth(['worker']);
    if (!currentUser) return;
    
    // Set user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userWarehouse').textContent = currentUser.locationName;
    document.getElementById('topWarehouse').textContent = currentUser.locationName;
    
    // Get user's location
    const locations = getLocations();
    currentLocation = locations.find(l => l.id === currentUser.locationId);
    
    // Setup event listeners
    setupEventListeners();
    
    // Load dashboard data
    updateDashboardStats();
    loadRecentActivity();
});

// Setup Event Listeners
function setupEventListeners() {
    // Mobile menu toggle
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    
    // Search
    document.getElementById('globalSearch')?.addEventListener('input', handleSearch);
}

// Toggle Sidebar
function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

// Update Dashboard Stats
function updateDashboardStats() {
    const products = getProducts().filter(p => p.locationId === currentUser.locationId);
    
    // Total products
    document.getElementById('totalItems').textContent = products.length;
    
    // Total stock
    const totalStock = products.reduce((sum, p) => sum + p.quantity, 0);
    document.getElementById('warehouseStock').textContent = totalStock.toLocaleString();
    
    // Low stock items
    const lowStockItems = products.filter(p => p.quantity <= p.reorderLevel);
    document.getElementById('lowStockItems').textContent = lowStockItems.length;
    
    // Today's sales
    const today = new Date().toISOString().split('T')[0];
    const todaySales = getSales().filter(s => 
        s.locationId === currentUser.locationId && 
        s.date.startsWith(today)
    ).length;
    document.getElementById('todaySales').textContent = todaySales;
}

// Load Recent Activity
function loadRecentActivity() {
    const logs = getActivityLogs()
        .filter(log => log.locationId === currentUser.locationId)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10);
    
    const container = document.getElementById('recentActivity');
    
    if (logs.length === 0) {
        container.innerHTML = '<div class="activity-item"><p style="color: var(--text-tertiary); text-align: center;">No recent activity</p></div>';
        return;
    }
    
    container.innerHTML = logs.map(log => {
        const date = new Date(log.timestamp);
        const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        let icon = 'fa-info-circle';
        let color = 'var(--primary)';
        
        switch(log.type) {
            case 'sale':
                icon = 'fa-shopping-cart';
                color = 'var(--green)';
                break;
            case 'stock_addition':
                icon = 'fa-plus-circle';
                color = 'var(--blue)';
                break;
            case 'product_add':
                icon = 'fa-box';
                color = 'var(--purple)';
                break;
            case 'stock_update':
                icon = 'fa-edit';
                color = 'var(--orange)';
                break;
        }
        
        return `
            <div class="activity-item">
                <div class="activity-icon" style="background: ${color}20; color: ${color};">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="activity-details">
                    <p class="activity-action">${log.action}</p>
                    <p class="activity-meta">${log.user} • ${dateStr} at ${timeStr}</p>
                </div>
            </div>
        `;
    }).join('');
}

// Handle Search
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    // This is a placeholder - search functionality can be enhanced
    console.log('Searching for:', searchTerm);
}
