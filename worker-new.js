// Worker Dashboard JavaScript - Simplified for Dashboard Only

let currentUser = null;
let currentLocation = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    currentUser = requireAuth(['worker', 'depot']);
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
    await updateDashboardStats();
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
async function updateDashboardStats() {
    const products = await getProducts();
    const userProducts = products.filter(p => p.location_id === currentUser.locationId);
    
    // Total products
    document.getElementById('totalItems').textContent = userProducts.length;
    
    // Total stock
    const totalStock = userProducts.reduce((sum, p) => sum + p.quantity, 0);
    document.getElementById('warehouseStock').textContent = totalStock.toLocaleString();
    
    // Low stock items
    const lowStockItems = userProducts.filter(p => p.quantity <= (p.reorder_level || 10));
    document.getElementById('lowStockItems').textContent = lowStockItems.length;
    
    // Today's sales
    try {
        const today = new Date().toISOString().split('T')[0];
        const allSales = await SalesAPI.getAll({ location_id: currentUser.locationId });
        const todaySales = allSales.filter(s => {
            const saleDate = s.sale_date || s.date;
            if (!saleDate) return false;
            return saleDate.startsWith(today);
        }).length;
        document.getElementById('todaySales').textContent = todaySales;
    } catch (error) {
        console.error('Failed to fetch sales:', error);
        document.getElementById('todaySales').textContent = '0';
    }
}

// Handle Search
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    // This is a placeholder - search functionality can be enhanced
    console.log('Searching for:', searchTerm);
}
