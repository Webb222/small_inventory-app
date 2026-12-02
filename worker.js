// Worker Dashboard JavaScript - Completely Redesigned

let currentUser = null;
let currentLocation = null;
let locationProducts = [];
let selectedProduct = null;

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
    
    // Load initial data
    loadLocationProducts();
    updateDashboardStats();
    loadRecentActivity();
    
    // Show dashboard by default
    showView('dashboard');
});

// Setup Event Listeners
function setupEventListeners() {
    // Mobile menu toggle
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    
    // Navigation
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            showView(view);
            
            // Update active state
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            // Close sidebar on mobile
            if (window.innerWidth <= 1024) {
                toggleSidebar();
            }
        });
    });
    
    // Search
    document.getElementById('globalSearch')?.addEventListener('input', handleSearch);
    
    // Forms
    document.getElementById('addStockForm')?.addEventListener('submit', handleAddStock);
    document.getElementById('recordSaleForm')?.addEventListener('submit', handleRecordSale);
    
    // Sale form product selection
    document.getElementById('saleProduct')?.addEventListener('change', handleProductSelection);
    document.getElementById('saleQuantity')?.addEventListener('input', calculateSaleTotal);
    
    // Filters
    document.getElementById('categoryFilter')?.addEventListener('change', loadLocationProducts);
    document.getElementById('stockFilter')?.addEventListener('change', loadLocationProducts);
}

// Toggle Sidebar
function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

// Show View
function showView(viewName) {
    // Hide all views
    document.querySelectorAll('.content-area').forEach(view => {
        view.classList.remove('active-view');
    });
    
    // Show selected view
    const view = document.getElementById(`${viewName}View`);
    if (view) {
        view.classList.add('active-view');
        
        // Load data for specific views
        switch(viewName) {
            case 'dashboard':
                updateDashboardStats();
                loadRecentActivity();
                break;
            case 'products':
                loadLocationProducts();
                break;
            case 'add-stock':
                // Form is ready
                break;
            case 'record-sale':
                populateSaleForm();
                break;
            case 'sales-history':
                loadSalesHistory();
                break;
        }
    }
}

// Load Location Products
function loadLocationProducts() {
    if (!currentLocation) return;
    
    const allProducts = getProducts();
    locationProducts = allProducts.filter(item => item.locationId === currentLocation.id);
    
    // Apply filters
    const categoryFilter = document.getElementById('categoryFilter')?.value;
    const stockFilter = document.getElementById('stockFilter')?.value;
    
    let filtered = [...locationProducts];
    
    if (categoryFilter) {
        filtered = filtered.filter(item => item.category === categoryFilter);
    }
    
    if (stockFilter) {
        filtered = filtered.filter(item => {
            const status = getStockStatus(item.quantity, item.minStock);
            return status.level === stockFilter;
        });
    }
    
    renderProducts(filtered);
}

