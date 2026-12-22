// Admin Dashboard Script
// Shows summary stats and location cards with product counts

let dashboardData = {
    locations: [],
    products: [],
    stats: {
        totalProducts: 0,
        totalStock: 0,
        lowStock: 0,
        totalValue: 0
    }
};

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🏠 Admin Dashboard Initialized');
    
    // Check authentication
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (!currentUser.token) {
        window.location.href = '/login.html';
        return;
    }
    
    // Check if user is admin
    if (currentUser.role !== 'admin') {
        alert('Access denied. Admin privileges required.');
        window.location.href = '/index.html';
        return;
    }
    
    // Load dashboard data
    await loadDashboardData();
});

// Load all dashboard data
async function loadDashboardData() {
    try {
        // Load locations and products in parallel
        const [locations, products] = await Promise.all([
            LocationsAPI.getAll(),
            ProductsAPI.getAll()
        ]);
        
        dashboardData.locations = locations;
        dashboardData.products = products;
        
        console.log('📊 Dashboard data loaded:', {
            locations: locations.length,
            products: products.length
        });
        
        // Calculate stats
        calculateStats();
        
        // Render dashboard
        renderStats();
        renderLocationCards();
        
    } catch (error) {
        console.error('❌ Error loading dashboard data:', error);
        showNotification('Failed to load dashboard data', 'error');
    }
}

// Calculate dashboard statistics
function calculateStats() {
    const products = dashboardData.products;
    
    dashboardData.stats.totalProducts = products.length;
    dashboardData.stats.totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
    dashboardData.stats.lowStock = products.filter(p => p.quantity <= (p.min_stock_level || 10)).length;
    dashboardData.stats.totalValue = products.reduce((sum, p) => sum + ((p.price || 0) * (p.quantity || 0)), 0);
}

// Render statistics cards
function renderStats() {
    const stats = dashboardData.stats;
    
    // Update stat values
    const totalProductsEl = document.getElementById('totalProducts');
    const totalStockEl = document.getElementById('totalStock');
    const lowStockCountEl = document.getElementById('lowStockCount');
    const totalValueEl = document.getElementById('totalValue');
    
    if (totalProductsEl) totalProductsEl.textContent = stats.totalProducts;
    if (totalStockEl) totalStockEl.textContent = stats.totalStock.toLocaleString();
    if (lowStockCountEl) lowStockCountEl.textContent = stats.lowStock;
    if (totalValueEl) totalValueEl.textContent = `₦${stats.totalValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

// Render location cards with product counts
function renderLocationCards() {
    const container = document.getElementById('locationCardsContainer');
    if (!container) return;
    
    const locations = dashboardData.locations;
    const products = dashboardData.products;
    
    if (locations.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">
                <i class="fas fa-map-marker-alt" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p style="font-size: 1.1rem;">No locations found</p>
                <p style="font-size: 0.9rem;">Add locations to start tracking inventory</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = locations.map(location => {
        // Count products for this location
        const locationProducts = products.filter(p => p.location_id === location.id);
        const productCount = locationProducts.length;
        const totalStock = locationProducts.reduce((sum, p) => sum + (p.quantity || 0), 0);
        const totalValue = locationProducts.reduce((sum, p) => sum + ((p.price || 0) * (p.quantity || 0)), 0);
        const lowStockItems = locationProducts.filter(p => p.quantity <= (p.min_stock_level || 10)).length;
        
        return createLocationCard(location, {
            productCount,
            totalStock,
            totalValue,
            lowStockItems
        });
    }).join('');
}

// Create location card HTML
function createLocationCard(location, stats) {
    const hasLowStock = stats.lowStockItems > 0;
    
    return `
        <div class="location-card">
            <div class="location-card-header">
                <div class="location-icon">
                    <i class="fas fa-${location.is_depot ? 'warehouse' : 'store'}"></i>
                </div>
                <div class="location-info">
                    <h3 class="location-name">${location.name}</h3>
                    ${location.is_depot ? '<span class="depot-badge">Depot</span>' : ''}
                </div>
            </div>
            
            <div class="location-stats">
                <div class="location-stat">
                    <div class="stat-icon-small blue">
                        <i class="fas fa-box"></i>
                    </div>
                    <div class="stat-info">
                        <span class="stat-label-small">Products</span>
                        <span class="stat-value-large">${stats.productCount}</span>
                    </div>
                </div>
                
                <div class="location-stat">
                    <div class="stat-icon-small orange">
                        <i class="fas fa-cubes"></i>
                    </div>
                    <div class="stat-info">
                        <span class="stat-label-small">Total Stock</span>
                        <span class="stat-value-large">${stats.totalStock.toLocaleString()}</span>
                    </div>
                </div>
                
                <div class="location-stat">
                    <div class="stat-icon-small green">
                        <i class="fas fa-naira-sign"></i>
                    </div>
                    <div class="stat-info">
                        <span class="stat-label-small">Value</span>
                        <span class="stat-value-large">₦${(stats.totalValue / 1000).toFixed(0)}k</span>
                    </div>
                </div>
                
                ${hasLowStock ? `
                <div class="location-stat alert">
                    <div class="stat-icon-small red">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <div class="stat-info">
                        <span class="stat-label-small">Low Stock</span>
                        <span class="stat-value-large">${stats.lowStockItems}</span>
                    </div>
                </div>
                ` : ''}
            </div>
            
            <div class="location-card-footer">
                <a href="admin-products.html?location=${location.id}" class="btn-view-products">
                    <i class="fas fa-eye"></i> View Products
                </a>
            </div>
        </div>
    `;
}

// Show notification
function showNotification(message, type = 'info') {
    if (typeof window.showNotification === 'function') {
        window.showNotification(message, type);
        return;
    }
    console.log(`[${type.toUpperCase()}] ${message}`);
}
