// Depot Manage Stock Requests

let currentUser = null;
let allRequests = [];
let selectedRequest = null;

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
    
    // Load requests
    await loadRequests();
    
    // Setup event listeners
    setupEventListeners();
    
    // Auto-refresh every 30 seconds
    setInterval(loadRequests, 30000);
});

// Setup Event Listeners
function setupEventListeners() {
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('statusFilter')?.addEventListener('change', loadRequests);
    document.getElementById('locationFilter')?.addEventListener('change', loadRequests);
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

// Load Requests
async function loadRequests() {
    try {
        const status = document.getElementById('statusFilter').value;
        const locationId = document.getElementById('locationFilter').value;
        
        const userLocationId = currentUser.locationId || currentUser.location_id;
        if (!userLocationId) {
            showNotification('Error: No location assigned to your account', 'error');
            return;
        }
        
        let url = `http://127.0.0.1:8000/api/v1/transfers?location_id=${userLocationId}`;
        if (status) url += `&status=${status}`;
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load requests');
        
        allRequests = await response.json();
        
        // Filter to only show requests FROM this depot (not TO)
        let depotRequests = allRequests.filter(r => r.from_location_id === userLocationId);
        
        // Apply location filter
        if (locationId) {
            depotRequests = depotRequests.filter(r => r.to_location_id === parseInt(locationId));
        }
        
        // Update stats
        updateStats(allRequests.filter(r => r.from_location_id === userLocationId));
        
        // Render table
        renderRequestsTable(depotRequests);
        
    } catch (error) {
        console.error('Failed to load requests:', error);
        showNotification('Failed to load requests', 'error');
    }
}

// Update Stats
function updateStats(requests) {
    const pending = requests.filter(r => r.status === 'pending').length;
    const approved = requests.filter(r => r.status === 'approved').length;
    
    // Count completed today
    const today = new Date().toDateString();
    const completed = requests.filter(r => {
        return r.status === 'received' && r.received_at && 
               new Date(r.received_at).toDateString() === today;
    }).length;
    
    document.getElementById('pendingCount').textContent = pending;
    document.getElementById('approvedCount').textContent = approved;
    document.getElementById('completedCount').textContent = completed;
}

// Render Requests Table
function renderRequestsTable(requests) {
    const tbody = document.getElementById('requestsTableBody');
    
    if (requests.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <i class="fas fa-inbox" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                    No requests found
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = requests.map(request => {
        const statusBadge = getStatusBadge(request.status);
        const canApprove = request.status === 'pending';
        
        return `
            <tr onclick="viewRequest(${request.id})" style="cursor: pointer;">
                <td><strong>${request.transfer_number}</strong></td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <i class="fas fa-store" style="color: var(--primary);"></i>
                        ${request.to_location_name}
                    </div>
                </td>
                <td>
                    <div>${request.product_name}</div>
                    <small style="color: var(--text-secondary);">${request.product_sku}</small>
                </td>
                <td>
                    <div><strong>${request.quantity} cartons</strong></div>
                    <small style="color: var(--text-secondary);">(${request.retail_units} retail units)</small>
                </td>
                <td>
                    <div style="font-weight: 600;">${request.initiated_by_location || 'N/A'}</div>
                    <small style="color: var(--text-secondary);">by ${request.initiated_by_name || 'Unknown'}</small>
                </td>
                <td>
                    <div>${formatDate(request.created_at)}</div>
                    ${request.approved_at ? `<small style="color: var(--success);">Packaged: ${formatDate(request.approved_at)}</small>` : ''}
                </td>
                <td>${statusBadge}</td>
                <td onclick="event.stopPropagation()">
                    ${canApprove ? `
                        <button class="btn btn-sm btn-primary" onclick="quickApprove(${request.id}, this)">
                            <i class="fas fa-check"></i> Package
                        </button>
                    ` : '-'}
                </td>
            </tr>
        `;
    }).join('');
}

// Get Status Badge
function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge badge-warning">⏳ New Request</span>',
        'approved': '<span class="badge badge-success">📦 Packaged</span>',
        'received': '<span class="badge badge-info">✅ Completed</span>',
        'cancelled': '<span class="badge badge-danger">❌ Cancelled</span>'
    };
    return badges[status] || status;
}

