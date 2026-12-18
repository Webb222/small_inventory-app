// Worker Request Stock from Depot

let currentUser = null;
let depotProducts = [];
const DEPOT_ID = 5; // Ido Shop Depot ID
const UNITS_PER_CARTON = 12; // Default conversion

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    currentUser = requireAuth(['worker', 'depot']);
    if (!currentUser) return;
    
    // Set user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userWarehouse').textContent = currentUser.locationName;
    document.getElementById('topWarehouse').textContent = currentUser.locationName;
    
    // Load depot products
    await loadDepotProducts();
    
    // Load my requests
    await loadMyRequests();
    
    // Setup event listeners
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('requestForm')?.addEventListener('submit', handleRequestSubmit);
    document.getElementById('statusFilter')?.addEventListener('change', loadMyRequests);
    document.getElementById('productSelect')?.addEventListener('change', updateConversionInfo);
    document.getElementById('requestQuantity')?.addEventListener('input', updateConversionInfo);
}

function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

// Load Depot Products
async function loadDepotProducts() {
    try {
        const response = await fetch(`http://127.0.0.1:8000/api/v1/products?location_id=${DEPOT_ID}`, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load depot products');
        
        depotProducts = await response.json();
        
        const select = document.getElementById('productSelect');
        select.innerHTML = '<option value="">-- Select a product --</option>';
        
        depotProducts.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} (${product.sku}) - Available: ${product.quantity} cartons`;
            option.dataset.quantity = product.quantity;
            option.dataset.name = product.name;
            select.appendChild(option);
        });
        
    } catch (error) {
        console.error('Failed to load depot products:', error);
        showNotification('Failed to load depot products', 'error');
    }
}

// Update conversion info
function updateConversionInfo() {
    const quantity = parseInt(document.getElementById('requestQuantity').value) || 0;
    const cartonsNeeded = Math.ceil(quantity / UNITS_PER_CARTON);
    
    const infoEl = document.getElementById('conversionInfo');
    if (quantity > 0) {
        infoEl.textContent = `≈ ${cartonsNeeded} carton(s) needed from depot (${UNITS_PER_CARTON} units per carton)`;
    } else {
        infoEl.textContent = '';
    }
}

// Handle Request Submit
async function handleRequestSubmit(e) {
    e.preventDefault();
    
    const productId = document.getElementById('productSelect').value;
    const requestedUnits = parseInt(document.getElementById('requestQuantity').value);
    const notes = document.getElementById('requestNotes').value;
    
    if (!productId) {
        showNotification('Please select a product', 'error');
        return;
    }
    
    // Check if user has location_id
    const userLocationId = currentUser.locationId || currentUser.location_id;
    if (!userLocationId) {
        showNotification('Error: No location assigned to your account', 'error');
        return;
    }
    
    // Calculate cartons needed
    const cartonsNeeded = Math.ceil(requestedUnits / UNITS_PER_CARTON);
    
    // Check depot stock
    const selectedOption = document.querySelector(`#productSelect option[value="${productId}"]`);
    const availableCartons = parseInt(selectedOption.dataset.quantity);
    
    if (cartonsNeeded > availableCartons) {
        showNotification(`Insufficient depot stock. Available: ${availableCartons} cartons, Needed: ${cartonsNeeded} cartons`, 'error');
        return;
    }
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    
    try {
        const requestData = {
            product_id: parseInt(productId),
            from_location_id: DEPOT_ID,
            to_location_id: userLocationId,
            quantity: cartonsNeeded,
            unit_type: 'cartons',
            conversion_rate: UNITS_PER_CARTON,
            notes: notes || `Requested ${requestedUnits} retail units`
        };
        
        const response = await fetch('http://127.0.0.1:8000/api/v1/transfers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentUser.token}`
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to submit request');
        }
        
        const result = await response.json();
        
        showNotification(`Request submitted successfully! Request #${result.transfer_number}`, 'success');
        
        // Reset form
        document.getElementById('requestForm').reset();
        document.getElementById('conversionInfo').textContent = '';
        
        // Reload lists
        await loadDepotProducts();
        await loadMyRequests();
        
    } catch (error) {
        console.error('Request failed:', error);
        showNotification(error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHTML;
    }
}

// Load My Requests
async function loadMyRequests() {
    try {
        // Check if user has location_id
        if (!currentUser.locationId && !currentUser.location_id) {
            console.error('User has no location assigned:', currentUser);
            const tbody = document.getElementById('requestsTableBody');
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                        <i class="fas fa-exclamation-triangle" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                        Error: No location assigned to your account
                    </td>
                </tr>
            `;
            return;
        }
        
        const userLocationId = currentUser.locationId || currentUser.location_id;
        const status = document.getElementById('statusFilter').value;
        let url = `http://127.0.0.1:8000/api/v1/transfers?location_id=${userLocationId}`;
        if (status) url += `&status=${status}`;
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load requests');
        
        const requests = await response.json();
        
        // Filter to only show requests TO this location (not FROM)
        const userLocationId = currentUser.locationId || currentUser.location_id;
        const myRequests = requests.filter(r => r.to_location_id === userLocationId);
        
        const tbody = document.getElementById('requestsTableBody');
        
        if (myRequests.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                        <i class="fas fa-inbox" style="font-size: 2rem; opacity: 0.3; display: block; margin-bottom: 0.5rem;"></i>
                        No requests found
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = myRequests.map(request => {
            const statusBadge = getStatusBadge(request.status);
            const canReceive = request.status === 'approved';
            const canCancel = request.status === 'pending';
            
            return `
                <tr>
                    <td><strong>${request.transfer_number}</strong></td>
                    <td>
                        <div>${request.product_name}</div>
                        <small style="color: var(--text-secondary);">${request.product_sku}</small>
                    </td>
                    <td>
                        <div>${request.retail_units} units</div>
                        <small style="color: var(--text-secondary);">(${request.quantity} cartons)</small>
                    </td>
                    <td>${statusBadge}</td>
                    <td>
                        <div>${formatDate(request.created_at)}</div>
                        ${request.approved_at ? `<small style="color: var(--success);">Approved: ${formatDate(request.approved_at)}</small>` : ''}
                    </td>
                    <td>${request.notes || '-'}</td>
                    <td>
                        ${canReceive ? `<button class="btn btn-sm btn-success" onclick="receiveTransfer(${request.id})"><i class="fas fa-check"></i> Receive</button>` : ''}
                        ${canCancel ? `<button class="btn btn-sm btn-secondary" onclick="cancelRequest(${request.id})"><i class="fas fa-times"></i> Cancel</button>` : ''}
                        ${!canReceive && !canCancel ? '-' : ''}
                    </td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Failed to load requests:', error);
        showNotification('Failed to load requests', 'error');
    }
}

// Get Status Badge
function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge badge-warning">⏳ Pending</span>',
        'approved': '<span class="badge badge-success">✅ Ready to Receive</span>',
        'received': '<span class="badge badge-info">📦 Received</span>',
        'cancelled': '<span class="badge badge-danger">❌ Cancelled</span>'
    };
    return badges[status] || status;
}

// Receive Transfer
async function receiveTransfer(transferId) {
    if (!confirm('Confirm that you have received this stock?')) return;
    
    try {
        const response = await fetch(`http://127.0.0.1:8000/api/v1/transfers/${transferId}/receive`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to receive transfer');
        }
        
        const result = await response.json();
        showNotification(`Stock received! ${result.units_added} units added to your inventory`, 'success');
        
        await loadMyRequests();
        
    } catch (error) {
        console.error('Failed to receive transfer:', error);
        showNotification(error.message, 'error');
    }
}

// Cancel Request
async function cancelRequest(transferId) {
    if (!confirm('Are you sure you want to cancel this request?')) return;
    
    try {
        const response = await fetch(`http://127.0.0.1:8000/api/v1/transfers/${transferId}/cancel`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to cancel request');
        }
        
        showNotification('Request cancelled successfully', 'success');
        await loadMyRequests();
        
    } catch (error) {
        console.error('Failed to cancel request:', error);
        showNotification(error.message, 'error');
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
