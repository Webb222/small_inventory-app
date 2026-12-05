// Check authentication
requireAuth(['worker']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadProducts();
    loadRecentAdditions();
    setupEventListeners();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('locationName').textContent = getLocations().find(l => l.id === userLocation)?.name || 'Unknown';
}

function loadProducts() {
    const products = getProducts().filter(p => p.locationId === userLocation);
    const select = document.getElementById('productSelect');
    
    select.innerHTML = '<option value="">Select a product</option>';
    
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = product.name;
        option.dataset.currentStock = product.quantity;
        select.appendChild(option);
    });
}

function setupEventListeners() {
    // Product selection change
    document.getElementById('productSelect').addEventListener('change', function() {
        const selectedOption = this.options[this.selectedIndex];
        if (selectedOption.value) {
            document.getElementById('currentStock').value = selectedOption.dataset.currentStock;
        } else {
            document.getElementById('currentStock').value = '';
        }
        updateNewStock();
    });

    // Quantity input change
    document.getElementById('quantityToAdd').addEventListener('input', updateNewStock);

    // Form submit
    document.getElementById('addStockForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addStock();
    });

    // Reset button
    document.getElementById('resetBtn').addEventListener('click', function() {
        document.getElementById('addStockForm').reset();
        document.getElementById('currentStock').value = '';
        document.getElementById('newStock').value = '';
    });

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', function(e) {
        e.preventDefault();
        logout();
    });
}

function updateNewStock() {
    const currentStock = parseInt(document.getElementById('currentStock').value) || 0;
    const quantityToAdd = parseInt(document.getElementById('quantityToAdd').value) || 0;
    
    if (quantityToAdd > 0) {
        document.getElementById('newStock').value = currentStock + quantityToAdd;
    } else {
        document.getElementById('newStock').value = '';
    }
}

function addStock() {
    const productId = document.getElementById('productSelect').value;
    const quantityToAdd = parseInt(document.getElementById('quantityToAdd').value);
    const reason = document.getElementById('reason').value;
    const notes = document.getElementById('notes').value;
    
    if (!productId || quantityToAdd <= 0) {
        alert('Please select a product and enter a valid quantity');
        return;
    }

    // Get products
    const products = getProducts();
    const product = products.find(p => p.id === productId);
    
    if (!product) {
        alert('Product not found');
        return;
    }

    // Store old quantity
    const oldQuantity = product.quantity;
    
    // Update product quantity
    product.quantity += quantityToAdd;
    saveProducts(products);

    // Log activity
    const logs = getActivityLogs();
    logs.push({
        id: 'LOG-' + Date.now(),
        type: 'stock_addition',
        action: `Added ${quantityToAdd} units to ${product.name}`,
        details: `Stock updated from ${oldQuantity} to ${product.quantity}. Reason: ${reason}`,
        user: user.username,
        locationId: userLocation,
        timestamp: new Date().toISOString()
    });
    saveActivityLogs(logs);

    // Show success message
    alert(`Stock added successfully!\nProduct: ${product.name}\nAdded: ${quantityToAdd} units\nNew Stock: ${product.quantity}`);

    // Reset form and reload
    document.getElementById('addStockForm').reset();
    document.getElementById('currentStock').value = '';
    document.getElementById('newStock').value = '';
    loadProducts();
    loadRecentAdditions();
}

function loadRecentAdditions() {
    const logs = getActivityLogs()
        .filter(log => log.type === 'stock_addition' && log.locationId === userLocation)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10);

    const tbody = document.getElementById('recentAdditionsTable');
    
    if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="no-data">No recent stock additions</td></tr>';
        return;
    }

    tbody.innerHTML = logs.map(log => `
        <tr>
            <td>${formatDate(log.timestamp)}</td>
            <td>${log.action}</td>
            <td>${log.user}</td>
            <td>${log.details}</td>
        </tr>
    `).join('');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
