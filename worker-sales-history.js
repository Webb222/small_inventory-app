// Check authentication
requireAuth(['worker', 'depot']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

let allSales = [];
let filteredSales = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    loadUserInfo();
    await loadAllSales();
    await loadProductFilter();
    setupEventListeners();
    displaySales();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userWarehouse').textContent = user.locationName;
    document.getElementById('topWarehouse').textContent = user.locationName;
}

async function loadAllSales() {
    const sales = await getSales();
    allSales = sales
        .filter(s => s.location_id === userLocation)
        .sort((a, b) => new Date(b.sale_date) - new Date(a.sale_date));
    
    filteredSales = [...allSales];
}

async function loadProductFilter() {
    const products = await getProducts();
    const locationProducts = products.filter(p => p.location_id === userLocation);
    const select = document.getElementById('filterProduct');
    
    select.innerHTML = '<option value="">All Products</option>';
    
    locationProducts.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = product.name;
        select.appendChild(option);
    });
}

function setupEventListeners() {
    // Period filter change
    document.getElementById('filterPeriod').addEventListener('change', function() {
        const customGroup = document.getElementById('customDateGroup');
        if (this.value === 'custom') {
            customGroup.style.display = 'block';
        } else {
            customGroup.style.display = 'none';
        }
    });

    // Apply filter button
    document.getElementById('applyFilterBtn').addEventListener('click', applyFilters);

    // Reset filter button
    document.getElementById('resetFilterBtn').addEventListener('click', resetFilters);

    // Export button
    document.getElementById('exportBtn').addEventListener('click', exportSales);

    // Note: Logout button uses inline onclick handler in HTML
}

function applyFilters() {
    const period = document.getElementById('filterPeriod').value;
    const productId = document.getElementById('filterProduct').value;
    
    // Start with all sales
    filteredSales = [...allSales];

    // Filter by period
    const now = new Date();
    switch (period) {
        case 'today':
            const today = now.toISOString().split('T')[0];
            filteredSales = filteredSales.filter(s => s.sale_date.startsWith(today));
            break;
        case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            filteredSales = filteredSales.filter(s => new Date(s.sale_date) >= weekAgo);
            break;
        case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            filteredSales = filteredSales.filter(s => new Date(s.sale_date) >= monthAgo);
            break;
        case 'custom':
            const startDate = document.getElementById('startDate').value;
            const endDate = document.getElementById('endDate').value;
            if (startDate && endDate) {
                filteredSales = filteredSales.filter(s => {
                    const saleDate = s.sale_date.split('T')[0];
                    return saleDate >= startDate && saleDate <= endDate;
                });
            }
            break;
    }

    // Filter by product
    if (productId) {
        filteredSales = filteredSales.filter(s => s.product_id === productId);
    }

    displaySales();
}

function resetFilters() {
    document.getElementById('filterPeriod').value = 'all';
    document.getElementById('filterProduct').value = '';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    document.getElementById('customDateGroup').style.display = 'none';
    
    filteredSales = [...allSales];
    displaySales();
}

function displaySales() {
    updateSummary();
    updateTable();
}

function updateSummary() {
    const totalSales = filteredSales.length;
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total_amount, 0);
    const totalItems = filteredSales.reduce((sum, sale) => sum + sale.quantity, 0);
    const avgSale = totalSales > 0 ? totalRevenue / totalSales : 0;

    document.getElementById('totalSalesCount').textContent = totalSales;
    document.getElementById('totalRevenue').textContent = formatCurrency(totalRevenue);
    document.getElementById('totalItemsSold').textContent = totalItems;
    document.getElementById('avgSaleValue').textContent = formatCurrency(avgSale);
}

function updateTable() {
    const tbody = document.getElementById('salesTable');
    
    if (filteredSales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" class="no-data">No sales found</td></tr>';
        return;
    }

    tbody.innerHTML = filteredSales.map(sale => `
        <tr>
            <td>${formatDate(sale.sale_date)}</td>
            <td>${sale.invoice_number}</td>
            <td>${sale.product_name}</td>
            <td>${sale.customer_name}</td>
            <td>${formatPaymentMethod(sale.payment_method)}</td>
            <td>${sale.quantity}</td>
            <td>${formatCurrency(sale.unit_price)}</td>
            <td>${formatCurrency(sale.total_amount)}</td>
            <td>${sale.stock_before || sale.stockBefore || '-'}</td>
            <td>${sale.stock_after || sale.stockAfter || '-'}</td>
            <td>${sale.sold_by || sale.soldBy || '-'}</td>
        </tr>
    `).join('');
}

function exportSales() {
    if (filteredSales.length === 0) {
        alert('No sales to export');
        return;
    }

    // Create CSV content
    const headers = ['Date', 'Invoice#', 'Product', 'Customer', 'Payment Method', 'Quantity', 'Unit Price', 'Total Amount', 'Stock Before', 'Stock After', 'Sold By'];
    const rows = filteredSales.map(sale => [
        formatDate(sale.sale_date),
        sale.invoice_number,
        sale.product_name,
        sale.customer_name,
        sale.payment_method || 'N/A',
        sale.quantity,
        sale.unit_price,
        sale.total_amount,
        sale.stock_before || sale.stockBefore || '-',
        sale.stock_after || sale.stockAfter || '-',
        sale.sold_by || sale.soldBy || '-'
    ]);

    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
        csvContent += row.map(cell => `"${cell}"`).join(',') + '\n';
    });

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-history-${userLocation}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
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
