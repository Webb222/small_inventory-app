// Admin Stock Transfers Audit Trail

let currentUser = null;
let allTransfers = [];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    currentUser = requireAuth(['admin']);
    if (!currentUser) return;
    
    // Load locations for filter
    await loadLocationFilter();
    
    // Load transfers
    await loadTransfers();
    
    // Setup event listeners
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
}

function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

// Load Location Filter
async function loadLocationFilter() {
    try {
        const response = await fetch('http://127.0.0.1:8000/locations');
        if (!response.ok) throw new Error('Failed to load locations');
        
        const locations = await response.json();
        const select = document.getElementById('locationFilter');
        
        // Filter out depot locations
        const retailLocations = locations.filter(loc => !loc.is_depot);
        
        retailLocations.forEach(location => {
            const option = document.createElement('option');
            option.value = location.id;
            option.textContent = location.name;
            select.appendChild(option);
        });
        
    } catch (error) {
        console.error('Failed to load locations:', error);
    }
}

// Load Transfers
async function loadTransfers() {
    try {
        const status = document.getElementById('statusFilter').value;
        const locationId = document.getElementById('locationFilter').value;
        const dateRange = document.getElementById('dateFilter').value;
        
        let url = 'http://127.0.0.1:8000/api/v1/transfers';
        const params = [];
        
        if (status) params.push(`status=${status}`);
        if (locationId) params.push(`location_id=${locationId}`);
        
        if (params.length > 0) {
            url += '?' + params.join('&');
        }
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load transfers');
        
        allTransfers = await response.json();
        
        // Apply date filter
        if (dateRange) {
            allTransfers = filterByDate(allTransfers, dateRange);
        }
        
        // Update stats
        updateStats(allTransfers);
        
        // Render table
        renderTransfersTable(allTransfers);
        
    } catch (error) {
        console.error('Failed to load transfers:', error);
        showNotification('Failed to load transfers', 'error');
    }
}

// Filter by Date
function filterByDate(transfers, range) {
    const now = new Date();
    const filtered = transfers.filter(t => {
        const transferDate = new Date(t.created_at);
        
        switch(range) {
            case 'today':
                return transferDate.toDateString() === now.toDateString();
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                return transferDate >= weekAgo;
            case 'month':
                return transferDate.getMonth() === now.getMonth() && 
                       transferDate.getFullYear() === now.getFullYear();
            case 'quarter':
                const quarter = Math.floor(now.getMonth() / 3);
                const transferQuarter = Math.floor(transferDate.getMonth() / 3);
                return transferQuarter === quarter && 
                       transferDate.getFullYear() === now.getFullYear();
            default:
                return true;
        }
    });
    
    return filtered;
}

