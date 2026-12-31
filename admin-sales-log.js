// Admin Sales Log JavaScript
let allSales = [];
let filteredSales = [];
let locations = [];
let users = [];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    console.log('📊 Sales Log Initialized');
    
    // Check authentication
    requireAuth(['admin']);
    
    await loadLocations();
    await loadUsers();
    await loadSalesData();
    
    setupEventListeners();
});

// Load locations for filter
async function loadLocations() {
    try {
        locations = await LocationsAPI.getAll();
        populateLocationFilter();
    } catch (error) {
        console.error('Error loading locations:', error);
    }
}

function populateLocationFilter() {
    const select = document.getElementById('filterLocation');
    locations.forEach(loc => {
        const option = document.createElement('option');
        option.value = loc.id;
        option.textContent = loc.name;
        select.appendChild(option);
    });
}

// Load users for displaying names
async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}/users/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (response.ok) {
            users = await response.json();
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// Load all sales data
async function loadSalesData() {
    try {
        console.log('📡 Fetching sales data...');
        const startTime = performance.now();
        
        allSales = await SalesAPI.getAll();
        filteredSales = [...allSales];
        
        const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ Loaded ${allSales.length} sales in ${elapsed}s`);
        
        renderSalesTable();
        updateStats();
        
    } catch (error) {
        console.error('Error loading sales:', error);
        showNotification('Failed to load sales data', 'error');
        document.getElementById('salesTableBody').innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 2rem; color: var(--danger);">
                    <i class="fas fa-exclamation-triangle" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
                    <div>Failed to load sales data</div>
                </td>
            </tr>
        `;
    }
}

// Render sales table
function renderSalesTable() {
    const tbody = document.getElementById('salesTableBody');
    
    if (filteredSales.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <i class="fas fa-inbox" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                    No sales found for selected filters
                </td>
            </tr>
        `;
        return;
    }
    
    // Sort by date descending (most recent first)
    const sortedSales = [...filteredSales].sort((a, b) => new Date(b.sale_date) - new Date(a.sale_date));
    
    tbody.innerHTML = sortedSales.map(sale => {
        const location = locations.find(l => l.id === sale.location_id);
        const locationName = location ? location.name : 'Unknown';
        
        const saleDate = new Date(sale.sale_date);
        const dateStr = saleDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const timeStr = saleDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        
        const paymentBadge = getPaymentBadge(sale.payment_method);
        
        return `
            <tr>
                <td>
                    <div style="font-weight: 600;">${dateStr}</div>
                    <div style="font-size: 0.85em; color: var(--text-secondary);">${timeStr}</div>
                </td>
                <td><strong>${sale.invoice_number}</strong></td>
                <td>${locationName}</td>
                <td>${sale.product_name}</td>
                <td>${sale.customer_name || '-'}</td>
                <td>${paymentBadge}</td>
                <td><strong>${sale.quantity}</strong></td>
                <td>₦${parseFloat(sale.unit_price).toLocaleString('en-NG', {minimumFractionDigits: 2})}</td>
                <td><strong style="color: var(--success);">₦${parseFloat(sale.total_amount).toLocaleString('en-NG', {minimumFractionDigits: 2})}</strong></td>
                <td>${getUserName(sale.sold_by)}</td>
            </tr>
        `;
    }).join('');
    
    // Update badge
    document.getElementById('salesCountBadge').textContent = `${filteredSales.length} sales`;
}

function getUserName(userId) {
    if (!userId) return '-';
    const user = users.find(u => u.id === userId);
    return user ? user.name : `User #${userId}`;
}

function getPaymentBadge(method) {
    const badges = {
        'cash': '<span class="badge badge-success">💵 Cash</span>',
        'transfer': '<span class="badge badge-info">🏦 Transfer</span>',
        'card': '<span class="badge badge-warning">💳 Card</span>'
    };
    return badges[method] || method;
}

// Update summary statistics
function updateStats() {
    const totalSales = filteredSales.length;
    const totalRevenue = filteredSales.reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);
    const totalItems = filteredSales.reduce((sum, s) => sum + parseInt(s.quantity || 0), 0);
    const avgSale = totalSales > 0 ? totalRevenue / totalSales : 0;
    
    document.getElementById('totalSalesCount').textContent = totalSales.toLocaleString();
    document.getElementById('totalRevenue').textContent = `₦${totalRevenue.toLocaleString('en-NG', {minimumFractionDigits: 2})}`;
    document.getElementById('totalItemsSold').textContent = totalItems.toLocaleString();
    document.getElementById('avgSaleValue').textContent = `₦${avgSale.toLocaleString('en-NG', {minimumFractionDigits: 2})}`;
}

// Setup event listeners
function setupEventListeners() {
    // Apply filters button
    document.getElementById('applyFiltersBtn').addEventListener('click', applyFilters);
    
    // Reset filters button
    document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);
    
    // Date picker change
    document.getElementById('filterDate').addEventListener('change', () => {
        applyFilters();
    });
    
    // Location filter change
    document.getElementById('filterLocation').addEventListener('change', () => {
        applyFilters();
    });
    
    // Export button
    document.getElementById('exportSalesBtn').addEventListener('click', exportToExcel);
}

