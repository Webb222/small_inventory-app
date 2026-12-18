// Depot Branding - Adjusts UI for depot vs retail locations

function applyDepotBranding() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (!currentUser) return;

    // Check if user is from depot (Ido Shop or any location with is_depot flag)
    const isDepot = currentUser.locationName && 
                    (currentUser.locationName.toLowerCase().includes('depot') || 
                     currentUser.locationName.toLowerCase().includes('ido shop'));

    if (isDepot) {
        console.log('🏭 Applying depot branding...');
        
        // Redirect depot users away from Request Stock page
        if (window.location.pathname.includes('worker-request-stock.html')) {
            console.log('⚠️ Depot users cannot request stock - redirecting to Manage Requests');
            window.location.href = 'depot-manage-requests.html';
            return;
        }
        
        // Update page title
        document.title = document.title.replace('Worker Dashboard', 'Depot Dashboard');
        
        // Hide "Request Stock" link for depot (they don't request, they fulfill requests)
        const requestStockLinks = document.querySelectorAll('a[href="worker-request-stock.html"]');
        requestStockLinks.forEach(link => {
            link.style.display = 'none';
        });
        
        // Hide "Record Sale" and "Sales History" links for depot (they don't sell, they distribute)
        const recordSaleLinks = document.querySelectorAll('a[href="worker-record-sale.html"]');
        recordSaleLinks.forEach(link => {
            link.style.display = 'none';
        });
        
        const salesHistoryLinks = document.querySelectorAll('a[href="worker-sales-history.html"]');
        salesHistoryLinks.forEach(link => {
            link.style.display = 'none';
        });
        
        // Show "Distribution History" link for depot
        const distributionHistoryLinks = document.querySelectorAll('a[href="depot-distribution-history.html"]');
        distributionHistoryLinks.forEach(link => {
            link.style.display = 'flex';
        });
        
        // Show "Manage Requests" link instead (if it exists)
        const manageRequestsLink = document.querySelector('a[href="depot-manage-requests.html"]');
        if (manageRequestsLink) {
            manageRequestsLink.style.display = 'flex';
        }
        
        // Update navigation labels
        const navItems = {
            'All Products': 'Inventory Stock',
            'Add New Product': 'Add Bulk Stock',
            'Record Sale': 'Record Distribution',
            'Sales History': 'Distribution History'
        };
        
        document.querySelectorAll('.nav-item span').forEach(span => {
            if (navItems[span.textContent.trim()]) {
                span.textContent = navItems[span.textContent.trim()];
            }
        });

        // Update page headers
        const headers = {
            'All Products': 'Depot Inventory',
            'Add New Product': 'Add Bulk Stock',
            'Record a Sale': 'Record Distribution',
            'Sales History': 'Distribution History',
            'Quick Actions': 'Quick Actions'
        };
        
        document.querySelectorAll('.page-title, .section-title').forEach(title => {
            const text = title.textContent.trim();
            if (headers[text]) {
                title.childNodes.forEach(node => {
                    if (node.nodeType === 3) { // Text node
                        node.textContent = node.textContent.replace(text, headers[text]);
                    }
                });
            }
        });

        // Update form labels - Units to Cartons/Packs
        document.querySelectorAll('label').forEach(label => {
            if (label.textContent.includes('Quantity') || label.textContent.includes('Units')) {
                label.innerHTML = label.innerHTML.replace(/Quantity|Units/g, 'Quantity (Cartons/Packs)');
            }
        });

        // Update input placeholders
        document.querySelectorAll('input[placeholder*="quantity"], input[placeholder*="units"]').forEach(input => {
            input.placeholder = input.placeholder
                .replace(/quantity|units/gi, 'cartons/packs')
                .replace('Enter', 'Enter bulk');
        });

        // Update button text
        document.querySelectorAll('.btn, .action-card span').forEach(btn => {
            const text = btn.textContent.trim();
            if (text.includes('Add New Product')) {
                btn.textContent = btn.textContent.replace('Add New Product', 'Add Bulk Stock');
            }
            if (text.includes('Record Sale')) {
                btn.textContent = btn.textContent.replace('Record Sale', 'Record Distribution');
            }
            if (text.includes('Sale')) {
                btn.textContent = btn.textContent.replace('Sale', 'Distribution');
            }
        });

        // Update stat labels
        document.querySelectorAll('.stat-label').forEach(label => {
            if (label.textContent.includes('Sales')) {
                label.textContent = label.textContent.replace('Sales', 'Distributions');
            }
            if (label.textContent.includes('Stock')) {
                label.textContent = label.textContent.replace('Stock', 'Bulk Stock');
            }
        });

        // Update table headers
        document.querySelectorAll('th').forEach(th => {
            if (th.textContent.includes('Quantity') || th.textContent.includes('Units')) {
                th.textContent = th.textContent.replace(/Quantity|Units/g, 'Cartons/Packs');
            }
            if (th.textContent.includes('Sale')) {
                th.textContent = th.textContent.replace('Sale', 'Distribution');
            }
        });

        // Add depot badge styling
        const warehouseBadge = document.querySelector('.warehouse-badge');
        if (warehouseBadge) {
            warehouseBadge.style.background = 'linear-gradient(135deg, #DC2626 0%, #F59E0B 100%)';
            warehouseBadge.style.color = 'white';
            warehouseBadge.style.padding = '0.5rem 1rem';
            warehouseBadge.style.borderRadius = '8px';
            warehouseBadge.style.fontWeight = '600';
        }

        // Update avatar to factory icon
        const avatar = document.querySelector('.sidebar-footer .avatar i');
        if (avatar) {
            avatar.className = 'fas fa-industry';
        }

        console.log('✅ Depot branding applied');
    }
}

// Apply branding when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyDepotBranding);
} else {
    applyDepotBranding();
}
