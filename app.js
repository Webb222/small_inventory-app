// Enhanced Inventory Management System - Admin Dashboard

let currentUser = null;
let inventory = [];
let editingProductId = null;
let currentView = 'grid';
let filters = {
    search: '',
    category: '',
    stock: '',
    sort: 'name-asc'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    currentUser = requireAuth(['admin']);
    if (!currentUser) return;
    
    // Set user info if elements exist
    const userNameEl = document.querySelector('.user-name');
    if (userNameEl) userNameEl.textContent = currentUser.name;
    
    // Show dashboard view immediately
    showView('dashboard');
    
    // Setup event listeners
    setupEventListeners();
    
    // Initialize app and load data in background
    initializeApp().then(() => {
        // Data loaded, now render
        renderProducts();
        updateStatistics();
    });
});

// Initialize App
async function initializeApp() {
    // Show loading state on products container only
    const productsContainer = document.getElementById('productsContainer');
    if (productsContainer) {
        productsContainer.innerHTML = '<div style="text-align: center; padding: 3rem; color: var(--text-secondary);"><i class="fas fa-spinner fa-spin fa-2x"></i><p style="margin-top: 1rem;">Loading products...</p></div>';
    }
    
    // Load products from database
    try {
        console.time('Loading products');
        inventory = await getProducts();
        console.timeEnd('Loading products');
        console.log(`✅ Loaded ${inventory.length} products`);
    } catch (error) {
        console.error('Failed to load products:', error);
        inventory = [];
    }
    
    // Generate stock alerts
    generateStockAlerts();
    
    // Update notification badge
    updateNotificationBadge();
}

// Setup Event Listeners
function setupEventListeners() {
    // Note: Sidebar toggle is handled by sidebar-toggle.js
    
    // Navigation
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            showView(view);
            
            // Update active state
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
        });
    });
    
    // Search
    document.getElementById('globalSearch')?.addEventListener('input', handleSearch);
    
    // Filters
    document.getElementById('categoryFilter')?.addEventListener('change', handleCategoryFilter);
    document.getElementById('stockFilter')?.addEventListener('change', handleStockFilter);
    document.getElementById('sortFilter')?.addEventListener('change', handleSort);
    
    // View toggle
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => toggleView(btn.dataset.view));
    });
    
    // Modal
    document.getElementById('addProductBtn')?.addEventListener('click', openAddModal);
    document.getElementById('closeModal')?.addEventListener('click', closeModal);
    document.getElementById('cancelBtn')?.addEventListener('click', closeModal);
    document.getElementById('productForm')?.addEventListener('submit', handleFormSubmit);
    
    // Close modal on overlay click
    document.querySelector('.modal-overlay')?.addEventListener('click', closeModal);
}

// Show View
function showView(viewName) {
    // Hide all views by removing active-view class
    document.querySelectorAll('.content-area').forEach(view => {
        view.classList.remove('active-view');
    });
    
    // Show selected view by adding active-view class
    const view = document.getElementById(`${viewName}View`);
    if (view) {
        view.classList.add('active-view');
        
        // Load data for specific views
        if (viewName === 'products') {
            loadProductsView(); // This will call async functions internally
        } else if (viewName === 'dashboard') {
            renderProducts();
            updateStatistics();
        } else if (viewName === 'categories') {
            loadCategoriesView(); // This will call async functions internally
        } else if (viewName === 'notifications') {
            loadNotificationsView(); // This will call async functions internally
        }
    }
}

// Load Products View
function loadProductsView() {
    const locations = getLocations();
    
    // Populate location filter
    const locationFilter = document.getElementById('locationFilterProducts');
    if (locationFilter && locationFilter.options.length === 1) {
        locations.forEach(loc => {
            const option = document.createElement('option');
            option.value = loc.id;
            option.textContent = loc.name;
            locationFilter.appendChild(option);
        });
        
        // Add event listener
        locationFilter.addEventListener('change', filterProductsByLocation);
    }
    
    // Load all products initially
    filterProductsByLocation();
}

// Filter Products by Location
async function filterProductsByLocation() {
    const locationId = document.getElementById('locationFilterProducts').value;
    const products = await getProducts();
    
    let filteredProducts = products;
    let locationName = 'All Locations';
    
    if (locationId) {
        filteredProducts = products.filter(p => p.locationId === parseInt(locationId));
        const location = getLocations().find(l => l.id === parseInt(locationId));
        locationName = location ? location.name : 'Selected Location';
    }
    
    // Update title
    document.getElementById('productsLocationTitle').textContent = `${locationName} Products`;
    document.getElementById('locationProductCount').textContent = filteredProducts.length;
    
    // Update location stats
    updateLocationStats(filteredProducts, locationId);
    
    // Render products
    renderLocationProducts(filteredProducts);
}

