// Check authentication
requireAuth(['worker']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadRecentProducts();
    setupEventListeners();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userWarehouse').textContent = user.locationName;
    document.getElementById('topWarehouse').textContent = user.locationName;
}

function setupEventListeners() {
    // Form submit
    document.getElementById('addStockForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addProduct();
    });

    // Reset button
    document.getElementById('resetBtn').addEventListener('click', function() {
        document.getElementById('addStockForm').reset();
    });

    // Note: Logout button uses inline onclick handler in HTML
}

function addProduct() {
    const productName = document.getElementById('productName').value.trim();
    const productSKU = document.getElementById('productSKU').value.trim();
    const productCategory = document.getElementById('productCategory').value;
    const productPrice = parseFloat(document.getElementById('productPrice').value);
    const productQuantity = parseInt(document.getElementById('productQuantity').value);
    const productMinStock = parseInt(document.getElementById('productMinStock').value);
    const productImage = document.getElementById('productImage').value.trim();
    
    if (!productName || !productSKU || !productCategory || isNaN(productPrice) || isNaN(productQuantity)) {
        alert('Please fill in all required fields correctly');
        return;
    }

    // Check if SKU already exists
    const products = getProducts();
    if (products.some(p => p.sku === productSKU)) {
        alert('A product with this SKU already exists!');
        return;
    }

    // Create new product
    const newProduct = {
        id: generateProductId(),
        name: productName,
        sku: productSKU,
        category: productCategory,
        price: productPrice,
        quantity: productQuantity,
        reorderLevel: productMinStock,
        image: productImage || 'https://via.placeholder.com/400x300?text=No+Image',
        locationId: userLocation,
        addedBy: user.name,
        dateAdded: new Date().toISOString()
    };

    // Save product
    products.push(newProduct);
    saveProducts(products);

    // Log activity
    const logs = getActivityLogs();
    logs.push({
        id: 'LOG-' + Date.now(),
        type: 'product_add',
        action: `Added new product: ${productName}`,
        details: `SKU: ${productSKU}, Quantity: ${productQuantity}, Price: ₦${productPrice.toLocaleString()}`,
        user: user.username,
        locationId: userLocation,
        timestamp: new Date().toISOString()
    });
    saveActivityLogs(logs);

    // Show success message
    alert(`Product added successfully!\n\nProduct: ${productName}\nSKU: ${productSKU}\nQuantity: ${productQuantity}\nPrice: ₦${productPrice.toLocaleString()}`);

    // Reset form and reload
    document.getElementById('addStockForm').reset();
    loadRecentProducts();
}

function loadRecentProducts() {
    const products = getProducts()
        .filter(p => p.locationId === userLocation)
        .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
        .slice(0, 10);

    const tbody = document.getElementById('recentProductsTable');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">No products added yet</td></tr>';
        return;
    }

    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.name}</td>
            <td>${product.sku}</td>
            <td>${product.category}</td>
            <td>₦${product.price.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</td>
            <td>${product.quantity}</td>
        </tr>
    `).join('');
}