// Quick date selection
function selectDate(period) {
    const dateInput = document.getElementById('filterDate');
    const today = new Date();
    
    switch(period) {
        case 'today':
            dateInput.value = today.toISOString().split('T')[0];
            break;
        case 'yesterday':
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            dateInput.value = yesterday.toISOString().split('T')[0];
            break;
        case 'thisWeek':
            // Not setting specific date, will filter in applyFilters
            dateInput.value = '';
            break;
        case 'lastWeek':
            dateInput.value = '';
            break;
        case 'thisMonth':
            dateInput.value = '';
            break;
        case 'lastMonth':
            dateInput.value = '';
            break;
    }
    
    applyFilters(period);
}

// Apply filters
function applyFilters(quickPeriod = null) {
    filteredSales = [...allSales];
    
    // Location filter
    const locationId = document.getElementById('filterLocation').value;
    if (locationId) {
        filteredSales = filteredSales.filter(s => s.location_id == locationId);
    }
    
    // Date filter
    const selectedDate = document.getElementById('filterDate').value;
    
    if (quickPeriod) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        switch(quickPeriod) {
            case 'today':
                filteredSales = filteredSales.filter(s => {
                    const saleDate = new Date(s.sale_date);
                    saleDate.setHours(0, 0, 0, 0);
                    return saleDate.getTime() === today.getTime();
                });
                break;
            case 'yesterday':
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);
                filteredSales = filteredSales.filter(s => {
                    const saleDate = new Date(s.sale_date);
                    saleDate.setHours(0, 0, 0, 0);
                    return saleDate.getTime() === yesterday.getTime();
                });
                break;
            case 'thisWeek':
                const startOfWeek = new Date(today);
                startOfWeek.setDate(today.getDate() - today.getDay());
                filteredSales = filteredSales.filter(s => new Date(s.sale_date) >= startOfWeek);
                break;
            case 'lastWeek':
                const startOfLastWeek = new Date(today);
                startOfLastWeek.setDate(today.getDate() - today.getDay() - 7);
                const endOfLastWeek = new Date(startOfLastWeek);
                endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
                filteredSales = filteredSales.filter(s => {
                    const saleDate = new Date(s.sale_date);
                    return saleDate >= startOfLastWeek && saleDate <= endOfLastWeek;
                });
                break;
            case 'thisMonth':
                const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                filteredSales = filteredSales.filter(s => new Date(s.sale_date) >= startOfMonth);
                break;
            case 'lastMonth':
                const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                filteredSales = filteredSales.filter(s => {
                    const saleDate = new Date(s.sale_date);
                    return saleDate >= startOfLastMonth && saleDate <= endOfLastMonth;
                });
                break;
        }
    } else if (selectedDate) {
        // Specific date selected
        filteredSales = filteredSales.filter(s => {
            const saleDate = new Date(s.sale_date).toISOString().split('T')[0];
            return saleDate === selectedDate;
        });
    }
    
    renderSalesTable();
    updateStats();
    showNotification(`Showing ${filteredSales.length} sales`, 'info');
}

// Reset filters
function resetFilters() {
    document.getElementById('filterLocation').value = '';
    document.getElementById('filterDate').value = '';
    
    filteredSales = [...allSales];
    renderSalesTable();
    updateStats();
    showNotification('Filters reset', 'info');
}

// Export to Excel
function exportToExcel() {
    if (filteredSales.length === 0) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    // Prepare data
    const data = filteredSales.map(sale => {
        const location = locations.find(l => l.id === sale.location_id);
        return {
            'Date': new Date(sale.sale_date).toLocaleString(),
            'Invoice': sale.invoice_number,
            'Location': location ? location.name : 'Unknown',
            'Product': sale.product_name,
            'Customer': sale.customer_name || '-',
            'Payment Method': sale.payment_method,
            'Quantity': sale.quantity,
            'Unit Price': sale.unit_price,
            'Total Amount': sale.total_amount,
            'Sold By': getUserName(sale.sold_by)
        };
    });
    
    // Convert to CSV
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => {
            const value = row[header];
            const escapedValue = String(value).replace(/"/g, '""');
            return escapedValue.includes(',') ? `"${escapedValue}"` : escapedValue;
        }).join(','))
    ].join('\n');
    
    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const timestamp = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_log_${timestamp}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification(`Exported ${data.length} sales to Excel`, 'success');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: var(--${type === 'error' ? 'danger' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'primary'});
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    const icon = type === 'error' ? 'times-circle' : 
                 type === 'success' ? 'check-circle' : 
                 type === 'warning' ? 'exclamation-triangle' : 'info-circle';
    
    notification.innerHTML = `
        <i class="fas fa-${icon}" style="margin-right: 0.5rem;"></i>
        ${message}
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Make selectDate global
window.selectDate = selectDate;