// Update Location Stats
function updateLocationStats(products, locationId) {
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + p.quantity, 0);
    const lowStockCount = products.filter(p => p.quantity <= (p.reorderLevel || 5)).length;
    const totalValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    
    const statsGrid = document.getElementById('locationStatsGrid');
    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-icon purple">
                <i class="fas fa-box"></i>
            </div>
            <div class="stat-details">
                <span class="stat-label">Total Products</span>
                <span class="stat-value">${totalProducts}</span>
            </div>
        </div>
        
        <div class="stat-card">
            <div class="stat-icon orange">
                <i class="fas fa-cubes"></i>
            </div>
            <div class="stat-details">
                <span class="stat-label">Total Stock Units</span>
                <span class="stat-value">${totalStock}</span>
            </div>
        </div>
        
        <div class="stat-card">
            <div class="stat-icon ${lowStockCount > 0 ? 'red' : 'green'}">
                <i class="fas fa-${lowStockCount > 0 ? 'exclamation-triangle' : 'check-circle'}"></i>
            </div>
            <div class="stat-details">
                <span class="stat-label">Low Stock Items</span>
                <span class="stat-value ${lowStockCount > 0 ? 'alert' : ''}">${lowStockCount}</span>
            </div>
        </div>
        
        <div class="stat-card">
            <div class="stat-icon green">
                <i class="fas fa-naira-sign"></i>
            </div>
            <div class="stat-details">
                <span class="stat-label">Total Inventory Value</span>
                <span class="stat-value">${formatNaira(totalValue)}</span>
            </div>
        </div>
    `;
}

// Render Location Products
function renderLocationProducts(products) {
    const container = document.getElementById('locationProductsContainer');
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-tertiary);">
                <i class="fas fa-box-open" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p>No products found for this location.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => createProductCard(product)).join('');
    
    // Add event listeners for edit/delete buttons
    container.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(btn.dataset.edit));
    });
    
    container.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', () => deleteProduct(btn.dataset.delete));
    });
}

// Note: Sidebar toggle is handled by sidebar-toggle.js

// Search Handler
function handleSearch(e) {
    filters.search = e.target.value.toLowerCase();
    renderProducts();
}

// Filter Handlers
function handleCategoryFilter(e) {
    filters.category = e.target.value;
    renderProducts();
}

function handleStockFilter(e) {
    filters.stock = e.target.value;
    renderProducts();
}

function handleSort(e) {
    filters.sort = e.target.value;
    renderProducts();
}

// Toggle View
function toggleView(view) {
    currentView = view;
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });
    
    const container = document.getElementById('productsContainer');
    container.classList.toggle('grid-view', view === 'grid');
    container.classList.toggle('list-view', view === 'list');
}

// Filter and Sort Products
function getFilteredProducts() {
    let filtered = [...inventory];
    
    // Search filter
    if (filters.search) {
        filtered = filtered.filter(product => 
            product.name.toLowerCase().includes(filters.search) ||
            product.sku.toLowerCase().includes(filters.search) ||
            product.category.toLowerCase().includes(filters.search)
        );
    }
    
    // Category filter
    if (filters.category) {
        filtered = filtered.filter(product => product.category === filters.category);
    }
    
    // Stock filter
    if (filters.stock) {
        filtered = filtered.filter(product => {
            const status = getStockStatus(product.quantity, product.reorderLevel || product.minStock);
            return status.level === filters.stock;
        });
    }
    
    // Sort
    filtered.sort((a, b) => {
        switch (filters.sort) {
            case 'name-asc':
                return a.name.localeCompare(b.name);
            case 'name-desc':
                return b.name.localeCompare(a.name);
            case 'price-asc':
                return a.price - b.price;
            case 'price-desc':
                return b.price - a.price;
            case 'quantity-asc':
                return a.quantity - b.quantity;
            case 'quantity-desc':
                return b.quantity - a.quantity;
            default:
                return 0;
        }
    });
    
    return filtered;
}

// Render Products
function renderProducts() {
    const container = document.getElementById('productsContainer');
    const products = getFilteredProducts();
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem;">
                <i class="fas fa-box-open" style="font-size: 4rem; color: var(--text-tertiary); margin-bottom: 1rem;"></i>
                <h3 style="color: var(--text-secondary); font-size: 1.25rem;">No products found</h3>
                <p style="color: var(--text-tertiary); margin-top: 0.5rem;">Try adjusting your filters or add a new product</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => createProductCard(product)).join('');
    
    // Add event listeners to action buttons
    products.forEach(product => {
        document.querySelector(`[data-edit="${product.id}"]`)?.addEventListener('click', () => editProduct(product.id));
        document.querySelector(`[data-delete="${product.id}"]`)?.addEventListener('click', () => deleteProduct(product.id));
    });
    
    // Add hover effects to cards
    document.querySelectorAll('.product-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-4px)';
            this.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.12)';
            this.style.borderColor = 'var(--primary)';
        });
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
            this.style.borderColor = 'var(--border)';
        });
    });
    
    // Add hover effects to buttons
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
            this.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
        });
        btn.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        });
    });
    
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
            this.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.3)';
        });
        btn.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        });
    });
}

// Create Product Card
function createProductCard(product) {
    const status = getStockStatus(product.quantity, product.reorderLevel || product.minStock);
    
    return `
        <div class="product-card" style="background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; transition: all 0.3s ease; cursor: pointer;">
            <div class="product-image" style="width: 100%; height: 110px; overflow: hidden; background: var(--bg-tertiary); position: relative;">
                ${product.image 
                    ? `<img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'; this.parentElement.innerHTML='<div style=\\'width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; opacity: 0.4;\\'>📦</div>'">`
                    : '<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; opacity: 0.4;">📦</div>'
                }
            </div>
            <div style="padding: 0.65rem; background: var(--bg-secondary);">
                <div style="margin-bottom: 0.3rem;">
                    <span style="display: inline-block; padding: 0.15rem 0.45rem; background: var(--primary-light); color: var(--primary); border-radius: 4px; font-size: 0.6rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">
                        <i class="fas fa-tag" style="font-size: 0.55rem;"></i> ${product.category}
                    </span>
                </div>
                <h4 style="margin: 0 0 0.3rem 0; font-size: 0.85rem; color: var(--text-primary); font-weight: 700; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; min-height: 2.1rem;">${product.name}</h4>
                <p style="margin: 0 0 0.4rem 0; font-size: 0.65rem; color: var(--text-secondary); font-weight: 600; font-family: 'Courier New', monospace;">
                    ${product.sku}
                </p>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; background: var(--bg-tertiary); border-radius: 6px; margin-bottom: 0.5rem;">
                    <div>
                        <p style="margin: 0; font-size: 0.55rem; color: var(--text-secondary); text-transform: uppercase; font-weight: 600;">Price</p>
                        <p style="margin: 0.1rem 0 0 0; font-size: 0.8rem; font-weight: 700; color: var(--primary);">${formatNaira(product.price)}</p>
                    </div>
                    <div style="text-align: right;">
                        <p style="margin: 0; font-size: 0.55rem; color: var(--text-secondary); text-transform: uppercase; font-weight: 600;">Stock</p>
                        <p style="margin: 0.1rem 0 0 0; font-size: 0.8rem; font-weight: 700; color: var(--accent);">${product.quantity}</p>
                    </div>
                </div>
                <div style="margin-bottom: 0.5rem;">
                    <span class="badge badge-${status.level}" style="display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.2rem 0.5rem; border-radius: 12px; font-size: 0.6rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px;">
                        <i class="${status.icon}" style="font-size: 0.55rem;"></i>
                        ${status.text}
                    </span>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem;">
                    <button class="btn btn-edit" data-edit="${product.id}" style="padding: 0.4rem 0.6rem; background: linear-gradient(135deg, #3b82f6, #2563eb); color: white; border: none; border-radius: 6px; font-size: 0.65rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem; transition: all 0.3s ease;">
                        <i class="fas fa-edit"></i>
                        Edit
                    </button>
                    <button class="btn btn-delete" data-delete="${product.id}" style="padding: 0.4rem 0.6rem; background: linear-gradient(135deg, #ef4444, #dc2626); color: white; border: none; border-radius: 6px; font-size: 0.65rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem; transition: all 0.3s ease;">
                        <i class="fas fa-trash-alt"></i>
                        Delete
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Get Stock Status
function getStockStatus(quantity, minStock = 5) {
    if (quantity <= minStock) {
        return { 
            level: 'low', 
            text: 'Low Stock', 
            icon: 'fas fa-exclamation-triangle',
            class: 'badge-low'
        };
    } else if (quantity <= minStock * 3) {
        return { 
            level: 'medium', 
            text: 'Medium', 
            icon: 'fas fa-box',
            class: 'badge-medium'
        };
    } else {
        return { 
            level: 'high', 
            text: 'In Stock', 
            icon: 'fas fa-check-circle',
            class: 'badge-high'
        };
    }
}