// Update Stats
function updateStats(transfers) {
    document.getElementById('totalTransfers').textContent = transfers.length;
    document.getElementById('pendingTransfers').textContent = transfers.filter(t => t.status === 'pending').length;
    document.getElementById('approvedTransfers').textContent = transfers.filter(t => t.status === 'approved').length;
    
    // This month completed
    const now = new Date();
    const thisMonth = transfers.filter(t => {
        if (t.status !== 'received' || !t.received_at) return false;
        const date = new Date(t.received_at);
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;
    
    document.getElementById('monthlyTransfers').textContent = thisMonth;
}

// Render Transfers Table
function renderTransfersTable(transfers) {
    const tbody = document.getElementById('transfersTableBody');
    
    if (transfers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <i class="fas fa-inbox" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                    No transfers found
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = transfers.map(transfer => {
        const statusBadge = getStatusBadge(transfer.status);
        const timeline = getTimeline(transfer);
        
        return `
            <tr onclick="viewDetails(${transfer.id})" style="cursor: pointer;">
                <td><strong>${transfer.transfer_number}</strong></td>
                <td>${formatDate(transfer.created_at)}</td>
                <td>
                    <div>${transfer.product_name}</div>
                    <small style="color: var(--text-secondary);">${transfer.product_sku}</small>
                </td>
                <td>
                    <span style="color: var(--primary);">
                        <i class="fas fa-industry"></i> ${transfer.from_location_name}
                    </span>
                </td>
                <td>
                    <span style="color: var(--accent);">
                        <i class="fas fa-store"></i> ${transfer.to_location_name}
                    </span>
                </td>
                <td>
                    <div><strong>${transfer.quantity} cartons</strong></div>
                    <small style="color: var(--text-secondary);">${transfer.retail_units} units</small>
                </td>
                <td>${transfer.initiated_by_name || 'N/A'}</td>
                <td>${statusBadge}</td>
                <td>${timeline}</td>
                <td onclick="event.stopPropagation()">
                    <button class="btn btn-sm btn-secondary" onclick="viewDetails(${transfer.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Get Status Badge
function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge badge-warning">⏳ Pending</span>',
        'approved': '<span class="badge badge-success">📦 Packaged</span>',
        'received': '<span class="badge badge-info">✅ Completed</span>',
        'cancelled': '<span class="badge badge-danger">❌ Cancelled</span>'
    };
    return badges[status] || status;
}

// Get Timeline
function getTimeline(transfer) {
    const created = new Date(transfer.created_at);
    let timeline = `<small style="color: var(--text-secondary);">Requested: ${formatShortDate(created)}</small>`;
    
    if (transfer.approved_at) {
        const approved = new Date(transfer.approved_at);
        const hoursDiff = Math.round((approved - created) / (1000 * 60 * 60));
        timeline += `<br><small style="color: var(--success);">Packaged: ${formatShortDate(approved)} (${hoursDiff}h)</small>`;
    }
    
    if (transfer.received_at) {
        const received = new Date(transfer.received_at);
        const approved = transfer.approved_at ? new Date(transfer.approved_at) : created;
        const hoursDiff = Math.round((received - approved) / (1000 * 60 * 60));
        timeline += `<br><small style="color: var(--info);">Received: ${formatShortDate(received)} (${hoursDiff}h)</small>`;
    }
    
    return timeline;
}

// View Details
function viewDetails(transferId) {
    const transfer = allTransfers.find(t => t.id === transferId);
    if (!transfer) return;
    
    const modal = document.getElementById('detailsModal');
    const content = document.getElementById('modalContent');
    
    const totalTime = transfer.received_at ? 
        Math.round((new Date(transfer.received_at) - new Date(transfer.created_at)) / (1000 * 60 * 60)) : 
        'In progress';
    
    content.innerHTML = `
        <div style="padding: 2rem;">
            <div style="display: grid; gap: 2rem;">
                <!-- Header -->
                <div style="text-align: center; padding: 1.5rem; background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%); border-radius: 12px; color: white;">
                    <h2 style="margin: 0; font-size: 1.5rem;">${transfer.transfer_number}</h2>
                    <p style="margin: 0.5rem 0 0 0; opacity: 0.9;">Stock Transfer Record</p>
                </div>
                
                <!-- Route -->
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 1rem; background: var(--bg-tertiary); border-radius: 8px;">
                    <div style="text-align: center; flex: 1;">
                        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🏭</div>
                        <div style="font-weight: 600;">${transfer.from_location_name}</div>
                        <small style="color: var(--text-secondary);">Depot</small>
                    </div>
                    <div style="flex: 0 0 50px; text-align: center;">
                        <i class="fas fa-arrow-right" style="font-size: 2rem; color: var(--primary);"></i>
                    </div>
                    <div style="text-align: center; flex: 1;">
                        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🏪</div>
                        <div style="font-weight: 600;">${transfer.to_location_name}</div>
                        <small style="color: var(--text-secondary);">Retail Store</small>
                    </div>
                </div>
                
                <!-- Product Details -->
                <div>
                    <h3 style="margin-bottom: 1rem; color: var(--primary);">Product Details</h3>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                        <div>
                            <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Product Name</label>
                            <div style="margin-top: 0.25rem; font-size: 1.1rem;">${transfer.product_name}</div>
                        </div>
                        <div>
                            <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">SKU</label>
                            <div style="margin-top: 0.25rem;">${transfer.product_sku}</div>
                        </div>
                    </div>
                </div>
                
                <!-- Quantity -->
                <div>
                    <h3 style="margin-bottom: 1rem; color: var(--primary);">Quantity</h3>
                    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem;">
                        <div style="text-align: center; padding: 1rem; background: var(--bg-tertiary); border-radius: 8px;">
                            <div style="font-size: 2rem; font-weight: 700; color: var(--orange);">${transfer.quantity}</div>
                            <small style="color: var(--text-secondary);">Cartons</small>
                        </div>
                        <div style="text-align: center; padding: 1rem; background: var(--bg-tertiary); border-radius: 8px;">
                            <div style="font-size: 1.5rem; font-weight: 600;">×${transfer.conversion_rate}</div>
                            <small style="color: var(--text-secondary);">Units/Carton</small>
                        </div>
                        <div style="text-align: center; padding: 1rem; background: var(--bg-tertiary); border-radius: 8px;">
                            <div style="font-size: 2rem; font-weight: 700; color: var(--green);">${transfer.retail_units}</div>
                            <small style="color: var(--text-secondary);">Retail Units</small>
                        </div>
                    </div>
                </div>
                
                <!-- Status & Timeline -->
                <div>
                    <h3 style="margin-bottom: 1rem; color: var(--primary);">Status & Timeline</h3>
                    <div style="background: var(--bg-tertiary); padding: 1.5rem; border-radius: 8px;">
                        <div style="margin-bottom: 1rem;">
                            <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Current Status</label>
                            <div style="margin-top: 0.25rem;">${getStatusBadge(transfer.status)}</div>
                        </div>
                        
                        <div style="border-left: 3px solid var(--primary); padding-left: 1rem; margin-left: 0.5rem;">
                            <div style="margin-bottom: 0.75rem;">
                                <strong>Requested:</strong> ${formatDate(transfer.created_at)}<br>
                                <small style="color: var(--text-secondary);">By: ${transfer.initiated_by_name || 'N/A'}</small>
                            </div>
                            
                            ${transfer.approved_at ? `
                                <div style="margin-bottom: 0.75rem;">
                                    <strong>Packaged:</strong> ${formatDate(transfer.approved_at)}<br>
                                    <small style="color: var(--text-secondary);">Response time: ${Math.round((new Date(transfer.approved_at) - new Date(transfer.created_at)) / (1000 * 60 * 60))} hours</small>
                                </div>
                            ` : ''}
                            
                            ${transfer.received_at ? `
                                <div style="margin-bottom: 0.75rem;">
                                    <strong>Received:</strong> ${formatDate(transfer.received_at)}<br>
                                    <small style="color: var(--text-secondary);">Transit time: ${Math.round((new Date(transfer.received_at) - new Date(transfer.approved_at || transfer.created_at)) / (1000 * 60 * 60))} hours</small>
                                </div>
                                <div style="margin-top: 1rem; padding: 0.75rem; background: var(--success); color: white; border-radius: 6px; text-align: center;">
                                    <strong>✅ Total completion time: ${totalTime} hours</strong>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
                
                ${transfer.notes ? `
                    <div>
                        <h3 style="margin-bottom: 1rem; color: var(--primary);">Notes</h3>
                        <div style="padding: 1rem; background: var(--bg-tertiary); border-radius: 8px;">
                            ${transfer.notes}
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
}

// Close Modal
function closeModal() {
    document.getElementById('detailsModal').style.display = 'none';
}

// Clear Filters
function clearFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('locationFilter').value = '';
    document.getElementById('dateFilter').value = 'month';
    loadTransfers();
}

// Export Transfers
function exportTransfers() {
    if (allTransfers.length === 0) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    // Create CSV content
    const headers = ['Transfer #', 'Date', 'Product', 'SKU', 'From', 'To', 'Cartons', 'Retail Units', 'Requested By', 'Status', 'Approved Date', 'Received Date'];
    const rows = allTransfers.map(t => [
        t.transfer_number,
        formatDate(t.created_at),
        t.product_name,
        t.product_sku,
        t.from_location_name,
        t.to_location_name,
        t.quantity,
        t.retail_units,
        t.initiated_by_name || 'N/A',
        t.status,
        t.approved_at ? formatDate(t.approved_at) : 'N/A',
        t.received_at ? formatDate(t.received_at) : 'N/A'
    ]);
    
    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(cell => `"${cell}"`).join(',') + '\n';
    });
    
    // Download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock_transfers_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    showNotification('Report exported successfully', 'success');
}

// Format Date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatShortDate(date) {
    return date.toLocaleDateString('en-NG', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Show Notification
function showNotification(message, type = 'info') {
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type]};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        max-width: 400px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => notification.remove(), 5000);
}
