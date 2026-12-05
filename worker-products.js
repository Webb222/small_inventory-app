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
    document.getElementById('userWarehouse').textContent = user.locationName;
    document.getElementById('topWarehouse').textContent = user.locationName;
}

function loadProducts() {
    const products = getProducts().filter(p => p.locationId === userLocation);
    
    // Update products count
    document.getElementById('productsCount').textContent = products.length;
    
    // Update low stock count (if element exists)
    const lowStockEl = document.getElementById('lowStockCount');
    if (lowStockEl) {
        const lowStockCount = products.filter(p => p.quantity <= p.reorderLevel).length;
        lowStockEl.textContent = lowStockCount;
    }
    
    // Update total value (if element exists)
    const totalValueEl = document.getElementById('totalValue');
    if (totalValueEl) {
        const totalValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
        totalValueEl.textContent = formatCurrency(totalValue);
    }
    
    // Load products grid
    const container = document.getElementById('productsContainer');
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-tertiary);">
                <i class="fas fa-box-open" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                <p>No products found. Add your first product!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => {
        const stockStatus = getStockStatus(product);
        return `
            <div class="product-card" style="background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; transition: var(--transition); cursor: pointer;">
                <div class="product-image" style="width: 100%; height: 120px; overflow: hidden; background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center; padding: 0.25rem;">
                    <img src="${product.image}" alt="${product.name}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
                </div>
                <div class="product-info" style="padding: 0.65rem;">
                    <h4 style="margin: 0 0 0.3rem 0; font-size: 0.85rem; color: var(--text-primary); font-weight: 600; line-height: 1.2;">${product.name}</h4>
                    <p style="margin: 0 0 0.25rem 0; font-size: 0.7rem; color: var(--text-secondary);">
                        <i class="fas fa-barcode" style="font-size: 0.65rem;"></i> ${product.sku}
                    </p>
                    <p style="margin: 0 0 0.4rem 0; font-size: 0.7rem; color: var(--text-secondary);">
                        <i class="fas fa-folder" style="font-size: 0.65rem;"></i> ${product.category}
                    </p>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.4rem; padding-top: 0.4rem; border-top: 1px solid var(--border);">
                        <div>
                            <p style="margin: 0; font-size: 0.6rem; color: var(--text-secondary); text-transform: uppercase;">Price</p>
                            <p style="margin: 0.15rem 0 0 0; font-size: 0.85rem; font-weight: 700; color: var(--primary);">₦${product.price.toLocaleString('en-NG')}</p>
                        </div>
                        <div style="text-align: right;">
                            <p style="margin: 0; font-size: 0.6rem; color: var(--text-secondary); text-transform: uppercase;">Stock</p>
                            <p style="margin: 0.15rem 0 0 0; font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">${product.quantity}</p>
                        </div>
                    </div>
                    <div style="margin-top: 0.4rem;">
                        <span class="badge badge-${stockStatus.class}" style="display: inline-block; padding: 0.2rem 0.5rem; border-radius: 12px; font-size: 0.6rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px;">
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
    // Search (optional - might not exist on all pages)
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        searchInput.addEventListener('input', filterProducts);
    }
    
    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', filterProducts);
    
    // Stock status filter
    document.getElementById('stockFilter').addEventListener('change', filterProducts);
    
    // Note: Logout button uses inline onclick handler in HTML
}

function filterProducts() {
    const searchInput = document.getElementById('globalSearch');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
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