// Format Naira Currency
function formatNaira(amount) {
    return '₦' + amount.toLocaleString('en-NG', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    });
}

// Update Statistics
function updateStatistics() {
    console.log('📊 Updating statistics with', inventory.length, 'products');
    
    const totalProducts = inventory.length;
    const totalStock = inventory.reduce((sum, item) => sum + (item.quantity || 0), 0);
    const lowStockCount = inventory.filter(item => {
        const qty = item.quantity || 0;
        const reorder = item.reorder_level || item.reorderLevel || item.minStock || item.min_stock || 5;
        return qty <= reorder;
    }).length;
    const totalValue = inventory.reduce((sum, item) => {
        const price = item.price || item.unit_price || 0;
        const qty = item.quantity || 0;
        return sum + (price * qty);
    }, 0);
    
    console.log('📈 Stats:', {totalProducts, totalStock, lowStockCount, totalValue});
    
    const totalProductsEl = document.getElementById('totalProducts');
    const totalStockEl = document.getElementById('totalStock');
    const lowStockCountEl = document.getElementById('lowStockCount');
    const totalValueEl = document.getElementById('totalValue');
    
    console.log('🎯 Elements found:', {
        totalProductsEl: !!totalProductsEl,
        totalStockEl: !!totalStockEl,
        lowStockCountEl: !!lowStockCountEl,
        totalValueEl: !!totalValueEl
    });
    
    if (totalProductsEl) totalProductsEl.textContent = totalProducts;
    if (totalStockEl) totalStockEl.textContent = totalStock.toLocaleString();
    if (lowStockCountEl) lowStockCountEl.textContent = lowStockCount;
    if (totalValueEl) totalValueEl.textContent = formatNaira(totalValue);
    
    console.log('✅ Statistics updated');
}

