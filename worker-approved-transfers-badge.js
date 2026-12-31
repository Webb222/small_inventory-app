/**
 * Worker Approved Transfers Badge
 * Shows notification badge on "Request Stock" link when worker has approved transfers to receive
 */

async function updateApprovedTransfersBadge() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (!currentUser) return;
    
    // Skip for depot users (they don't receive, they send)
    const isDepot = currentUser.locationName && 
                    (currentUser.locationName.toLowerCase().includes('depot') || 
                     currentUser.locationName.toLowerCase().includes('ido shop'));
    
    if (isDepot) return; // Only workers see this badge
    
    try {
        const userLocationId = currentUser.locationId || currentUser.location_id;
        
        // Fetch approved transfers for this worker's location
        const response = await fetch(`${API_BASE_URL}/transfers?location_id=${userLocationId}&status=approved`, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) return;
        
        const transfers = await response.json();
        
        // Filter: Only approved transfers TO this worker's location (not from)
        const approvedForMe = transfers.filter(t => 
            t.to_location_id === userLocationId && 
            t.status === 'approved'
        );
        
        const count = approvedForMe.length;
        
        // Update badge on "Request Stock" link
        const requestStockLinks = document.querySelectorAll('a[href="worker-request-stock.html"]');
        
        requestStockLinks.forEach(link => {
            let badge = link.querySelector('.badge-notification');
            
            // Create badge if it doesn't exist
            if (!badge && count > 0) {
                badge = document.createElement('span');
                badge.className = 'badge-notification';
                badge.id = 'approvedBadge';
                link.appendChild(badge);
            }
            
            if (badge) {
                if (count > 0) {
                    badge.textContent = count > 99 ? '99+' : count;
                    badge.style.display = 'inline-block';
                    badge.style.backgroundColor = 'var(--success)'; // Green for approved
                } else {
                    badge.style.display = 'none';
                }
            }
        });
        
        // Also check for specific badge element if it exists
        const specificBadge = document.getElementById('approvedBadge');
        if (specificBadge) {
            if (count > 0) {
                specificBadge.textContent = count > 99 ? '99+' : count;
                specificBadge.style.display = 'inline-block';
                specificBadge.style.backgroundColor = 'var(--success)';
            } else {
                specificBadge.style.display = 'none';
            }
        }
        
        console.log(`✅ ${count} approved transfer(s) ready to receive`);
        
    } catch (error) {
        console.error('Failed to fetch approved transfers count:', error);
    }
}

// Update badge on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateApprovedTransfersBadge);
} else {
    updateApprovedTransfersBadge();
}

// Update badge every 30 seconds
setInterval(updateApprovedTransfersBadge, 30000);
