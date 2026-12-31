// Admin Audit Trail JavaScript
let allTransfers = [];
let filteredTransfers = [];
let locations = [];
let users = [];

// Load sidebar
fetch('admin-sidebar-standard.html')
    .then(response => response.text())
    .then(html => {
        document.getElementById('sidebar-container').innerHTML = html;
    });

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await loadLocations();
    await loadUsers();
    await loadAuditTrail();
    
    setupEventListeners();
});

async function loadLocations() {
    try {
        const response = await fetch(`${API_BASE_URL}/locations/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (response.ok) {
            locations = await response.json();
            populateLocationFilters();
        }
    } catch (error) {
        console.error('Error loading locations:', error);
    }
}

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

function populateLocationFilters() {
    const fromSelect = document.getElementById('filterFromLocation');
    const toSelect = document.getElementById('filterToLocation');
    
    locations.forEach(loc => {
        const option1 = new Option(loc.name, loc.id);
        const option2 = new Option(loc.name, loc.id);
        fromSelect.add(option1);
        toSelect.add(option2);
    });
}

async function loadAuditTrail() {
    try {
        const response = await fetch(`${API_BASE_URL}/transfers/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (response.ok) {
            allTransfers = await response.json();
            filteredTransfers = [...allTransfers];
            renderAuditTrail();
            updateStats();
        } else {
            showNotification('Failed to load audit trail', 'error');
        }
    } catch (error) {
        console.error('Error loading audit trail:', error);
        showNotification('Error loading audit trail', 'error');
    }
}

function renderAuditTrail() {
    const tbody = document.getElementById('auditTableBody');
    
    if (filteredTransfers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="14" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <i class="fas fa-inbox" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                    No transfers found
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = filteredTransfers.map(transfer => {
        const fromLocation = transfer.from_location_name || 'Unknown';
        const toLocation = transfer.to_location_name || 'Unknown';
        
        const initiatedBy = transfer.initiated_by_name || '-';
        const approvedBy = transfer.approved_by_name || '-';
        const receivedBy = transfer.received_by_name || '-';
        
        const statusBadge = getStatusBadge(transfer.status);
        const totalTime = calculateTotalTime(transfer);
        
        return `
            <tr>
                <td><strong>${transfer.transfer_number}</strong></td>
                <td>${transfer.product_name || 'N/A'}</td>
                <td>${fromLocation}</td>
                <td>${toLocation}</td>
                <td>${transfer.quantity} ${transfer.unit_type || 'units'}</td>
                <td>${statusBadge}</td>
                <td>
                    ${formatDateTime(transfer.created_at)}
                </td>
                <td>${initiatedBy}</td>
                <td>
                    ${transfer.approved_at ? formatDateTime(transfer.approved_at) : '-'}
                </td>
                <td>${approvedBy}</td>
                <td>
                    ${transfer.received_at ? formatDateTime(transfer.received_at) : '-'}
                </td>
                <td>${receivedBy}</td>
                <td>${totalTime}</td>
                <td>${transfer.notes || '-'}</td>
            </tr>
        `;
    }).join('');
}

function getUserName(userId) {
    // User names now come from the API response
    return '-';
}

function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge badge-warning"><i class="fas fa-clock"></i> Pending</span>',
        'approved': '<span class="badge badge-info"><i class="fas fa-check"></i> Approved</span>',
        'received': '<span class="badge badge-success"><i class="fas fa-check-circle"></i> Received</span>',
        'cancelled': '<span class="badge badge-danger"><i class="fas fa-times"></i> Cancelled</span>'
    };
    return badges[status] || status;
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const dateStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return `<div>${dateStr}</div><div style="font-size: 0.85em; color: var(--text-secondary);">${timeStr}</div>`;
}

function calculateTotalTime(transfer) {
    if (!transfer.created_at) return '-';
    
    const start = new Date(transfer.created_at);
    let end;
    
    if (transfer.received_at) {
        end = new Date(transfer.received_at);
    } else if (transfer.status === 'cancelled') {
        return 'Cancelled';
    } else {
        return 'In Progress';
    }
    
    const diffMs = end - start;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
        const hours = diffHours % 24;
        return `${diffDays}d ${hours}h`;
    }
    return `${diffHours}h`;
}

function updateStats() {
    const total = filteredTransfers.length;
    const completed = filteredTransfers.filter(t => t.status === 'received').length;
    const pending = filteredTransfers.filter(t => t.status === 'pending').length;
    
    document.getElementById('totalTransfers').textContent = total;
    document.getElementById('completedTransfers').textContent = completed;
    document.getElementById('pendingTransfers').textContent = pending;
    
    // Calculate average processing time for completed transfers
    const completedTransfers = filteredTransfers.filter(t => t.received_at);
    if (completedTransfers.length > 0) {
        const totalHours = completedTransfers.reduce((sum, t) => {
            const start = new Date(t.created_at);
            const end = new Date(t.received_at);
            return sum + (end - start) / (1000 * 60 * 60);
        }, 0);
        const avgHours = Math.round(totalHours / completedTransfers.length);
        const days = Math.floor(avgHours / 24);
        const hours = avgHours % 24;
        document.getElementById('avgProcessingTime').textContent = days > 0 ? `${days}d ${hours}h` : `${hours}h`;
    } else {
        document.getElementById('avgProcessingTime').textContent = '-';
    }
}