// Modal Functions
function openAddModal() {
    editingProductId = null;
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-plus"></i> Add New Product';
    document.getElementById('productForm').reset();
    document.getElementById('itemMinStock').value = 5;
    document.getElementById('productModal').classList.add('active');
}

function openEditModal(product) {
    editingProductId = product.id;
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Product';
    
    document.getElementById('itemName').value = product.name;
    document.getElementById('itemSKU').value = product.sku;
    document.getElementById('itemCategory').value = product.category;
    document.getElementById('itemImage').value = product.image || '';
    document.getElementById('itemPrice').value = product.price;
    document.getElementById('itemQuantity').value = product.quantity;
    document.getElementById('itemMinStock').value = product.reorderLevel || product.minStock || 5;
    
    document.getElementById('productModal').classList.add('active');
}

function closeModal() {
    document.getElementById('productModal').classList.remove('active');
    document.getElementById('productForm').reset();
    editingProductId = null;
}

// Form Submit Handler
function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('itemName').value,
        sku: document.getElementById('itemSKU').value,
        category: document.getElementById('itemCategory').value,
        image: document.getElementById('itemImage').value,
        price: parseFloat(document.getElementById('itemPrice').value),
        quantity: parseInt(document.getElementById('itemQuantity').value),
        reorderLevel: parseInt(document.getElementById('itemMinStock').value) || 5
    };
    
    if (editingProductId) {
        // Update existing product
        const index = inventory.findIndex(item => item.id === editingProductId);
        if (index !== -1) {
            inventory[index] = { ...inventory[index], ...formData };
        }
    } else {
        // Add new product
        const newProduct = {
            id: Date.now(),
            ...formData
        };
        inventory.push(newProduct);
    }
    
    saveToLocalStorage();
    renderProducts();
    updateStatistics();
    closeModal();
    
    showNotification(editingProductId ? 'Product updated successfully!' : 'Product added successfully!');
}

// Edit Product
function editProduct(id) {
    const product = inventory.find(item => item.id === id);
    if (product) {
        openEditModal(product);
    }
}

