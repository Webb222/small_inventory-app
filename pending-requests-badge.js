// Update Pending Requests Badge for Depot Manager

async function updatePendingRequestsBadge() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (!currentUser) return;
    
    // Check if user is from depot
    const isDepot = currentUser.locationName && 
                    (currentUser.locationName.toLowerCase().includes('depot') || 
                     currentUser.locationName.toLowerCase().includes('ido shop'));
    
    if (!isDepot) return; // Only depot sees the badge
    
    try {
        const userLocationId = currentUser.locationId || currentUser.location_id;
        const response = await fetch(`http://127.0.0.1:8000/api/v1/transfers?location_id=${userLocationId}&status=pending`, {
            headers: {
                'Authorization': `Bearer ${currentUser.token}`
            }
        });
        
        if (!response.ok) return;
        
        const transfers = await response.json();
        
        // Filter: Only pending requests TO this depot (from retail locations)
        const pendingRequests = transfers.filter(t => 
            t.from_location_id === userLocationId && 
            t.status === 'pending'
        );
        
        const count = pendingRequests.length;
        const badge = document.getElementById('pendingBadge');
        
        if (badge) {
            if (count > 0) {
                badge.textContent = count > 99 ? '99+' : count;
                badge.style.display = 'block';
            } else {
                badge.style.display = 'none';
            }
        }
        
        // Also update on "Manage Requests" links in other pages
        document.querySelectorAll('a[href="depot-manage-requests.html"]').forEach(link => {
            let existingBadge = link.querySelector('.badge-notification');
            if (!existingBadge && count > 0) {
                existingBadge = document.createElement('span');
                existingBadge.className = 'badge-notification';
                existingBadge.id = 'pendingBadge';
                link.appendChild(existingBadge);
            }
            
            if (existingBadge) {
                if (count > 0) {
                    existingBadge.textContent = count > 99 ? '99+' : count;
                    existingBadge.style.display = 'block';
                } else {
                    existingBadge.style.display = 'none';
                }
            }
        });
        
    } catch (error) {
        console.error('Failed to fetch pending requests count:', error);
    }
}

// Update badge on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updatePendingRequestsBadge);
} else {
    updatePendingRequestsBadge();
}

// Update badge every 30 seconds
setInterval(updatePendingRequestsBadge, 30000);
