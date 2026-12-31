// Global variables
let user = null;
let userLocation = null;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔐 Worker Record Sale - Initialization');
    
    // Check authentication AFTER DOM is ready
    user = requireAuth(['worker', 'depot']);
    
    if (!user) {
        console.error('❌ Authentication failed');
        return; // requireAuth already redirected
    }
    
    userLocation = user?.locationId || user?.location_id;
    
    console.log('   User:', user?.username, '| Role:', user?.role);
    console.log('   Location ID:', userLocation);
    console.log('   Token exists:', !!localStorage.getItem('token'));
    
    // Check if user is properly authenticated
    if (!userLocation) {
        console.error('❌ No location ID found for user');
        alert('Authentication error. Please log in again.');
        window.location.href = 'index.html';
        return;
    }
    
    console.log('✅ Authentication check passed, loading page...');
    
    loadUserInfo();
    loadProducts();
    loadRecentSales();
    setupEventListeners();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userWarehouse').textContent = user.locationName || user.location_name;
    document.getElementById('topWarehouse').textContent = user.locationName || user.location_name;
}

async function loadProducts() {
    try {
        // Check token exists
        const token = localStorage.getItem('token');
        if (!token) {
            console.error('❌ No authentication token found');
            alert('Please log in to continue');
            window.location.href = 'index.html';
            return;
        }
        
        console.log('📡 Fetching products from inventory API...');
        
        // Fetch products with master product details from inventory API
        const response = await fetch(`${API_BASE_URL}/inventory/?location_id=${userLocation}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.status === 401) {
            console.error('❌ Authentication failed - please log in again');
            alert('Your session has expired. Please log in again.');
            localStorage.removeItem('token');
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
            return;
        }
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ API Error:', response.status, errorText);
            throw new Error(`Failed to load products: ${response.status}`);
        }
        
        const products = await response.json();
        console.log('✅ Products loaded:', products.length);
        
        const inStockProducts = products.filter(p => p.quantity > 0);
        
        const select = document.getElementById('productSelect');
        select.innerHTML = '<option value="">Select a product</option>';
        
        inStockProducts.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} - ${product.liters}L (Stock: ${product.quantity})`;
            option.dataset.price = product.price;
            option.dataset.quantity = product.quantity;
            option.dataset.name = product.name;
            option.dataset.oilType = product.oil_type || 'N/A';
            option.dataset.brand = product.brand || 'N/A';
            option.dataset.category = product.category || 'N/A';
            option.dataset.liters = product.liters || 'N/A';
            option.dataset.sku = product.sku || 'N/A';
            select.appendChild(option);
        });
        
        if (inStockProducts.length === 0) {
            select.innerHTML = '<option value="">No products available</option>';
            console.log('ℹ️ No products in stock at this location');
        }
    } catch (error) {
        console.error('❌ Error loading products:', error);
        alert('Failed to load products. Please try again or contact support.');
    }
}

function setupEventListeners() {
    // Product selection
    document.getElementById('productSelect').addEventListener('change', function() {
        const selectedOption = this.options[this.selectedIndex];
        
        if (selectedOption.value) {
            const price = parseFloat(selectedOption.dataset.price);
            const stock = parseInt(selectedOption.dataset.quantity);
            const oilType = selectedOption.dataset.oilType;
            const brand = selectedOption.dataset.brand;
            const category = selectedOption.dataset.category;
            const liters = selectedOption.dataset.liters;
            const sku = selectedOption.dataset.sku;
            
            // Show product details card
            document.getElementById('productDetailsCard').style.display = 'block';
            document.getElementById('productOilType').textContent = oilType;
            document.getElementById('productBrand').textContent = brand;
            document.getElementById('productCategory').textContent = category;
            document.getElementById('productLiters').textContent = liters + 'L';
            document.getElementById('productSKU').textContent = sku;
            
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
    
    // Get product details for summary
    const productSelect = document.getElementById('productSelect');
    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const liters = selectedOption.dataset.liters;
    const brand = selectedOption.dataset.brand;
    const oilType = selectedOption.dataset.oilType;
    
    // Enhanced product name with details
    const enhancedProductName = `${productName} (${brand}, ${oilType}, ${liters}L)`;
    
    document.getElementById('summaryProduct').textContent = enhancedProductName;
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
            inventory_id: product.id,  // This is the product_inventory.id (master_product + location)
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
    document.getElementById('productDetailsCard').style.display = 'none';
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

    tbody.innerHTML = sales.map(sale => {
        console.log('🔍 Rendering sale:', {
            invoice: sale.invoice_number,
            stock_before: sale.stock_before,
            stock_after: sale.stock_after
        });
        
        return `
        <tr>
            <td>${new Date(sale.sale_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
            <td>${sale.invoice_number}</td>
            <td>${sale.product_name}</td>
            <td>${sale.customer_name}</td>
            <td>${formatPaymentMethod(sale.payment_method)}</td>
            <td>${sale.quantity}</td>
            <td><span class="badge badge-info">${sale.stock_before || 'N/A'}</span></td>
            <td><span class="badge ${sale.stock_after < 10 ? 'badge-danger' : 'badge-success'}">${sale.stock_after !== null ? sale.stock_after : 'N/A'}</span></td>
            <td>${formatCurrency(sale.total_amount)}</td>
        </tr>
        `;
    }).join('');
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