// Delete Product
function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
        inventory = inventory.filter(item => item.id !== id);
        saveToLocalStorage();
        renderProducts();
        updateStatistics();
        showNotification('Product deleted successfully!');
    }
}

// Save to LocalStorage
function saveToLocalStorage() {
    saveProducts(inventory);
    
    // Log activity
    if (currentUser) {
        logActivity({
            userId: currentUser.id,
            userName: currentUser.name,
            locationId: currentUser.locationId,
            locationName: currentUser.locationName || 'All Locations',
            action: editingProductId ? 'product_update' : 'product_add',
            description: `${editingProductId ? 'Updated' : 'Added'} product`,
            timestamp: new Date().toISOString()
        });
        
        // Create notification for new product
        if (!editingProductId) {
            const lastProduct = inventory[inventory.length - 1];
            addNotification(
                'product_add',
                'New Product Added',
                `${lastProduct.name} (${lastProduct.sku}) has been added to inventory`,
                currentUser.locationId,
                { productId: lastProduct.id, sku: lastProduct.sku }
            );
        }
    }
    
    // Check for stock alerts after saving
    generateStockAlerts();
    updateNotificationBadge();
}

// Show Notification (simple toast)
function showNotification(message) {
    // Create toast element
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        background: var(--primary);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: var(--shadow-lg);
        z-index: 10000;
        animation: slideInUp 0.3s ease-out;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOutDown 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInUp {
        from { transform: translateY(100px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }
    @keyframes slideOutDown {
        from { transform: translateY(0); opacity: 1; }
        to { transform: translateY(100px); opacity: 0; }
    }
`;
document.head.appendChild(style);


// ==================== CATEGORIES VIEW ====================

// Load Categories View
async function loadCategoriesView() {
    const locations = getLocations();
    
    // Populate location filter
    const locationFilter = document.getElementById('locationFilterCategories');
    if (locationFilter && locationFilter.options.length === 1) {
        locations.forEach(loc => {
            const option = document.createElement('option');
            option.value = loc.id;
            option.textContent = loc.name;
            locationFilter.appendChild(option);
        });
        
        // Add event listener
        locationFilter.addEventListener('change', renderCategoriesBreakdown);
    }
    
    // Initial render
    await renderCategoriesBreakdown();
}

// Render Categories Breakdown
async function renderCategoriesBreakdown() {
    const locationId = document.getElementById('locationFilterCategories')?.value;
    const products = await getProducts();
    const locations = getLocations();
    
    // Filter products by location if selected
    let filteredProducts = products;
    if (locationId) {
        filteredProducts = products.filter(p => p.locationId === parseInt(locationId));
    }
    
    // Group products by category
    const categoriesMap = {};
    filteredProducts.forEach(product => {
        const category = product.category || 'Uncategorized';
        if (!categoriesMap[category]) {
            categoriesMap[category] = {
                name: category,
                products: [],
                totalStock: 0,
                totalValue: 0
            };
        }
        categoriesMap[category].products.push(product);
        categoriesMap[category].totalStock += product.quantity;
        categoriesMap[category].totalValue += product.price * product.quantity;
    });
    
    // Render category cards
    renderCategoryCards(categoriesMap);
    
    // Render detailed table
    renderCategoriesTable(locationId, locations, products);
}

// Render Category Cards
function renderCategoryCards(categoriesMap) {
    const grid = document.getElementById('categoriesGrid');
    
    if (Object.keys(categoriesMap).length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-tertiary);">
                <i class="fas fa-tags" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p>No categories found for this location.</p>
            </div>
        `;
        return;
    }
    
    // Category icons mapping
    const categoryIcons = {
        'Engine Oil': 'fa-oil-can',
        'Hydraulic Oil': 'fa-tint',
        'Lubricants': 'fa-droplet',
        'Le-Extra Oil': 'fa-bottle-droplet',
        'Total Oil': 'fa-gas-pump',
        'Gear Oil': 'fa-cog',
        'Brake Fluid': 'fa-car',
        'Transmission Oil': 'fa-truck',
        'Industrial Oil': 'fa-industry'
    };
    
    const colors = ['purple', 'orange', 'green', 'blue', 'red', 'teal', 'pink', 'indigo', 'yellow'];
    let colorIndex = 0;
    
    grid.innerHTML = Object.values(categoriesMap).map(category => {
        const color = colors[colorIndex % colors.length];
        colorIndex++;
        const icon = categoryIcons[category.name] || 'fa-box';
        
        return `
            <div class="stat-card" style="cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.transform='translateY(-5px)'" onmouseout="this.style.transform='translateY(0)'">
                <div class="stat-icon ${color}">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="stat-details">
                    <span class="stat-label">${category.name}</span>
                    <span class="stat-value">${category.products.length}</span>
                    <span style="font-size: 0.8rem; color: var(--text-secondary); display: block; margin-top: 0.5rem;">
                        Stock: ${category.totalStock} | Value: ${formatNaira(category.totalValue)}
                    </span>
                </div>
            </div>
        `;
    }).join('');
}

// Render Categories Table
function renderCategoriesTable(locationId, locations, products) {
    const tbody = document.getElementById('categoriesTableBody');
    
    // Build data structure: location -> category -> stats
    const tableData = [];
    
    const locationsToShow = locationId 
        ? locations.filter(l => l.id === parseInt(locationId))
        : locations;
    
    locationsToShow.forEach(location => {
        const locationProducts = products.filter(p => p.locationId === location.id);
        
        // Group by category
        const categoriesMap = {};
        locationProducts.forEach(product => {
            const category = product.category || 'Uncategorized';
            if (!categoriesMap[category]) {
                categoriesMap[category] = {
                    count: 0,
                    totalStock: 0,
                    totalValue: 0
                };
            }
            categoriesMap[category].count++;
            categoriesMap[category].totalStock += product.quantity;
            categoriesMap[category].totalValue += product.price * product.quantity;
        });
        
        // Add to table data
        Object.entries(categoriesMap).forEach(([category, stats]) => {
            tableData.push({
                location: location.name,
                category: category,
                count: stats.count,
                totalStock: stats.totalStock,
                totalValue: stats.totalValue
            });
        });
    });
    
    // Sort by location, then category
    tableData.sort((a, b) => {
        if (a.location !== b.location) {
            return a.location.localeCompare(b.location);
        }
        return a.category.localeCompare(b.category);
    });
    
    if (tableData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
                    No data available
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = tableData.map((row, index) => `
        <tr style="border-bottom: 1px solid var(--border); ${index % 2 === 0 ? 'background: var(--bg-secondary);' : ''}">
            <td style="padding: 1rem;">
                <i class="fas fa-warehouse" style="color: var(--primary); margin-right: 0.5rem;"></i>
                ${row.location}
            </td>
            <td style="padding: 1rem;">
                <i class="fas fa-tag" style="color: var(--text-secondary); margin-right: 0.5rem;"></i>
                ${row.category}
            </td>
            <td style="padding: 1rem; text-align: center; font-weight: 600;">
                ${row.count}
            </td>
            <td style="padding: 1rem; text-align: center; font-weight: 600;">
                ${row.totalStock}
            </td>
            <td style="padding: 1rem; text-align: right; font-weight: 600; color: var(--primary);">
                ${formatNaira(row.totalValue)}
            </td>
        </tr>
    `).join('');
}


// ==================== NOTIFICATIONS VIEW ====================

// Update notification badge
function updateNotificationBadge() {
    const count = getUnreadNotificationsCount();
    const badge = document.getElementById('navNotificationCount');
    const topbarBadge = document.querySelector('.topbar-actions .badge');
    
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'inline-block' : 'none';
    }
    
    if (topbarBadge) {
        topbarBadge.textContent = count;
        topbarBadge.style.display = count > 0 ? 'inline-block' : 'none';
    }
}

// Load Notifications View
async function loadNotificationsView() {
    const locations = getLocations();
    
    // Populate location filter
    const locationFilter = document.getElementById('notificationLocationFilter');
    if (locationFilter && locationFilter.options.length === 1) {
        locations.forEach(loc => {
            const option = document.createElement('option');
            option.value = loc.id;
            option.textContent = loc.name;
            locationFilter.appendChild(option);
        });
        
        // Add event listeners
        locationFilter.addEventListener('change', renderNotifications);
        document.getElementById('notificationTypeFilter')?.addEventListener('change', renderNotifications);
        document.getElementById('notificationStatusFilter')?.addEventListener('change', renderNotifications);
        document.getElementById('clearAllNotifications')?.addEventListener('click', clearAllNotifications);
    }
    
    // Initial render
    renderNotifications();
    await updateNotificationStats();
}

// Render Notifications
function renderNotifications() {
    const notifications = getNotifications();
    const typeFilter = document.getElementById('notificationTypeFilter')?.value || '';
    const statusFilter = document.getElementById('notificationStatusFilter')?.value || 'unread';
    const locationFilter = document.getElementById('notificationLocationFilter')?.value || '';
    
    // Apply filters
    let filtered = notifications;
    
    if (typeFilter) {
        filtered = filtered.filter(n => n.type === typeFilter);
    }
    
    if (statusFilter === 'unread') {
        filtered = filtered.filter(n => !n.read);
    } else if (statusFilter === 'read') {
        filtered = filtered.filter(n => n.read);
    }
    
    if (locationFilter) {
        filtered = filtered.filter(n => n.locationId === parseInt(locationFilter));
    }
    
    const container = document.getElementById('notificationsList');
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="notification-empty">
                <i class="fas fa-bell-slash"></i>
                <h3 style="margin: 1rem 0 0.5rem 0; color: var(--text-secondary);">No notifications</h3>
                <p>You're all caught up!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filtered.map(notification => createNotificationItem(notification)).join('');
    
    // Add event listeners
    filtered.forEach(notification => {
        const item = document.getElementById(`notif-${notification.id}`);
        if (item) {
            item.addEventListener('click', () => markNotificationRead(notification.id));
            
            const deleteBtn = item.querySelector('.delete-notification');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteNotificationItem(notification.id);
                });
            }
        }
    });
}

