// Check authentication
requireAuth(['worker', 'depot']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    loadUserInfo();
    await loadProducts();
    setupEventListeners();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userWarehouse').textContent = user.locationName;
    document.getElementById('topWarehouse').textContent = user.locationName;
}

async function loadProducts() {
    const allProducts = await getProducts();
    const products = allProducts.filter(p => p.location_id === userLocation);
    
    // Update products count
    document.getElementById('productsCount').textContent = products.length;
    
    // Update low stock count (if element exists)
    const lowStockEl = document.getElementById('lowStockCount');
    if (lowStockEl) {
        const lowStockCount = products.filter(p => p.quantity <= (p.reorder_level || 10)).length;
        lowStockEl.textContent = lowStockCount;
    }
    
    // Update total value (if element exists)
    const totalValueEl = document.getElementById('totalValue');
    if (totalValueEl) {
        const totalValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
        totalValueEl.textContent = formatCurrency(totalValue);
    }
    
    // Render products
    renderProducts(products);
}

function getStockStatus(product) {
    const reorderLevel = product.reorder_level || 10;
    if (product.quantity === 0) {
        return { text: 'Out of Stock', class: 'danger' };
    } else if (product.quantity <= reorderLevel) {
        return { text: 'Low Stock', class: 'warning' };
    } else {
        return { text: 'In Stock', class: 'success' };
    }
}

function setupEventListeners() {
    // Search (optional - might not exist on all pages)
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        searchInput.addEventListener('input', searchProducts);
    }
    
    // Note: Logout button uses inline onclick handler in HTML
}

async function searchProducts() {
    const searchInput = document.getElementById('globalSearch');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    
    const allProducts = await getProducts();
    let products = allProducts.filter(p => p.location_id === userLocation);
    
    // Apply search filter
    if (searchTerm) {
        products = products.filter(p => 
            p.name.toLowerCase().includes(searchTerm) ||
            p.sku.toLowerCase().includes(searchTerm) ||
            p.category.toLowerCase().includes(searchTerm)
        );
    }
    
    // Re-render products
    renderProducts(products);
}

function renderProducts(products) {
    const container = document.getElementById('productsContainer');
    
    // Update products count
    document.getElementById('productsCount').textContent = products.length;
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-tertiary);">
                <i class="fas fa-box-open" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p>No products found.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => {
        const stockStatus = getStockStatus(product);
        return `
            <div class="product-card" style="background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 6px; overflow: hidden; transition: var(--transition); cursor: pointer;">
                <div class="product-image" style="width: 100%; height: 100px; overflow: hidden; background: var(--bg-tertiary);">
                    <img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover; object-position: center 30%;">
                </div>
                <div style="padding: 0.5rem; background: var(--bg-secondary);">
                    <h4 style="margin: 0 0 0.25rem 0; font-size: 0.8rem; color: var(--text-primary); font-weight: 600; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${product.name}</h4>
                    <p style="margin: 0 0 0.2rem 0; font-size: 0.65rem; color: var(--text-secondary);">
                        <i class="fas fa-barcode" style="font-size: 0.6rem;"></i> ${product.sku}
                    </p>
                    <p style="margin: 0 0 0.3rem 0; font-size: 0.65rem; color: var(--text-secondary);">
                        <i class="fas fa-folder" style="font-size: 0.6rem;"></i> ${product.category}
                    </p>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.3rem; padding-top: 0.3rem; border-top: 1px solid var(--border);">
                        <div>
                            <p style="margin: 0; font-size: 0.55rem; color: var(--text-secondary); text-transform: uppercase;">Price</p>
                            <p style="margin: 0.1rem 0 0 0; font-size: 0.75rem; font-weight: 700; color: var(--primary);">₦${product.price.toLocaleString('en-NG')}</p>
                        </div>
                        <div style="text-align: right;">
                            <p style="margin: 0; font-size: 0.55rem; color: var(--text-secondary); text-transform: uppercase;">Stock</p>
                            <p style="margin: 0.1rem 0 0 0; font-size: 0.75rem; font-weight: 700; color: var(--text-primary);">${product.quantity}</p>
                        </div>
                    </div>
                    <div style="margin-top: 0.3rem;">
                        <span class="badge badge-${stockStatus.class}" style="display: inline-block; padding: 0.15rem 0.4rem; border-radius: 10px; font-size: 0.55rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px;">
                            ${stockStatus.text}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Add hover effect
    document.querySelectorAll('.product-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-4px)';
            this.style.boxShadow = 'var(--shadow-lg)';
            this.style.borderColor = 'var(--primary)';
        });
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
            this.style.borderColor = 'var(--border)';
        });
    });
}

function formatCurrency(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
