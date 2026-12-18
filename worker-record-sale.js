// Check authentication
requireAuth(['worker', 'depot']);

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
    document.getElementById('userWarehouse').textContent = user.locationName;
    document.getElementById('topWarehouse').textContent = user.locationName;
}

async function loadProducts() {
    const allProducts = await getProducts();
    const products = allProducts.filter(p => p.location_id === userLocation && p.quantity > 0);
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

    // Payment method change
    document.getElementById('paymentMethod').addEventListener('change', function() {
        // Update summary if it's already showing
        if (document.getElementById('saleSummary').style.display === 'block') {
            const paymentMethod = this.value;
            document.getElementById('summaryPayment').textContent = formatPaymentMethod(paymentMethod);
        }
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

    // Note: Logout button uses inline onclick handler in HTML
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
    const paymentMethod = document.getElementById('paymentMethod').value;
    const stockAfter = stockBefore - quantity;
    
    document.getElementById('summaryProduct').textContent = productName;
    document.getElementById('summaryCustomer').textContent = customerName;
    document.getElementById('summaryPayment').textContent = formatPaymentMethod(paymentMethod);
    document.getElementById('summaryQuantity').textContent = quantity;
    document.getElementById('summaryStockBefore').textContent = stockBefore;
    document.getElementById('summaryStockAfter').textContent = stockAfter;
    document.getElementById('summaryTotal').textContent = formatCurrency(total);
    
    document.getElementById('saleSummary').style.display = 'block';
}

async function recordSale() {
    const productSelect = document.getElementById('productSelect');
    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const productId = selectedOption.value;
    const quantity = parseInt(document.getElementById('quantity').value);
    const customerName = document.getElementById('customerName').value || 'Walk-in Customer';
    const paymentMethod = document.getElementById('paymentMethod').value;
    const notes = document.getElementById('notes').value;
    
    if (!productId || quantity <= 0) {
        alert('Please select a product and enter a valid quantity');
        return;
    }

    if (!paymentMethod) {
        alert('Please select a payment method');
        return;
    }

    // Get the Complete Sale button and disable it
    const completeButton = document.querySelector('.btn-primary');
    const originalText = completeButton.innerHTML;
    completeButton.disabled = true;
    completeButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    completeButton.style.opacity = '0.6';
    completeButton.style.cursor = 'not-allowed';

    try {
        // Get product details - compare as strings to handle both string and number IDs
        const products = await getProducts();
        const product = products.find(p => String(p.id) === String(productId));
        
        if (!product) {
            alert('Product not found');
            return;
        }

        if (quantity > product.quantity) {
            alert(`Only ${product.quantity} units available in stock!`);
            return;
        }

        // Calculate values
        const totalAmount = product.price * quantity;
        
        // Generate invoice number
        const invoiceNumber = 'INV-' + Date.now();
        
        // Create sale object
        const saleData = {
            invoice_number: invoiceNumber,
            product_id: product.id,
            product_name: product.name,
            customer_name: customerName,
            quantity: quantity,
            unit_price: product.price,
            total_amount: totalAmount,
            payment_method: paymentMethod,
            location_id: userLocation,
            notes: notes || null
        };
        
        // Save sale to database
        const savedSale = await window.SalesAPI.create(saleData);

        // Log activity
        await addActivityLog('sale', `Sale recorded: ${product.name} x${quantity} - ₦${totalAmount.toLocaleString()} (${paymentMethod})`);

        // Show success message with payment method
        const paymentEmoji = paymentMethod === 'cash' ? '💵' : paymentMethod === 'transfer' ? '🏦' : '💳';
        alert(`✅ Sale recorded successfully!\n\nInvoice: ${invoiceNumber}\nProduct: ${product.name}\nQuantity: ${quantity}\nTotal: ₦${totalAmount.toLocaleString()}\nPayment: ${paymentEmoji} ${paymentMethod.toUpperCase()}`);

        // Reset form and reload
        document.getElementById('saleForm').reset();
        clearFormFields();
        await loadProducts();
        await loadRecentSales();
        
    } catch (error) {
        console.error('❌ Failed to record sale:', error);
        alert('Failed to record sale. Please try again.\n\n' + error.message);
    } finally {
        // Re-enable button
        completeButton.disabled = false;
        completeButton.innerHTML = originalText;
        completeButton.style.opacity = '1';
        completeButton.style.cursor = 'pointer';
    }
}

function clearFormFields() {
    document.getElementById('availableStock').value = '';
    document.getElementById('unitPrice').value = '';
    document.getElementById('totalAmount').value = '';
    document.getElementById('saleSummary').style.display = 'none';
}

async function loadRecentSales() {
    const today = new Date().toISOString().split('T')[0];
    const allSales = await getSales(); // Now async
    const sales = allSales
        .filter(s => s.location_id === userLocation && s.sale_date && s.sale_date.startsWith(today))
        .sort((a, b) => new Date(b.sale_date) - new Date(a.sale_date))
        .slice(0, 10);

    const tbody = document.getElementById('recentSalesTable');
    
    if (sales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No sales recorded today</td></tr>';
        return;
    }

    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${new Date(sale.sale_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
            <td>${sale.invoice_number}</td>
            <td>${sale.product_name}</td>
            <td>${sale.customer_name}</td>
            <td>${formatPaymentMethod(sale.payment_method)}</td>
            <td>${sale.quantity}</td>
            <td>${formatCurrency(sale.total_amount)}</td>
        </tr>
    `).join('');
}

function formatPaymentMethod(method) {
    if (!method) return 'N/A';
    
    const paymentMap = {
        'cash': '💵 Cash',
        'transfer': '🏦 Transfer',
        'card': '💳 Card'
    };
    
    return paymentMap[method.toLowerCase()] || method;
}

function formatCurrency(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
