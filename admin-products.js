// Admin Products Management Script
// Uses database API for all operations

let currentProducts = [];
let allLocations = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🔧 Admin Products Page Initialized');
    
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
    
    // Load locations and products
    await loadLocations();
    
    // Check if there's a location parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    const locationParam = urlParams.get('location');
    
    if (locationParam) {
        // Pre-select the location in the filter
        const locationFilter = document.getElementById('locationFilter');
        if (locationFilter) {
            locationFilter.value = locationParam;
        }
    }
    
    await loadProducts();
    
    // Setup event listeners
    setupEventListeners();
});

// Load all locations
async function loadLocations() {
    try {
        allLocations = await LocationsAPI.getAll();
        console.log('📍 Loaded locations:', allLocations.length);
        
        // Populate location filter
        const locationFilter = document.getElementById('locationFilter');
        if (locationFilter) {
            locationFilter.innerHTML = '<option value="">All Locations</option>';
            allLocations.forEach(location => {
                const option = document.createElement('option');
                option.value = location.id;
                option.textContent = location.name;
                locationFilter.appendChild(option);
            });
        }
    } catch (error) {
        console.error('❌ Error loading locations:', error);
        showNotification('Failed to load locations', 'error');
    }
}

// Load all products
async function loadProducts(filters = {}) {
    try {
        console.log('🔄 Loading products with filters:', filters);
        currentProducts = await ProductsAPI.getAll(filters);
        console.log('✅ Loaded products:', currentProducts.length);
        
        renderProducts(currentProducts);
    } catch (error) {
        console.error('❌ Error loading products:', error);
        showNotification('Failed to load products', 'error');
        currentProducts = [];
        renderProducts([]);
    }
}

// Render products to the page
function renderProducts(products) {
    const container = document.getElementById('productsContainer');
    if (!container) return;
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">
                <i class="fas fa-box-open" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p style="font-size: 1.1rem;">No products found</p>
                <p style="font-size: 0.9rem;">Try adjusting your filters or add a new product</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => createProductCard(product)).join('');
    
    // Attach event listeners to edit and delete buttons
    attachProductActionListeners();
}