function setupEventListeners() {
    // Date range filter
    document.getElementById('filterDateRange').addEventListener('change', (e) => {
        document.getElementById('customDateGroup').style.display = 
            e.target.value === 'custom' ? 'block' : 'none';
    });
    
    // Apply filters
    document.getElementById('applyFiltersBtn').addEventListener('click', applyFilters);
    
    // Reset filters
    document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);
    
    // Export to Excel
    document.getElementById('exportExcelBtn').addEventListener('click', exportToExcel);
    
    // Global search
    document.getElementById('globalSearch').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        if (query) {
            filteredTransfers = allTransfers.filter(t => 
                t.transfer_number.toLowerCase().includes(query) ||
                (t.product_name && t.product_name.toLowerCase().includes(query)) ||
                (t.notes && t.notes.toLowerCase().includes(query))
            );
        } else {
            filteredTransfers = [...allTransfers];
        }
        renderAuditTrail();
        updateStats();
    });
}

function applyFilters() {
    filteredTransfers = [...allTransfers];
    
    // Status filter
    const status = document.getElementById('filterStatus').value;
    if (status) {
        filteredTransfers = filteredTransfers.filter(t => t.status === status);
    }
    
    // From location filter
    const fromLocation = document.getElementById('filterFromLocation').value;
    if (fromLocation) {
        filteredTransfers = filteredTransfers.filter(t => t.from_location_id == fromLocation);
    }
    
    // To location filter
    const toLocation = document.getElementById('filterToLocation').value;
    if (toLocation) {
        filteredTransfers = filteredTransfers.filter(t => t.to_location_id == toLocation);
    }
    
    // Date range filter
    const dateRange = document.getElementById('filterDateRange').value;
    if (dateRange !== 'all') {
        const now = new Date();
        let startDate;
        
        switch (dateRange) {
            case 'today':
                startDate = new Date(now.setHours(0, 0, 0, 0));
                break;
            case 'week':
                startDate = new Date(now.setDate(now.getDate() - 7));
                break;
            case 'month':
                startDate = new Date(now.setMonth(now.getMonth() - 1));
                break;
            case 'custom':
                const customStart = document.getElementById('startDate').value;
                const customEnd = document.getElementById('endDate').value;
                if (customStart) {
                    startDate = new Date(customStart);
                }
                if (customEnd) {
                    const endDate = new Date(customEnd);
                    endDate.setHours(23, 59, 59, 999);
                    filteredTransfers = filteredTransfers.filter(t => {
                        const created = new Date(t.created_at);
                        return created >= startDate && created <= endDate;
                    });
                    renderAuditTrail();
                    updateStats();
                    return;
                }
                break;
        }
        
        if (startDate) {
            filteredTransfers = filteredTransfers.filter(t => new Date(t.created_at) >= startDate);
        }
    }
    
    renderAuditTrail();
    updateStats();
    showNotification('Filters applied', 'success');
}

function resetFilters() {
    document.getElementById('filterStatus').value = '';
    document.getElementById('filterFromLocation').value = '';
    document.getElementById('filterToLocation').value = '';
    document.getElementById('filterDateRange').value = 'all';
    document.getElementById('customDateGroup').style.display = 'none';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    document.getElementById('globalSearch').value = '';
    
    filteredTransfers = [...allTransfers];
    renderAuditTrail();
    updateStats();
    showNotification('Filters reset', 'info');
}

function exportToExcel() {
    if (filteredTransfers.length === 0) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    // Prepare data for export
    const data = filteredTransfers.map(transfer => {
        const fromLocation = transfer.from_location_name || 'Unknown';
        const toLocation = transfer.to_location_name || 'Unknown';
        const initiatedBy = transfer.initiated_by_name || '-';
        const approvedBy = transfer.approved_by_name || '-';
        const receivedBy = transfer.received_by_name || '-';
        
        return {
            'Transfer Number': transfer.transfer_number,
            'Product': transfer.product_name || 'N/A',
            'SKU': transfer.product_sku || 'N/A',
            'From Location': fromLocation,
            'To Location': toLocation,
            'Quantity': transfer.quantity,
            'Unit Type': transfer.unit_type || 'units',
            'Status': transfer.status,
            'Requested Date': transfer.created_at ? new Date(transfer.created_at).toLocaleString() : '',
            'Requested By': initiatedBy,
            'Approved Date': transfer.approved_at ? new Date(transfer.approved_at).toLocaleString() : '',
            'Approved By': approvedBy,
            'Received Date': transfer.received_at ? new Date(transfer.received_at).toLocaleString() : '',
            'Received By': receivedBy,
            'Processing Time': calculateTotalTime(transfer),
            'Notes': transfer.notes || ''
        };
    });
    
    // Convert to CSV
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => {
            const value = row[header];
            // Escape quotes and wrap in quotes if contains comma
            const escapedValue = String(value).replace(/"/g, '""');
            return escapedValue.includes(',') ? `"${escapedValue}"` : escapedValue;
        }).join(','))
    ].join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const timestamp = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `stock_transfers_audit_${timestamp}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification(`Exported ${data.length} transfers to Excel`, 'success');
}

function showNotification(message, type = 'info') {
    // Create notification element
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