// View Request Details
function viewRequest(requestId) {
    selectedRequest = allRequests.find(r => r.id === requestId);
    if (!selectedRequest) return;
    
    const modal = document.getElementById('requestModal');
    const content = document.getElementById('modalContent');
    const approveBtn = document.getElementById('approveBtn');
    
    content.innerHTML = `
        <div style="padding: 1.5rem;">
            <div style="display: grid; gap: 1.5rem;">
                <div>
                    <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Request Number</label>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary);">${selectedRequest.transfer_number}</div>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Destination</label>
                        <div style="margin-top: 0.25rem;">${selectedRequest.to_location_name}</div>
                    </div>
                    <div>
                        <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Status</label>
                        <div style="margin-top: 0.25rem;">${getStatusBadge(selectedRequest.status)}</div>
                    </div>
                </div>
                
                <div>
                    <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Product</label>
                    <div style="margin-top: 0.25rem; font-size: 1.1rem;">${selectedRequest.product_name}</div>
                    <small style="color: var(--text-secondary);">SKU: ${selectedRequest.product_sku}</small>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Cartons to Pack</label>
                        <div style="margin-top: 0.25rem; font-size: 1.5rem; font-weight: 700; color: var(--primary);">${selectedRequest.quantity}</div>
                    </div>
                    <div>
                        <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Retail Units</label>
                        <div style="margin-top: 0.25rem; font-size: 1.5rem; font-weight: 700;">${selectedRequest.retail_units}</div>
                    </div>
                </div>
                
                <div>
                    <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Requested By</label>
                    <div style="margin-top: 0.25rem; font-size: 1.1rem; font-weight: 600;">${selectedRequest.initiated_by_location || 'N/A'}</div>
                    <small style="color: var(--text-secondary);">Worker: ${selectedRequest.initiated_by_name || 'Unknown'}</small>
                    <div style="margin-top: 0.25rem;"><small style="color: var(--text-secondary);">${formatDate(selectedRequest.created_at)}</small></div>
                </div>
                
                ${selectedRequest.notes ? `
                    <div>
                        <label style="font-weight: 600; color: var(--text-secondary); font-size: 0.875rem;">Notes</label>
                        <div style="margin-top: 0.25rem; padding: 0.75rem; background: var(--bg-tertiary); border-radius: 6px;">${selectedRequest.notes}</div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    
    // Show/hide approve button
    if (selectedRequest.status === 'pending') {
        approveBtn.style.display = 'inline-flex';
    } else {
        approveBtn.style.display = 'none';
    }
    
    modal.style.display = 'flex';
}

// Close Modal
function closeModal() {
    document.getElementById('requestModal').style.display = 'none';
    selectedRequest = null;
}

// Quick Approve
async function quickApprove(requestId, buttonElement) {
    if (!confirm('Mark this request as packaged and ready for pickup?')) return;
    
    // Disable the button immediately
    if (buttonElement) {
        buttonElement.disabled = true;
        buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        buttonElement.style.opacity = '0.6';
        buttonElement.style.cursor = 'not-allowed';
    }
    
    await processApproval(requestId, buttonElement);
}

// Approve Request (from modal)
async function approveRequest() {
    if (!selectedRequest) return;
    
    const approveBtn = document.getElementById('approveBtn');
    
    // Disable the button
    if (approveBtn) {
        approveBtn.disabled = true;
        approveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        approveBtn.style.opacity = '0.6';
        approveBtn.style.cursor = 'not-allowed';
    }
    
    await processApproval(selectedRequest.id, approveBtn);
    closeModal();
}

// Process Approval
async function processApproval(requestId, buttonElement) {
    try {
        const response = await fetch(`http://127.0.0.1:8000/api/v1/transfers/${requestId}/approve`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to approve request');
        }
        
        showNotification('Request approved! Stock packaged and ready for pickup', 'success');
        await loadRequests();
        
    } catch (error) {
        console.error('Failed to approve request:', error);
        showNotification(error.message, 'error');
        
        // Re-enable button on error
        if (buttonElement) {
            buttonElement.disabled = false;
            buttonElement.innerHTML = '<i class="fas fa-check"></i> Package';
            buttonElement.style.opacity = '1';
            buttonElement.style.cursor = 'pointer';
        }
    }
}

// Format Date
function formatDate(dateString) {
    const date = new Date(dateString);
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