// Create product card HTML
function createProductCard(product) {
    const location = allLocations.find(loc => loc.id === product.location_id);
    const locationName = location ? location.name : 'Unknown Location';
    
    // Calculate stock status
    let stockStatus = 'in-stock';
    let stockText = 'In Stock';
    if (product.quantity === 0) {
        stockStatus = 'out-of-stock';
        stockText = 'Out of Stock';
    } else if (product.quantity <= (product.min_stock_level || 10)) {
        stockStatus = 'low-stock';
        stockText = 'Low Stock';
    }
    
    return `
        <div class="product-card" data-product-id="${product.id}">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}">
                <span class="product-badge ${product.category.toLowerCase().replace(/\s+/g, '-')}">${product.category}</span>
            </div>
            <div class="product-info">
                <div class="product-header">
                    <h3 class="product-name">${product.name}</h3>
                    <span class="product-sku">SKU: ${product.sku}</span>
                </div>
                <div class="product-location">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${locationName}</span>
                </div>
                <div class="product-details">
                    <div class="detail-item">
                        <span class="detail-label">Price:</span>
                        <span class="detail-value">₦${parseFloat(product.price).toLocaleString()}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Volume:</span>
                        <span class="detail-value">${product.liters || 0}L</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Stock:</span>
                        <span class="detail-value stock-${stockStatus}">${product.quantity}</span>
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn-edit" data-product-id="${product.id}" title="Edit Product">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn-delete" data-product-id="${product.id}" title="Delete Product">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Attach event listeners to product action buttons
function attachProductActionListeners() {
    // Edit buttons
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            const productId = parseInt(btn.dataset.productId);
            await handleEditProduct(productId);
        });
    });
    
    // Delete buttons
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            const productId = parseInt(btn.dataset.productId);
            await handleDeleteProduct(productId);
        });
    });
}

// Handle edit product
async function handleEditProduct(productId) {
    try {
        const product = currentProducts.find(p => p.id === productId);
        if (!product) {
            showNotification('Product not found', 'error');
            return;
        }
        
        console.log('✏️ Editing product:', product);
        
        // Open modal and populate with product data
        openEditModal(product);
    } catch (error) {
        console.error('❌ Error editing product:', error);
        showNotification('Failed to edit product', 'error');
    }
}

// Handle delete product
async function handleDeleteProduct(productId) {
    const product = currentProducts.find(p => p.id === productId);
    if (!product) {
        showNotification('Product not found', 'error');
        return;
    }
    
    const confirmDelete = confirm(
        `Are you sure you want to delete "${product.name}"?\n\n` +
        `This will remove the product from ${allLocations.find(l => l.id === product.location_id)?.name || 'this location'}.\n\n` +
        `This action cannot be undone.`
    );
    
    if (!confirmDelete) return;
    
    try {
        console.log('🗑️ Deleting product:', productId);
        await ProductsAPI.delete(productId);
        
        showNotification('Product deleted successfully!', 'success');
        
        // Reload products
        await loadProducts(getCurrentFilters());
    } catch (error) {
        console.error('❌ Error deleting product:', error);
        showNotification(error.message || 'Failed to delete product', 'error');
    }
}

// Open edit modal with product data
function openEditModal(product) {
    const modal = document.getElementById('productModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('productForm');
    
    if (!modal || !form) {
        console.error('Modal or form not found');
        return;
    }
    
    // Set modal title
    modalTitle.innerHTML = '<i class="fas fa-edit"></i> Edit Product';
    
    // Populate form fields
    document.getElementById('itemName').value = product.name;
    document.getElementById('itemSKU').value = product.sku;
    document.getElementById('itemSKU').disabled = true; // Can't change SKU
    document.getElementById('itemCategory').value = product.category;
    document.getElementById('itemPrice').value = product.price;
    document.getElementById('itemLiters').value = product.liters || 0;
    document.getElementById('itemQuantity').value = product.quantity;
    document.getElementById('itemMinStock').value = product.min_stock_level || 5;
    document.getElementById('itemImage').value = product.image || '';
    
    // Store product ID in form for update
    form.dataset.editingProductId = product.id;
    form.dataset.locationId = product.location_id;
    
    // Show modal
    modal.classList.add('active');
}

// Get current filter values
function getCurrentFilters() {
    const filters = {};
    
    const locationFilter = document.getElementById('locationFilter');
    if (locationFilter && locationFilter.value) {
        filters.location_id = parseInt(locationFilter.value);
    }
    
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter && categoryFilter.value) {
        filters.category = categoryFilter.value;
    }
    
    const stockFilter = document.getElementById('stockFilter');
    if (stockFilter && stockFilter.value === 'low') {
        filters.low_stock = true;
    }
    
    return filters;
}

// Setup event listeners
function setupEventListeners() {
    // Filter change listeners
    const locationFilter = document.getElementById('locationFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const stockFilter = document.getElementById('stockFilter');
    
    if (locationFilter) {
        locationFilter.addEventListener('change', () => {
            loadProducts(getCurrentFilters());
        });
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', () => {
            loadProducts(getCurrentFilters());
        });
    }
    
    if (stockFilter) {
        stockFilter.addEventListener('change', () => {
            loadProducts(getCurrentFilters());
        });
    }
    
    // Add product button
    const addProductBtn = document.getElementById('addProductBtn');
    if (addProductBtn) {
        addProductBtn.addEventListener('click', () => {
            openAddProductModal();
        });
    }
    
    // Modal close buttons
    const closeModal = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');
    const modal = document.getElementById('productModal');
    
    if (closeModal) {
        closeModal.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }
    
    // Form submission
    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', handleFormSubmit);
    }
}

// Open add product modal
function openAddProductModal() {
    const modal = document.getElementById('productModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('productForm');
    
    if (!modal || !form) return;
    
    // Set modal title
    modalTitle.innerHTML = '<i class="fas fa-box"></i> Add New Product';
    
    // Reset form
    form.reset();
    document.getElementById('itemSKU').disabled = false; // Enable SKU for new products
    delete form.dataset.editingProductId;
    delete form.dataset.locationId;
    
    // Show modal
    modal.classList.add('active');
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const isEditing = !!form.dataset.editingProductId;
    
    // Disable button to prevent multiple submissions
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    }
    
    try {
        // Collect form data
        const productData = {
            name: document.getElementById('itemName').value.trim(),
            category: document.getElementById('itemCategory').value,
            price: parseFloat(document.getElementById('itemPrice').value),
            liters: parseFloat(document.getElementById('itemLiters').value) || 0,
            quantity: parseInt(document.getElementById('itemQuantity').value),
            min_stock_level: parseInt(document.getElementById('itemMinStock').value) || 5,
            image: document.getElementById('itemImage').value.trim() || null
        };
        
        // Only include SKU for new products, not edits (to avoid "SKU already exists" error)
        if (!isEditing) {
            productData.sku = document.getElementById('itemSKU').value.trim();
        }
        
        // For editing, include location_id
        if (isEditing) {
            productData.location_id = parseInt(form.dataset.locationId);
        } else {
            // For new products, need to select a location
            alert('Please select a location for the new product');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Product';
            }
            return;
        }
        
        if (isEditing) {
            console.log('📝 Updating product:', form.dataset.editingProductId);
            await ProductsAPI.update(parseInt(form.dataset.editingProductId), productData);
            showNotification('Product updated successfully! Price updated across all locations.', 'success');
        } else {
            console.log('➕ Creating product');
            await ProductsAPI.create(productData);
            showNotification('Product created successfully!', 'success');
        }
        
        // Close modal
        document.getElementById('productModal').classList.remove('active');
        
        // Reload products
        await loadProducts(getCurrentFilters());
        
    } catch (error) {
        console.error('❌ Error saving product:', error);
        showNotification(error.message || 'Failed to save product', 'error');
    } finally {
        // Re-enable button
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Product';
        }
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Simple alert fallback - no recursion
    console.log(`[${type.toUpperCase()}] ${message}`);
    
    // Try to use global notification if available
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        // Show a simple visual notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            z-index: 10000;
            font-size: 0.9rem;
            max-width: 400px;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}
