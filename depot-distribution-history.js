// Depot Distribution History

let currentUser = null;
let allDistributions = [];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    currentUser = requireAuth(['worker']); // Depot manager is a worker role
    if (!currentUser) return;
    
    // Check if user is actually from depot location
    const isDepot = currentUser.locationName && 
                    (currentUser.locationName.toLowerCase().includes('depot') || 
                     currentUser.locationName.toLowerCase().includes('ido shop'));
    
    if (!isDepot) {
        alert('This page is only accessible to depot staff');
        window.location.href = 'worker.html';
        return;
    }
    
    // Set user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userWarehouse').textContent = currentUser.locationName;
    document.getElementById('topWarehouse').textContent = currentUser.locationName;
    
    // Load locations for filter
    await loadLocationFilter();
    
    // Load distribution history
    await loadDistributions();
    
    // Setup event listeners
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    
    // Filter changes
    document.getElementById('locationFilter')?.addEventListener('change', loadDistributions);
    document.getElementById('statusFilter')?.addEventListener('change', loadDistributions);
    document.getElementById('dateFromFilter')?.addEventListener('change', loadDistributions);
    document.getElementById('dateToFilter')?.addEventListener('change', loadDistributions);
    
    // Search
    document.getElementById('globalSearch')?.addEventListener('input', filterTable);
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

// Load Distributions
async function loadDistributions() {
    try {
        const locationId = document.getElementById('locationFilter').value;
        const status = document.getElementById('statusFilter').value;
        const dateFrom = document.getElementById('dateFromFilter').value;
        const dateTo = document.getElementById('dateToFilter').value;
        
        const userLocationId = currentUser.locationId || currentUser.location_id;
        if (!userLocationId) {
            showNotification('Error: No location assigned to your account', 'error');
            return;
        }
        
        // Load all transfers from depot
        let url = `http://127.0.0.1:8000/api/v1/transfers?location_id=${userLocationId}`;
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load distributions');
        
        allDistributions = await response.json();
        
        // Filter: Only show distributions FROM this depot (approved or received)
        let distributions = allDistributions.filter(d => 
            d.from_location_id === userLocationId && 
            (d.status === 'approved' || d.status === 'received')
        );
        
        // Apply location filter
        if (locationId) {
            distributions = distributions.filter(d => d.to_location_id === parseInt(locationId));
        }
        
        // Apply status filter
        if (status) {
            distributions = distributions.filter(d => d.status === status);
        }
        
        // Apply date filters
        if (dateFrom) {
            const fromDate = new Date(dateFrom);
            distributions = distributions.filter(d => new Date(d.approved_at || d.created_at) >= fromDate);
        }
        
        if (dateTo) {
            const toDate = new Date(dateTo);
            toDate.setHours(23, 59, 59);
            distributions = distributions.filter(d => new Date(d.approved_at || d.created_at) <= toDate);
        }
        
        // Update stats
        updateStats(distributions);
        
        // Render table
        renderDistributionsTable(distributions);
        
    } catch (error) {
        console.error('Failed to load distributions:', error);
        showNotification('Failed to load distribution history', 'error');
    }
}

// Update Stats
function updateStats(distributions) {
    const totalDistributed = distributions.length;
    
    // This month
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonth = distributions.filter(d => {
        const date = new Date(d.approved_at || d.created_at);
        return date >= thisMonthStart;
    }).length;
    
    // Total cartons and pieces
    const totalCartons = distributions.reduce((sum, d) => sum + (d.quantity || 0), 0);
    const totalPieces = distributions.reduce((sum, d) => sum + (d.retail_units || 0), 0);
    
    document.getElementById('totalDistributed').textContent = totalDistributed;
    document.getElementById('thisMonth').textContent = thisMonth;
    document.getElementById('totalCartons').textContent = totalCartons.toLocaleString();
    document.getElementById('totalPieces').textContent = totalPieces.toLocaleString();
}

// Render Distributions Table
function renderDistributionsTable(distributions) {
    const tbody = document.getElementById('distributionTableBody');
    
    if (distributions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <i class="fas fa-inbox" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                    No distribution records found
                </td>
            </tr>
        `;
        return;
    }
    
    // Sort by date (newest first)
    distributions.sort((a, b) => {
        const dateA = new Date(b.approved_at || b.created_at);
        const dateB = new Date(a.approved_at || a.created_at);
        return dateA - dateB;
    });
    
    tbody.innerHTML = distributions.map(dist => {
        const statusBadge = getStatusBadge(dist.status);
        const receivedDate = dist.received_at ? formatDate(dist.received_at) : '-';
        
        return `
            <tr>
                <td><strong>${dist.transfer_number}</strong></td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <i class="fas fa-store" style="color: var(--primary);"></i>
                        ${dist.to_location_name}
                    </div>
                </td>
                <td>
                    <div>${dist.product_name}</div>
                    <small style="color: var(--text-secondary);">${dist.product_sku}</small>
                </td>
                <td><strong>${dist.quantity}</strong></td>
                <td><strong>${dist.retail_units.toLocaleString()}</strong></td>
                <td>
                    <div>${formatDate(dist.approved_at)}</div>
                    <small style="color: var(--text-secondary);">by ${dist.approved_by_name || 'System'}</small>
                </td>
                <td>${statusBadge}</td>
                <td>${receivedDate}</td>
            </tr>
        `;
    }).join('');
}

// Get Status Badge
function getStatusBadge(status) {
    const badges = {
        'approved': '<span class="badge badge-warning">📦 Packaged (Ready)</span>',
        'received': '<span class="badge badge-success">✅ Completed</span>'
    };
    return badges[status] || status;
}

// Filter Table by Search
function filterTable() {
    const searchTerm = document.getElementById('globalSearch').value.toLowerCase();
    const rows = document.querySelectorAll('#distributionTableBody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

// Export to CSV
function exportToCSV() {
    if (allDistributions.length === 0) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    // Filter distributions (same as displayed)
    const userLocationId = currentUser.locationId || currentUser.location_id;
    let distributions = allDistributions.filter(d => 
        d.from_location_id === userLocationId && 
        (d.status === 'approved' || d.status === 'received')
    );
    
    // CSV Header
    const headers = [
        'Transfer Number',
        'Retail Location',
        'Product',
        'SKU',
        'Cartons',
        'Pieces',
        'Status',
        'Packaged Date',
        'Packaged By',
        'Received Date'
    ];
    
    // CSV Rows
    const rows = distributions.map(dist => [
        dist.transfer_number,
        dist.to_location_name,
        dist.product_name,
        dist.product_sku,
        dist.quantity,
        dist.retail_units,
        dist.status === 'approved' ? 'Packaged (Ready)' : 'Completed',
        formatDateForCSV(dist.approved_at),
        dist.approved_by_name || 'System',
        dist.received_at ? formatDateForCSV(dist.received_at) : 'Not Received'
    ]);
    
    // Create CSV content
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    // Download
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `distribution-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    showNotification('Distribution history exported successfully', 'success');
}

// Format Date
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Format Date for CSV
function formatDateForCSV(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0] + ' ' + date.toTimeString().split(' ')[0];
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