// Create Notification Item HTML
function createNotificationItem(notification) {
    const timeAgo = getTimeAgo(notification.timestamp);
    const iconMap = {
        'low_stock': 'fa-exclamation-triangle',
        'out_of_stock': 'fa-times-circle',
        'product_add': 'fa-plus-circle',
        'sale': 'fa-shopping-cart',
        'system': 'fa-info-circle'
    };
    
    const icon = iconMap[notification.type] || 'fa-bell';
    
    return `
        <div id="notif-${notification.id}" class="notification-item ${notification.read ? '' : 'unread'}">
            <div class="notification-icon ${notification.type}">
                <i class="fas ${icon}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-header">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-time">${timeAgo}</div>
                </div>
                <div class="notification-message">${notification.message}</div>
                ${notification.locationName ? `
                    <div class="notification-location">
                        <i class="fas fa-warehouse"></i>
                        ${notification.locationName}
                    </div>
                ` : ''}
                <div class="notification-actions">
                    ${!notification.read ? `
                        <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); markNotificationRead('${notification.id}')">
                            <i class="fas fa-check"></i> Mark as Read
                        </button>
                    ` : ''}
                    <button class="btn btn-secondary btn-sm delete-notification">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Mark notification as read
function markNotificationRead(notificationId) {
    markNotificationAsRead(notificationId);
    renderNotifications();
    updateNotificationStats();
    updateNotificationBadge();
}

// Delete notification
function deleteNotificationItem(notificationId) {
    if (confirm('Delete this notification?')) {
        deleteNotification(notificationId);
        renderNotifications();
        updateNotificationStats();
        updateNotificationBadge();
    }
}

// Clear all notifications
function clearAllNotifications() {
    if (confirm('Mark all notifications as read?')) {
        markAllNotificationsAsRead();
        renderNotifications();
        updateNotificationStats();
        updateNotificationBadge();
    }
}

// Update notification stats
async function updateNotificationStats() {
    const notifications = getNotifications();
    const products = await getProducts();
    
    // Critical alerts (out of stock)
    const criticalCount = notifications.filter(n => n.type === 'out_of_stock' && !n.read).length;
    document.getElementById('criticalAlertsCount').textContent = criticalCount;
    
    // Low stock alerts
    const lowStockCount = notifications.filter(n => n.type === 'low_stock' && !n.read).length;
    document.getElementById('lowStockAlertsCount').textContent = lowStockCount;
    
    // Unread count
    const unreadCount = getUnreadNotificationsCount();
    document.getElementById('unreadNotificationsCount').textContent = unreadCount;
    
    // Today's notifications
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = notifications.filter(n => new Date(n.timestamp) >= today).length;
    document.getElementById('todayNotificationsCount').textContent = todayCount;
}

// Get time ago string
function getTimeAgo(timestamp) {
    const now = new Date();
    const time = new Date(timestamp);
    const diff = Math.floor((now - time) / 1000); // in seconds
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    
    return time.toLocaleDateString();
}
