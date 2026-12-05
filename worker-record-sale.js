// Check authentication
requireAuth(['worker']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadProducts();
    loadRecentSales();
    setupEventListeners();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('locationName').textContent = getLocations().find(l => l.id === userLocation)?.name || 'Unknown';
}

function loadProducts() {
    const products = getProducts().filter(p => p.locationId === userLocation && p.quantity > 0);
    const select = document.getElementById('productSelect');
    
    select.innerHTML = '<option value="">Select a product</option>';
    
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = `${product.name} (Stock: ${product.quantity})`;
        option.dataset.price = product.price;
        option.dataset.quantity = product.quantity;
        select.appendChild(option);
    });
}

function setupEventListeners() {
    // Product selection
    document.getElementById('productSelect').addEventListener('change', function() {
        const selectedOption = this.options[this.selectedIndex];
        
        if (selectedOption.value) {
            const price = parseFloat(selectedOption.dataset.price);
            const stock = parseInt(selectedOption.dataset.quantity);
            
            document.getElementById('availableStock').value = stock;
            document.getElementById('unitPrice').value = formatCurrency(price);
            document.getElementById('quantity').max = stock;
            
            // Clear quantity and total
            document.getElementById('quantity').value = '';
            document.getElementById('totalAmount').value = '';
            document.getElementById('saleSummary').style.display = 'none';
        } else {
            clearFormFields();
        }
    });

    // Quantity change
    document.getElementById('quantity').addEventListener('input', function() {
        calculateTotal();
    });

    // Form submit
    document.getElementById('saleForm').addEventListener('submit', function(e) {
        e.preventDefault();
        recordSale();
    });

    // Reset button
    document.getElementById('resetBtn').addEventListener('click', function() {
        document.getElementById('saleForm').reset();
        clearFormFields();
    });

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', function(e) {
        e.preventDefault();
        logout();
    });
}

function calculateTotal() {
    const productSelect = document.getElementById('productSelect');
    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const quantity = parseInt(document.getElementById('quantity').value) || 0;
    
    if (!selectedOption.value || quantity === 0) {
        document.getElementById('totalAmount').value = '';
        document.getElementById('saleSummary').style.display = 'none';
        return;
    }

    const price = parseFloat(selectedOption.dataset.price);
    const availableStock = parseInt(selectedOption.dataset.quantity);
    
    // Check if quantity exceeds available stock
    if (quantity > availableStock) {
        alert(`Only ${availableStock} units available in stock!`);
        document.getElementById('quantity').value = availableStock;
        return;
    }

    const total = price * quantity;
    document.getElementById('totalAmount').value = formatCurrency(total);
    
    // Show summary
    showSaleSummary(selectedOption.textContent.split(' (Stock:')[0], quantity, price, availableStock, total);
}

function showSaleSummary(productName, quantity, unitPrice, stockBefore, total) {
    const customerName = document.getElementById('customerName').value || 'Walk-in Customer';
    const stockAfter = stockBefore - quantity;
    
    document.getElementById('summaryProduct').textContent = productName;
    document.getElementById('summaryCustomer').textContent = customerName;
    document.getElementById('summaryQuantity').textContent = quantity;
    document.getElementById('summaryStockBefore').textContent = stockBefore;
    document.getElementById('summaryStockAfter').textContent = stockAfter;
    document.getElementById('summaryTotal').textContent = formatCurrency(total);
    
    document.getElementById('saleSummary').style.display = 'block';
}

function recordSale() {
    const productSelect = document.getElementById('productSelect');
    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const productId = selectedOption.value;
    const quantity = parseInt(document.getElementById('quantity').value);
    const customerName = document.getElementById('customerName').value || 'Walk-in Customer';
    const notes = document.getElementById('notes').value;
    
    if (!productId || quantity <= 0) {
        alert('Please select a product and enter a valid quantity');
        return;
    }

    // Get product details
    const products = getProducts();
    const product = products.find(p => p.id === productId);
    
    if (!product) {
        alert('Product not found');
        return;
    }

    if (quantity > product.quantity) {
        alert(`Only ${product.quantity} units available in stock!`);
        return;
    }

    // Calculate values
    const stockBefore = product.quantity;
    const stockAfter = stockBefore - quantity;
    const totalAmount = product.price * quantity;
    
    // Update product quantity
    product.quantity = stockAfter;
    saveProducts(products);

    // Create sale record
    const sale = {
        id: 'SALE-' + Date.now(),
        invoiceNumber: 'INV-' + Date.now(),
        productId: product.id,
        productName: product.name,
        customerName: customerName,
        quantity: quantity,
        unitPrice: product.price,
        totalAmount: totalAmount,
        stockBefore: stockBefore,
        stockAfter: stockAfter,
        locationId: userLocation,
        soldBy: user.username,
        notes: notes,
        date: new Date().toISOString()
    };

    // Save sale
    const sales = getSales();
    sales.push(sale);
    saveSales(sales);

    // Log activity
    const logs = getActivityLogs();
    logs.push({
        id: 'LOG-' + Date.now(),
        type: 'sale',
        action: `Sale recorded: ${product.name} x${quantity}`,
        user: user.username,
        locationId: userLocation,
        timestamp: new Date().toISOString()
    });
    saveActivityLogs(logs);

    // Show success message
    alert(`Sale recorded successfully!\nInvoice: ${sale.invoiceNumber}\nTotal: ${formatCurrency(totalAmount)}`);

    // Reset form and reload
    document.getElementById('saleForm').reset();
    clearFormFields();
    loadProducts();
    loadRecentSales();
}

function clearFormFields() {
    document.getElementById('availableStock').value = '';
    document.getElementById('unitPrice').value = '';
    document.getElementById('totalAmount').value = '';
    document.getElementById('saleSummary').style.display = 'none';
}

function loadRecentSales() {
    const today = new Date().toISOString().split('T')[0];
    const sales = getSales()
        .filter(s => s.locationId === userLocation && s.date.startsWith(today))
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10);

    const tbody = document.getElementById('recentSalesTable');
    
    if (sales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="no-data">No sales recorded today</td></tr>';
        return;
    }

    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${new Date(sale.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
            <td>${sale.invoiceNumber}</td>
            <td>${sale.productName}</td>
            <td>${sale.customerName}</td>
            <td>${sale.quantity}</td>
            <td>${formatCurrency(sale.totalAmount)}</td>
        </tr>
    `).join('');
}

function formatCurrency(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
