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

// Handle Search
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    // This is a placeholder - search functionality can be enhanced
    console.log('Searching for:', searchTerm);
}
