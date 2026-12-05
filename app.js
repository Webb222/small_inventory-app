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
    
    initializeApp();
    setupEventListeners();
    renderProducts();
    updateStatistics();
    
    // Show dashboard view by default
    showView('dashboard');
});

// Initialize App
function initializeApp() {
    // Load products from data.js
    inventory = getProducts();
}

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
    // Hide all views
    document.querySelectorAll('.content-area').forEach(view => {
        view.style.display = 'none';
    });
    
    // Show selected view
    const view = document.getElementById(`${viewName}View`);
    if (view) {
        view.style.display = 'block';
        
        // Load data for specific views
        if (viewName === 'products' || viewName === 'dashboard') {
            renderProducts();
            updateStatistics();
        }
    }
}

// Toggle Sidebar (Mobile)
function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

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
}

// Create Product Card
function createProductCard(product) {
    const status = getStockStatus(product.quantity, product.reorderLevel || product.minStock);
    const totalValue = formatNaira(product.price * product.quantity);
    
    return `
        <div class="product-card">
            <div class="product-image-container">
                ${product.image 
                    ? `<img src="${product.image}" alt="${product.name}" class="product-image" onerror="this.parentElement.innerHTML='<div class=\\'product-placeholder\\'>📦</div>'">`
                    : '<div class="product-placeholder">📦</div>'
                }
                <span class="product-badge badge-${status.level}">
                    <i class="${status.icon}"></i> ${status.text}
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
                        <span class="detail-value">${product.reorderLevel || product.minStock || 0}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Total Value</span>
                        <span class="detail-value">${totalValue}</span>
                    </div>
                </div>
                
                <div class="product-actions">
                    <button class="btn btn-edit" data-edit="${product.id}">
                        <i class="fas fa-edit"></i>
                        Edit
                    </button>
                    <button class="btn btn-delete" data-delete="${product.id}">
                        <i class="fas fa-trash"></i>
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
    const totalProducts = inventory.length;
    const totalStock = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const lowStockCount = inventory.filter(item => item.quantity <= (item.reorderLevel || item.minStock || 5)).length;
    const totalValue = inventory.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('totalStock').textContent = totalStock.toLocaleString();
    document.getElementById('lowStockCount').textContent = lowStockCount;
    document.getElementById('totalValue').textContent = formatNaira(totalValue);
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
    }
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