// Render Products
function renderProducts(products) {
    const container = document.getElementById('productsContainer');
    if (!container) return;
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem;">
                <i class="fas fa-box-open" style="font-size: 4rem; color: var(--text-tertiary); margin-bottom: 1rem;"></i>
                <h3 style="color: var(--text-secondary); font-size: 1.25rem;">No products in your location</h3>
                <p style="color: var(--text-tertiary); margin-top: 0.5rem;">Add your first product to get started</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-image-container">
                ${product.image 
                    ? `<img src="${product.image}" alt="${product.name}" class="product-image" onerror="this.parentElement.innerHTML='<div class=\\'product-placeholder\\'>📦</div>'">`
                    : '<div class="product-placeholder">📦</div>'
                }
                <span class="product-badge ${getBadgeClass(product.quantity, product.minStock)}">
                    ${getStockStatusText(product.quantity, product.minStock)}
                </span>
            </div>
            
            <div class="product-content">
                <div class="product-header">
                    <div class="product-category">
                        <i class="fas fa-tag"></i>
                        ${product.category}
                    </div>
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-sku">SKU: ${product.sku}</p>
                </div>
                
                <div class="product-details">
                    <div class="detail-item">
                        <span class="detail-label">Price</span>
                        <span class="detail-value">${formatNaira(product.price)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Stock</span>
                        <span class="detail-value">${product.quantity}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Min Stock</span>
                        <span class="detail-value">${product.minStock}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Total Value</span>
                        <span class="detail-value">${formatNaira(product.price * product.quantity)}</span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Update Dashboard Stats
function updateDashboardStats() {
    if (!currentLocation) return;
    
    const allProducts = getProducts();
    const locationItems = allProducts.filter(item => item.locationId === currentLocation.id);
    
    const totalStock = locationItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalItems = locationItems.length;
    const lowStockItems = locationItems.filter(item => item.quantity <= item.minStock).length;
    
    // Get today's sales
    const sales = getSales();
    const today = new Date().toDateString();
    const todaySales = sales.filter(sale => 
        new Date(sale.date).toDateString() === today && 
        sale.locationId === currentLocation.id
    ).length;
    
    document.getElementById('warehouseStock').textContent = totalStock.toLocaleString();
    document.getElementById('totalItems').textContent = totalItems;
    document.getElementById('lowStockItems').textContent = lowStockItems;
    document.getElementById('todaySales').textContent = todaySales;
}

// Load Recent Activity
function loadRecentActivity() {
    const logs = getActivityLogs();
    const myLogs = logs.filter(log => log.userId === currentUser.id).slice(0, 5);
    
    const container = document.getElementById('recentActivity');
    if (!container) return;
    
    if (myLogs.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); padding: 1rem;">No recent activity</p>';
        return;
    }
    
    container.innerHTML = myLogs.map(log => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas ${getActivityIcon(log.action)}"></i>
            </div>
            <div class="activity-content">
                <div class="activity-text">${log.description}</div>
                <div class="activity-time">${formatTime(log.timestamp)}</div>
            </div>
        </div>
    `).join('');
}

// Handle Add Stock (New Product)
function handleAddStock(e) {
    e.preventDefault();
    
    const newProduct = {
        id: Date.now(),
        name: document.getElementById('newProductName').value,
        sku: document.getElementById('newProductSKU').value,
        category: document.getElementById('newProductCategory').value,
        price: parseFloat(document.getElementById('newProductPrice').value),
        quantity: parseInt(document.getElementById('newProductQuantity').value),
        minStock: parseInt(document.getElementById('newProductMinStock').value),
        image: document.getElementById('newProductImage').value || '',
        locationId: currentLocation.id,
        addedBy: currentUser.name,
        dateAdded: new Date().toISOString()
    };
    
    const allProducts = getProducts();
    allProducts.push(newProduct);
    saveProducts(allProducts);
    
    // Log activity
    logActivity({
        userId: currentUser.id,
        userName: currentUser.name,
        locationId: currentLocation.id,
        locationName: currentLocation.name,
        action: 'product_add',
        description: `Added new product: ${newProduct.name}`,
        timestamp: new Date().toISOString()
    });
    
    showNotification('Product added successfully!', 'success');
    e.target.reset();
    showView('products');
}

// Populate Sale Form
function populateSaleForm() {
    if (!currentLocation) return;
    
    const allProducts = getProducts();
    const locationItems = allProducts.filter(item => item.locationId === currentLocation.id);
    
    const productSelect = document.getElementById('saleProduct');
    if (productSelect) {
        productSelect.innerHTML = '<option value="">Choose product...</option>' +
            locationItems.map(item => 
                `<option value="${item.id}" data-price="${item.price}" data-stock="${item.quantity}">
                    ${item.name} - Stock: ${item.quantity}
                </option>`
            ).join('');
    }
}

// Handle Product Selection in Sale Form
function handleProductSelection(e) {
    const productId = parseInt(e.target.value);
    
    if (!productId) {
        document.getElementById('productInfo').style.display = 'none';
        document.getElementById('saleSummary').style.display = 'none';
        selectedProduct = null;
        return;
    }
    
    const allProducts = getProducts();
    selectedProduct = allProducts.find(p => p.id === productId);
    
    if (selectedProduct) {
        document.getElementById('currentPrice').textContent = formatNaira(selectedProduct.price);
        document.getElementById('stockAvailable').textContent = selectedProduct.quantity;
        document.getElementById('productInfo').style.display = 'block';
        
        // Reset quantity
        document.getElementById('saleQuantity').value = '';
        document.getElementById('totalAmount').value = '';
        document.getElementById('saleSummary').style.display = 'none';
    }
}

// Calculate Sale Total
function calculateSaleTotal() {
    if (!selectedProduct) return;
    
    const quantity = parseInt(document.getElementById('saleQuantity').value) || 0;
    
    if (quantity > 0) {
        const total = selectedProduct.price * quantity;
        document.getElementById('totalAmount').value = formatNaira(total);
        
        // Show summary
        document.getElementById('stockBefore').textContent = selectedProduct.quantity;
        document.getElementById('quantitySold').textContent = quantity;
        document.getElementById('stockAfter').textContent = Math.max(0, selectedProduct.quantity - quantity);
        document.getElementById('summaryTotal').textContent = formatNaira(total);
        document.getElementById('saleSummary').style.display = 'block';
    } else {
        document.getElementById('totalAmount').value = '';
        document.getElementById('saleSummary').style.display = 'none';
    }
}

// Handle Record Sale
function handleRecordSale(e) {
    e.preventDefault();
    
    if (!selectedProduct) {
        showNotification('Please select a product', 'error');
        return;
    }
    
    const quantity = parseInt(document.getElementById('saleQuantity').value);
    
    if (quantity > selectedProduct.quantity) {
        showNotification('Insufficient stock!', 'error');
        return;
    }
    
    const stockBefore = selectedProduct.quantity;
    const stockAfter = stockBefore - quantity;
    
    // Create sale record
    const sale = {
        id: Date.now(),
        invoiceNumber: `INV-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(Date.now()).slice(-6)}`,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        quantity: quantity,
        unitPrice: selectedProduct.price,
        totalAmount: selectedProduct.price * quantity,
        customerName: document.getElementById('customerName').value,
        customerPhone: document.getElementById('customerPhone').value || '',
        notes: document.getElementById('saleNotes').value || '',
        locationId: currentLocation.id,
        locationName: currentLocation.name,
        soldBy: currentUser.name,
        stockBefore: stockBefore,
        stockAfter: stockAfter,
        date: new Date().toISOString()
    };
    
    const sales = getSales();
    sales.push(sale);
    saveSales(sales);
    
    // Update product stock
    const allProducts = getProducts();
    const productIndex = allProducts.findIndex(p => p.id === selectedProduct.id);
    if (productIndex !== -1) {
        allProducts[productIndex].quantity = stockAfter;
        saveProducts(allProducts);
    }
    
    // Log activity
    logActivity({
        userId: currentUser.id,
        userName: currentUser.name,
        locationId: currentLocation.id,
        locationName: currentLocation.name,
        action: 'sale',
        description: `Recorded sale: ${quantity}x ${selectedProduct.name} - ${formatNaira(sale.totalAmount)}`,
        timestamp: new Date().toISOString()
    });
    
    showNotification(`Sale recorded! Invoice: ${sale.invoiceNumber}`, 'success');
    resetSaleForm();
    showView('sales-history');
}

// Reset Sale Form
function resetSaleForm() {
    document.getElementById('recordSaleForm').reset();
    document.getElementById('productInfo').style.display = 'none';
    document.getElementById('saleSummary').style.display = 'none';
    document.getElementById('totalAmount').value = '';
    selectedProduct = null;
}

// Load Sales History
function loadSalesHistory() {
    if (!currentLocation) return;
    
    const sales = getSales();
    const locationSales = sales.filter(s => s.locationId === currentLocation.id)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    const tbody = document.getElementById('salesTableBody');
    if (!tbody) return;
    
    if (locationSales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 2rem;">No sales recorded yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = locationSales.map(sale => `
        <tr>
            <td>${formatDateTime(sale.date)}</td>
            <td><strong>${sale.invoiceNumber}</strong></td>
            <td>${sale.productName}</td>
            <td>${sale.customerName}</td>
            <td>${sale.quantity}</td>
            <td>${formatNaira(sale.unitPrice)}</td>
            <td><strong>${formatNaira(sale.totalAmount)}</strong></td>
            <td>${sale.stockBefore}</td>
            <td>${sale.stockAfter}</td>
        </tr>
    `).join('');
    
    // Update summary
    const totalRevenue = locationSales.reduce((sum, s) => sum + s.totalAmount, 0);
    document.getElementById('historySalesCount').textContent = locationSales.length;
    document.getElementById('historyRevenue').textContent = formatNaira(totalRevenue);
}

// Search Handler
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    if (!searchTerm) {
        loadLocationProducts();
        return;
    }
    
    const filtered = locationProducts.filter(item =>
        item.name.toLowerCase().includes(searchTerm) ||
        item.sku.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
    );
    
    renderProducts(filtered);
}

// Helper Functions
function getStockStatus(quantity, minStock) {
    if (quantity <= minStock) {
        return { level: 'low', text: 'Low Stock', icon: 'fas fa-exclamation-triangle', class: 'badge-low' };
    } else if (quantity <= minStock * 3) {
        return { level: 'medium', text: 'Medium', icon: 'fas fa-box', class: 'badge-medium' };
    } else {
        return { level: 'high', text: 'In Stock', icon: 'fas fa-check-circle', class: 'badge-high' };
    }
}

function getStockStatusText(quantity, minStock) {
    const status = getStockStatus(quantity, minStock);
    return `<i class="${status.icon}"></i> ${status.text}`;
}

function getBadgeClass(quantity, minStock) {
    if (quantity <= minStock) return 'badge-low';
    if (quantity <= minStock * 3) return 'badge-medium';
    return 'badge-high';
}

function formatNaira(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-NG', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return formatDateTime(dateString);
}

function getActivityIcon(action) {
    const icons = {
        login: 'fa-sign-in-alt',
        logout: 'fa-sign-out-alt',
        product_add: 'fa-plus-circle',
        stock_update: 'fa-edit',
        sale: 'fa-shopping-cart',
        default: 'fa-info-circle'
    };
    return icons[action] || icons.default';
}
