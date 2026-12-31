// Admin Dashboard Script
// Shows summary statistics for inventory overview

let dashboardData = {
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
    console.log('⏱️ Starting dashboard data load...');
    const startTime = performance.now();
    
    try {
        console.log('📡 Fetching products from API...');
        const fetchStart = performance.now();
        
        // Load products with timeout
        const products = await Promise.race([
            ProductsAPI.getAll(),
            new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Timeout after 10s')), 10000)
            )
        ]);
        
        const fetchTime = ((performance.now() - fetchStart) / 1000).toFixed(2);
        console.log(`✅ Products loaded in ${fetchTime}s:`, products.length);
        
        dashboardData.products = products;
        
        console.log('📊 Dashboard data loaded:', {
            products: products.length
        });
        
        // Calculate and render stats
        calculateStats();
        renderStats();
        
        const totalTime = ((performance.now() - startTime) / 1000).toFixed(2);
        console.log(`⏱️ Total dashboard load time: ${totalTime}s`);
        
        if (totalTime > 3) {
            console.warn(`⚠️ Dashboard load was SLOW (${totalTime}s)`);
        }
        
    } catch (error) {
        const totalTime = ((performance.now() - startTime) / 1000).toFixed(2);
        console.error(`❌ Error loading dashboard data after ${totalTime}s:`, error);
        showNotification('Failed to load dashboard data: ' + error.message, 'error');
        
        // Show error state on dashboard
        document.getElementById('totalProducts').textContent = 'Error';
        document.getElementById('totalStock').textContent = 'Error';
        document.getElementById('lowStockCount').textContent = 'Error';
        document.getElementById('totalValue').textContent = 'Error';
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
    
    // Update trend messages with actual data context
    const productsTrendEl = document.getElementById('productsTrend');
    const stockTrendEl = document.getElementById('stockTrend');
    const lowStockTrendEl = document.getElementById('lowStockTrend');
    const valueTrendEl = document.getElementById('valueTrend');
    
    if (productsTrendEl) {
        if (stats.totalProducts === 0) {
            productsTrendEl.textContent = 'No products yet';
            productsTrendEl.className = 'stat-change';
        } else {
            productsTrendEl.textContent = `Across ${dashboardData.products.filter((v, i, a) => a.findIndex(p => p.location_id === v.location_id) === i).length} locations`;
            productsTrendEl.className = 'stat-change';
        }
    }
    
    if (stockTrendEl) {
        if (stats.totalStock === 0) {
            stockTrendEl.textContent = 'No stock available';
            stockTrendEl.className = 'stat-change';
        } else {
            const avgStock = Math.round(stats.totalStock / Math.max(stats.totalProducts, 1));
            stockTrendEl.textContent = `Avg ${avgStock} units per product`;
            stockTrendEl.className = 'stat-change';
        }
    }
    
    if (lowStockTrendEl) {
        if (stats.lowStock === 0) {
            lowStockTrendEl.textContent = 'All products stocked well';
            lowStockTrendEl.className = 'stat-change positive';
        } else {
            lowStockTrendEl.textContent = 'Needs attention';
            lowStockTrendEl.className = 'stat-change warning';
        }
    }
    
    if (valueTrendEl) {
        if (stats.totalValue === 0) {
            valueTrendEl.textContent = 'No inventory value';
            valueTrendEl.className = 'stat-change';
        } else {
            const avgValue = stats.totalValue / Math.max(stats.totalProducts, 1);
            valueTrendEl.textContent = `Avg ₦${avgValue.toLocaleString(undefined, {maximumFractionDigits: 0})} per product`;
            valueTrendEl.className = 'stat-change';
        }
    }
}

// Show notification
function showNotification(message, type = 'info') {
    if (typeof window.showNotification === 'function') {
        window.showNotification(message, type);
        return;
    }
    console.log(`[${type.toUpperCase()}] ${message}`);
}
