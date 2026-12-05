// Check authentication
requireAuth(['worker']);

const user = JSON.parse(localStorage.getItem('currentUser'));
const userLocation = user.locationId;

let allSales = [];
let filteredSales = [];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadAllSales();
    loadProductFilter();
    setupEventListeners();
    displaySales();
});

function loadUserInfo() {
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('locationName').textContent = getLocations().find(l => l.id === userLocation)?.name || 'Unknown';
}

function loadAllSales() {
    allSales = getSales()
        .filter(s => s.locationId === userLocation)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    filteredSales = [...allSales];
}

function loadProductFilter() {
    const products = getProducts().filter(p => p.locationId === userLocation);
    const select = document.getElementById('filterProduct');
    
    select.innerHTML = '<option value="">All Products</option>';
    
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = product.name;
        select.appendChild(option);
    });
}

function setupEventListeners() {
    // Period filter change
    document.getElementById('filterPeriod').addEventListener('change', function() {
        const customGroups = document.querySelectorAll('#customDateGroup, #customDateGroup2');
        if (this.value === 'custom') {
            customGroups.forEach(group => group.style.display = 'block');
        } else {
            customGroups.forEach(group => group.style.display = 'none');
        }
    });

    // Apply filter button
    document.getElementById('applyFilterBtn').addEventListener('click', applyFilters);

    // Reset filter button
    document.getElementById('resetFilterBtn').addEventListener('click', resetFilters);

    // Export button
    document.getElementById('exportBtn').addEventListener('click', exportSales);

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', function(e) {
        e.preventDefault();
        logout();
    });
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
            filteredSales = filteredSales.filter(s => s.date.startsWith(today));
            break;
        case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            filteredSales = filteredSales.filter(s => new Date(s.date) >= weekAgo);
            break;
        case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            filteredSales = filteredSales.filter(s => new Date(s.date) >= monthAgo);
            break;
        case 'custom':
            const startDate = document.getElementById('startDate').value;
            const endDate = document.getElementById('endDate').value;
            if (startDate && endDate) {
                filteredSales = filteredSales.filter(s => {
                    const saleDate = s.date.split('T')[0];
                    return saleDate >= startDate && saleDate <= endDate;
                });
            }
            break;
    }

    // Filter by product
    if (productId) {
        filteredSales = filteredSales.filter(s => s.productId === productId);
    }

    displaySales();
}

function resetFilters() {
    document.getElementById('filterPeriod').value = 'all';
    document.getElementById('filterProduct').value = '';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    document.querySelectorAll('#customDateGroup, #customDateGroup2').forEach(group => {
        group.style.display = 'none';
    });
    
    filteredSales = [...allSales];
    displaySales();
}

function displaySales() {
    updateSummary();
    updateTable();
}

function updateSummary() {
    const totalSales = filteredSales.length;
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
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
        tbody.innerHTML = '<tr><td colspan="10" class="no-data">No sales found</td></tr>';
        return;
    }

    tbody.innerHTML = filteredSales.map(sale => `
        <tr>
            <td>${formatDate(sale.date)}</td>
            <td>${sale.invoiceNumber}</td>
            <td>${sale.productName}</td>
            <td>${sale.customerName}</td>
            <td>${sale.quantity}</td>
            <td>${formatCurrency(sale.unitPrice)}</td>
            <td>${formatCurrency(sale.totalAmount)}</td>
            <td>${sale.stockBefore}</td>
            <td>${sale.stockAfter}</td>
            <td>${sale.soldBy}</td>
        </tr>
    `).join('');
}

function exportSales() {
    if (filteredSales.length === 0) {
        alert('No sales to export');
        return;
    }

    // Create CSV content
    const headers = ['Date', 'Invoice#', 'Product', 'Customer', 'Quantity', 'Unit Price', 'Total Amount', 'Stock Before', 'Stock After', 'Sold By'];
    const rows = filteredSales.map(sale => [
        formatDate(sale.date),
        sale.invoiceNumber,
        sale.productName,
        sale.customerName,
        sale.quantity,
        sale.unitPrice,
        sale.totalAmount,
        sale.stockBefore,
        sale.stockAfter,
        sale.soldBy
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

function formatCurrency(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
