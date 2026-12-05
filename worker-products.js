// Check authentication
requireAuth(['worker']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadProducts();
    setupEventListeners();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('locationName').textContent = getLocations().find(l => l.id === userLocation)?.name || 'Unknown';
}

function loadProducts() {
    const products = getProducts().filter(p => p.locationId === userLocation);
    
    // Update products count
    document.getElementById('productsCount').textContent = products.length;
    
    // Update low stock count
    const lowStockCount = products.filter(p => p.quantity <= p.reorderLevel).length;
    document.getElementById('lowStockCount').textContent = lowStockCount;
    
    // Update total value
    const totalValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    document.getElementById('totalValue').textContent = formatCurrency(totalValue);
    
    // Load products table
    const tbody = document.getElementById('productsTable');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="no-data">No products found</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(product => {
        const stockStatus = getStockStatus(product);
        return `
            <tr>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.quantity}</td>
                <td>${formatCurrency(product.price)}</td>
                <td><span class="badge badge-${stockStatus.class}">${stockStatus.text}</span></td>
                <td>${formatCurrency(product.price * product.quantity)}</td>
            </tr>
        `;
    }).join('');
}

function getStockStatus(product) {
    if (product.quantity === 0) {
        return { text: 'Out of Stock', class: 'danger' };
    } else if (product.quantity <= product.reorderLevel) {
        return { text: 'Low Stock', class: 'warning' };
    } else {
        return { text: 'In Stock', class: 'success' };
    }
}

function setupEventListeners() {
    // Search
    document.getElementById('searchInput').addEventListener('input', filterProducts);
    
    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', filterProducts);
    
    // Stock status filter
    document.getElementById('stockFilter').addEventListener('change', filterProducts);
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', function(e) {
        e.preventDefault();
        logout();
    });
}

function filterProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;
    const stockFilter = document.getElementById('stockFilter').value;
    
    let products = getProducts().filter(p => p.locationId === userLocation);
    
    // Apply search filter
    if (searchTerm) {
        products = products.filter(p => 
            p.name.toLowerCase().includes(searchTerm) ||
            p.category.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply category filter
    if (categoryFilter) {
        products = products.filter(p => p.category === categoryFilter);
    }
    
    // Apply stock status filter
    if (stockFilter) {
        products = products.filter(p => {
            const status = getStockStatus(p);
            return status.text === stockFilter;
        });
    }
    
    // Update table
    const tbody = document.getElementById('productsTable');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="no-data">No products match your filters</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(product => {
        const stockStatus = getStockStatus(product);
        return `
            <tr>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.quantity}</td>
                <td>${formatCurrency(product.price)}</td>
                <td><span class="badge badge-${stockStatus.class}">${stockStatus.text}</span></td>
                <td>${formatCurrency(product.price * product.quantity)}</td>
            </tr>
        `;
    }).join('');
}

function formatCurrency(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
