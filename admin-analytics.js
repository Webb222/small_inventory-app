// Admin Analytics Dashboard

let currentUser = null;
let currentPeriod = 'today';
let revenueChart = null;
let pieChart = null;
let categoryChart = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    currentUser = requireAuth(['admin']);
    if (!currentUser) return;
    
    // Set user info
    document.getElementById('userName').textContent = currentUser.name;
    
    // Setup event listeners
    setupEventListeners();
    
    // Detect which view should be active based on the page
    const activeView = document.querySelector('.content-area.active-view');
    if (activeView) {
        const viewId = activeView.id;
        
        if (viewId === 'analyticsView') {
            // Load analytics with "All Time" as default
            await loadAnalytics('all');
        } else if (viewId === 'auditView') {
            // Load audit trail
            await loadAuditTrail();
        } else if (viewId === 'locationsView') {
            // Load locations
            await loadLocationsView();
        }
    }
});

// Setup Event Listeners
function setupEventListeners() {
    // Mobile menu toggle
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    
    // Audit filters
    document.getElementById('auditLocationFilter')?.addEventListener('change', loadAuditTrail);
    document.getElementById('auditActionFilter')?.addEventListener('change', loadAuditTrail);
    document.getElementById('auditDateFilter')?.addEventListener('change', loadAuditTrail);
}

// Toggle Sidebar
function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

// Show View
function showView(viewName) {
    // Hide all views
    document.querySelectorAll('.content-area').forEach(view => {
        view.classList.remove('active-view');
    });
    
    // Update nav items active state
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });
    
    // Show selected view
    const view = document.getElementById(`${viewName}View`);
    if (view) {
        view.classList.add('active-view');
        
        // Add active class to corresponding nav item
        const navItem = document.querySelector(`.nav-item[onclick*="${viewName}"]`);
        if (navItem) {
            navItem.classList.add('active');
        }
        
        // Load data for specific views
        if (viewName === 'audit') {
            loadAuditTrail();
        } else if (viewName === 'locations') {
            loadLocationsView();
        } else if (viewName === 'analytics') {
            loadAnalytics(currentPeriod || 'today');
        }
    }
}

// Change Period
function changePeriod(period) {
    currentPeriod = period;
    
    // Update active button
    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.period === period);
    });
    
    // Reload analytics
    loadAnalytics(period);
}

// Load Analytics
async function loadAnalytics(period) {
    console.log('📊 Loading analytics for period:', period);
    let sales = [];
    let months = 0;
    
    switch(period) {
        case 'all':
            sales = await getAllSales();
            break;
        case 'today':
            sales = await getTodaySales();
            break;
        case '2m':
            months = 2;
            sales = await getSalesInPeriod(months);
            break;
        case '6m':
            months = 6;
            sales = await getSalesInPeriod(months);
            break;
        case '1y':
            months = 12;
            sales = await getSalesInPeriod(months);
            break;
    }
    
    console.log('📈 Sales loaded for analytics:', sales.length, 'records');
    console.log('💰 Sales data:', sales);
    
    // Update summary stats
    await updateSummaryStats(sales, period);
    
    // Update revenue chart
    updateRevenueChart(sales, period, months);
    
    // Update location performance
    updateLocationPerformance(sales);
    
    // Update top products
    updateTopProducts(sales);
    
    // Update category chart
    await updateCategoryChart(sales);
}

// Update Summary Stats
async function updateSummaryStats(sales, period) {
    const totalRevenue = getTotalRevenue(sales);
    const totalSalesCount = sales.length;
    const avgOrderValue = totalSalesCount > 0 ? totalRevenue / totalSalesCount : 0;
    const totalUnits = sales.reduce((sum, s) => sum + s.quantity, 0);
    
    document.getElementById('totalRevenue').textContent = formatNaira(totalRevenue);
    document.getElementById('totalSales').textContent = totalSalesCount.toLocaleString();
    document.getElementById('avgOrder').textContent = formatNaira(avgOrderValue);
    document.getElementById('productsSold').textContent = totalUnits.toLocaleString();
    
    // Calculate growth (compare with previous period)
    if (period !== 'today') {
        const previousSales = await getSalesInPreviousPeriod(period);
        const previousRevenue = getTotalRevenue(previousSales);
        const revenueGrowth = previousRevenue > 0 
            ? ((totalRevenue - previousRevenue) / previousRevenue * 100).toFixed(1)
            : 0;
        
        const salesGrowth = previousSales.length > 0
            ? ((totalSalesCount - previousSales.length) / previousSales.length * 100).toFixed(1)
            : 0;
        
        document.getElementById('revenueChange').textContent = `${revenueGrowth >= 0 ? '+' : ''}${revenueGrowth}%`;
        document.getElementById('revenueChange').className = `summary-change ${revenueGrowth >= 0 ? 'positive' : 'negative'}`;
        
        document.getElementById('salesChange').textContent = `${salesGrowth >= 0 ? '+' : ''}${salesGrowth}%`;
        document.getElementById('salesChange').className = `summary-change ${salesGrowth >= 0 ? 'positive' : 'negative'}`;
    } else {
        document.getElementById('revenueChange').textContent = '';
        document.getElementById('salesChange').textContent = '';
    }
}

// Get Sales in Previous Period
async function getSalesInPreviousPeriod(period) {
    const allSales = await getSales();
    const normalizedSales = allSales.map(normalizeSale);
    let startDate = new Date();
    let endDate = new Date();
    
    switch(period) {
        case '2m':
            startDate.setMonth(startDate.getMonth() - 4);
            endDate.setMonth(endDate.getMonth() - 2);
            break;
        case '6m':
            startDate.setMonth(startDate.getMonth() - 12);
            endDate.setMonth(endDate.getMonth() - 6);
            break;
        case '1y':
            startDate.setFullYear(startDate.getFullYear() - 2);
            endDate.setFullYear(endDate.getFullYear() - 1);
            break;
    }
    
    return normalizedSales.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= startDate && saleDate <= endDate;
    });
}

// Update Revenue Chart
function updateRevenueChart(sales, period, months) {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;
    
    // Destroy existing chart
    if (revenueChart) {
        revenueChart.destroy();
    }
    
    let labels = [];
    let data = [];
    
    if (period === 'today') {
        // Hourly data for today
        labels = ['12am', '3am', '6am', '9am', '12pm', '3pm', '6pm', '9pm'];
        data = new Array(8).fill(0);
        
        sales.forEach(sale => {
            const hour = new Date(sale.sale_date || sale.date).getHours();
            const index = Math.floor(hour / 3);
            data[index] += sale.totalAmount || sale.total_amount || 0;
        });
    } else {
        // Monthly data
        const monthlyData = getRevenueByMonth(sales, months);
        labels = Object.keys(monthlyData).map(key => {
            const [year, month] = key.split('-');
            return new Date(year, month - 1).toLocaleDateString('en', { month: 'short', year: '2-digit' });
        });
        data = Object.values(monthlyData).map(d => d.revenue);
    }
    
    revenueChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue',
                data: data,
                borderColor: '#047857',
                backgroundColor: 'rgba(4, 120, 87, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Revenue: ' + formatNaira(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₦' + (value / 1000000).toFixed(1) + 'M';
                        }
                    }
                }
            }
        }
    });
}

// Update Location Performance
function updateLocationPerformance(sales) {
    const locations = getLocations();
    const revenueByLocation = getRevenueByLocation(sales);
    
    // Calculate performance metrics
    const locationMetrics = locations.map(loc => {
        const metrics = revenueByLocation[loc.id] || { revenue: 0, salesCount: 0, locationName: loc.name };
        return {
            id: loc.id,
            name: loc.name,
            revenue: metrics.revenue,
            salesCount: metrics.salesCount,
            avgOrder: metrics.salesCount > 0 ? metrics.revenue / metrics.salesCount : 0
        };
    });
    
    // Sort by revenue
    locationMetrics.sort((a, b) => b.revenue - a.revenue);
    
    // Find best and worst performers
    const topPerformer = locationMetrics[0];
    const avgRevenue = locationMetrics.reduce((sum, l) => sum + l.revenue, 0) / locationMetrics.length;
    
    // Update rankings
    const rankingsHtml = locationMetrics.map((loc, index) => {
        const badge = index === 0 ? '🏆' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
        const percentOfTop = topPerformer.revenue > 0 ? (loc.revenue / topPerformer.revenue * 100).toFixed(0) : 0;
        
        return `
            <div class="ranking-item ${index === 0 ? 'top-rank' : ''}">
                <div class="rank-number">${badge || `#${index + 1}`}</div>
                <div class="rank-details">
                    <div class="rank-name">${loc.name}</div>
                    <div class="rank-stats">
                        <span>${formatNaira(loc.revenue)}</span>
                        <span class="rank-sep">•</span>
                        <span>${loc.salesCount} sales</span>
                    </div>
                    <div class="rank-bar">
                        <div class="rank-bar-fill" style="width: ${percentOfTop}%"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    document.getElementById('locationRankings').innerHTML = rankingsHtml;
    
    // Update pie chart
    updateSalesPieChart(locationMetrics);
    
    // Update detailed comparison
    updateLocationComparison(locationMetrics, avgRevenue, topPerformer);
}

// Update Sales Pie Chart
function updateSalesPieChart(locationMetrics) {
    const ctx = document.getElementById('salesPieChart');
    if (!ctx) return;
    
    if (pieChart) {
        pieChart.destroy();
    }
    
    const colors = ['#047857', '#f59e0b', '#3b82f6', '#8b5cf6'];
    
    pieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: locationMetrics.map(l => l.name),
            datasets: [{
                data: locationMetrics.map(l => l.revenue),
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return context.label + ': ' + formatNaira(context.parsed) + ' (' + percentage + '%)';
                        }
                    }
                }
            }
        }
    });
}

// Update Location Comparison (Peer Review)
function updateLocationComparison(locationMetrics, avgRevenue, topPerformer) {
    const comparisonHtml = locationMetrics.map((loc, index) => {
        const vsAvg = avgRevenue > 0 ? ((loc.revenue - avgRevenue) / avgRevenue * 100).toFixed(1) : 0;
        const vsTop = topPerformer.revenue > 0 ? ((loc.revenue / topPerformer.revenue) * 100).toFixed(0) : 0;
        
        // Performance rating
        let rating, ratingClass, ratingText;
        if (vsAvg > 20) {
            rating = 5;
            ratingClass = 'excellent';
            ratingText = 'Excellent Performance';
        } else if (vsAvg > 0) {
            rating = 4;
            ratingClass = 'good';
            ratingText = 'Above Average';
        } else if (vsAvg > -20) {
            rating = 3;
            ratingClass = 'average';
            ratingText = 'Average Performance';
        } else {
            rating = 2;
            ratingClass = 'below';
            ratingText = 'Needs Improvement';
        }
        
        // Peer review insights
        let insights = [];
        if (index === 0) {
            insights.push('🏆 Top performing location');
            insights.push('💪 Leading in revenue generation');
        } else if (vsTop < 50) {
            insights.push('⚠️ Significantly behind top performer');
            insights.push('📈 High growth potential');
        }
        
        if (loc.avgOrder > topPerformer.avgOrder) {
            insights.push('💎 Highest average order value');
        }
        
        if (loc.salesCount < avgRevenue / locationMetrics.length) {
            insights.push('📢 May need marketing boost');
        }
        
        return `
            <div class="comparison-card ${ratingClass}">
                <div class="comparison-header">
                    <h4>${loc.name}</h4>
                    <span class="rank-badge">#${index + 1}</span>
                </div>
                
                <div class="comparison-metrics">
                    <div class="metric">
                        <span class="metric-label">Revenue</span>
                        <span class="metric-value">${formatNaira(loc.revenue)}</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Sales Count</span>
                        <span class="metric-value">${loc.salesCount}</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Avg. Order</span>
                        <span class="metric-value">${formatNaira(loc.avgOrder)}</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">vs Average</span>
                        <span class="metric-value ${vsAvg >= 0 ? 'positive' : 'negative'}">
                            ${vsAvg >= 0 ? '+' : ''}${vsAvg}%
                        </span>
                    </div>
                </div>
                
                <div class="performance-rating ${ratingClass}">
                    <div class="rating-stars">
                        ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}
                    </div>
                    <span class="rating-text">${ratingText}</span>
                </div>
                
                <div class="performance-bar">
                    <span class="performance-label">Performance vs Top: ${vsTop}%</span>
                    <div class="performance-track">
                        <div class="performance-fill ${ratingClass}" style="width: ${vsTop}%"></div>
                    </div>
                </div>
                
                ${insights.length > 0 ? `
                    <div class="peer-insights">
                        <strong>Peer Review:</strong>
                        ${insights.map(insight => `<div class="insight-item">${insight}</div>`).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
    
    document.getElementById('locationComparison').innerHTML = comparisonHtml;
}

// Update Top Products
function updateTopProducts(sales) {
    const locations = getLocations();
    const productSales = {};
    
    sales.forEach(sale => {
        if (!productSales[sale.productName]) {
            const location = locations.find(l => l.id === sale.locationId);
            productSales[sale.productName] = {
                name: sale.productName,
                locationName: location ? location.name : 'Unknown',
                units: 0,
                revenue: 0
            };
        }
        productSales[sale.productName].units += sale.quantity;
        productSales[sale.productName].revenue += sale.totalAmount;
    });
    
    const topProducts = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);
    
    const tbody = document.getElementById('topProductsBody');
    if (!tbody) return;
    
    tbody.innerHTML = topProducts.map((product, index) => `
        <tr>
            <td><span class="rank-badge-sm">#${index + 1}</span></td>
            <td><strong>${product.name}</strong></td>
            <td>${product.locationName}</td>
            <td>${product.units}</td>
            <td>${formatNaira(product.revenue)}</td>
            <td>
                <span class="trend-indicator ${index < 3 ? 'up' : 'stable'}">
                    <i class="fas fa-arrow-${index < 3 ? 'up' : 'right'}"></i>
                </span>
            </td>
        </tr>
    `).join('');
}

// Update Category Chart
async function updateCategoryChart(sales) {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;
    
    if (categoryChart) {
        categoryChart.destroy();
    }
    
    // Get products to map categories
    const products = await getProducts();
    const categorySales = {};
    
    sales.forEach(sale => {
        const product = products.find(p => p.name === sale.productName);
        const category = product ? product.category : 'Other';
        
        if (!categorySales[category]) {
            categorySales[category] = 0;
        }
        categorySales[category] += sale.totalAmount;
    });
    
    const labels = Object.keys(categorySales);
    const data = Object.values(categorySales);
    
    categoryChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue by Category',
                data: data,
                backgroundColor: ['#047857', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981'],
                borderRadius: 8,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return formatNaira(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₦' + (value / 1000).toFixed(0) + 'K';
                        }
                    }
                }
            }
        }
    });
}

// Load Audit Trail
async function loadAuditTrail() {
    const logs = await getActivityLogsAsync();  // Use async version
    const locationFilter = document.getElementById('auditLocationFilter')?.value;
    const actionFilter = document.getElementById('auditActionFilter')?.value;
    const dateFilter = document.getElementById('auditDateFilter')?.value;
    
    let filtered = logs;
    
    if (locationFilter) {
        filtered = filtered.filter(log => log.locationId === parseInt(locationFilter));
    }
    
    if (actionFilter) {
        filtered = filtered.filter(log => log.action === actionFilter);
    }
    
    if (dateFilter) {
        const filterDate = new Date(dateFilter).toDateString();
        filtered = filtered.filter(log => new Date(log.timestamp).toDateString() === filterDate);
    }
    
    const tbody = document.getElementById('auditTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = filtered.slice(0, 100).map(log => `
        <tr>
            <td>${formatDateTime(log.timestamp)}</td>
            <td>${log.userName}</td>
            <td>${log.locationName || 'All Locations'}</td>
            <td><span class="action-badge ${log.action}">${formatAction(log.action)}</span></td>
            <td>${log.description}</td>
        </tr>
    `).join('');
    
    // Populate location filter if empty
    const locationSelect = document.getElementById('auditLocationFilter');
    if (locationSelect && locationSelect.options.length === 1) {
        const locations = getLocations();
        locations.forEach(loc => {
            const option = document.createElement('option');
            option.value = loc.id;
            option.textContent = loc.name;
            locationSelect.appendChild(option);
        });
    }
}

// Load Locations View
async function loadLocationsView() {
    console.log('🏢 Loading locations view...');
    const locations = getLocations();
    const rawSales = await getSales();
    const sales = rawSales.map(normalizeSale); // Normalize sales data
    const products = await getProducts();
    
    console.log('📊 Locations:', locations.length);
    console.log('💰 Sales:', sales.length);
    console.log('📦 Products:', products.length);
    
    if (products.length > 0) {
        console.log('🔍 Sample product:', products[0]);
    }
    if (sales.length > 0) {
        console.log('🔍 Sample sale:', sales[0]);
    }
    
    const grid = document.getElementById('locationsGrid');
    if (!grid) return;
    
    grid.innerHTML = locations.map(loc => {
        // Handle both snake_case and camelCase field names
        const locationSales = sales.filter(s => (s.locationId || s.location_id) === loc.id);
        const locationProducts = products.filter(p => (p.locationId || p.location_id) === loc.id);
        const revenue = getTotalRevenue(locationSales);
        const totalStock = locationProducts.reduce((sum, p) => sum + (p.quantity || 0), 0);
        
        console.log(`📍 ${loc.name}: ${locationProducts.length} products, ${locationSales.length} sales, ₦${revenue}`);
        
        return `
            <div class="location-detail-card">
                <div class="location-header">
                    <div class="location-icon">
                        <i class="fas fa-store"></i>
                    </div>
                    <div>
                        <h3>${loc.name}</h3>
                        <p>${loc.address}</p>
                    </div>
                </div>
                
                <div class="location-stats-grid">
                    <div class="location-stat">
                        <span class="stat-label">Products</span>
                        <span class="stat-value">${locationProducts.length}</span>
                    </div>
                    <div class="location-stat">
                        <span class="stat-label">Total Stock</span>
                        <span class="stat-value">${totalStock}</span>
                    </div>
                    <div class="location-stat">
                        <span class="stat-label">Total Sales</span>
                        <span class="stat-value">${locationSales.length}</span>
                    </div>
                    <div class="location-stat">
                        <span class="stat-label">Revenue</span>
                        <span class="stat-value">${formatNaira(revenue)}</span>
                    </div>
                </div>
                
                <div class="location-contact">
                    <p><i class="fas fa-phone"></i> ${loc.phone}</p>
                    <p><i class="fas fa-user-tie"></i> ${loc.manager}</p>
                </div>
            </div>
        `;
    }).join('');
}

// Export Report
function exportReport() {
    showNotification('Report export feature coming soon!', 'info');
}

// Helper Functions

// Normalize sale object from API (converts snake_case to camelCase for compatibility)
function normalizeSale(sale) {
    return {
        ...sale,
        date: sale.sale_date || sale.date,
        totalAmount: sale.total_amount || sale.totalAmount || 0,
        productName: sale.product_name || sale.productName || '',
        customerName: sale.customer_name || sale.customerName || 'Walk-in Customer',
        unitPrice: sale.unit_price || sale.unitPrice || 0,
        paymentMethod: sale.payment_method || sale.paymentMethod || 'cash',
        locationId: sale.location_id || sale.locationId || 0,
        soldBy: sale.sold_by || sale.soldBy || '',
        invoiceNumber: sale.invoice_number || sale.invoiceNumber || '',
        productId: sale.product_id || sale.productId || 0
    };
}

async function getAllSales() {
    const allSales = await getSales();
    return allSales.map(normalizeSale);
}

async function getTodaySales() {
    const allSales = await getSales();
    const normalizedSales = allSales.map(normalizeSale);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log('📅 Today:', today.toISOString());
    if (normalizedSales.length > 0) {
        console.log('📅 Sample sale date:', normalizedSales[0].date);
    }
    
    const todaySales = normalizedSales.filter(sale => {
        const saleDate = new Date(sale.date);
        saleDate.setHours(0, 0, 0, 0);
        return saleDate.getTime() === today.getTime();
    });
    
    console.log(`📊 Found ${todaySales.length} sales from today out of ${normalizedSales.length} total`);
    
    return todaySales;
}

async function getSalesInPeriod(months) {
    const allSales = await getSales();
    const normalizedSales = allSales.map(normalizeSale);
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    
    return normalizedSales.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= startDate;
    });
}

function getTotalRevenue(sales) {
    return sales.reduce((sum, sale) => {
        const amount = sale.totalAmount || sale.total_amount || 0;
        return sum + (parseFloat(amount) || 0);
    }, 0);
}

function getRevenueByLocation(sales) {
    const locations = getLocations();
    const revenueMap = {};
    
    sales.forEach(sale => {
        if (!revenueMap[sale.locationId]) {
            const location = locations.find(l => l.id === sale.locationId);
            revenueMap[sale.locationId] = {
                revenue: 0,
                salesCount: 0,
                locationName: location ? location.name : 'Unknown'
            };
        }
        revenueMap[sale.locationId].revenue += sale.totalAmount;
        revenueMap[sale.locationId].salesCount++;
    });
    
    return revenueMap;
}

function getRevenueByMonth(sales, months) {
    const monthlyRevenue = {};
    
    sales.forEach(sale => {
        const date = new Date(sale.sale_date || sale.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyRevenue[key]) {
            monthlyRevenue[key] = { revenue: 0, salesCount: 0 };
        }
        monthlyRevenue[key].revenue += sale.total_amount || sale.totalAmount || 0;
        monthlyRevenue[key].salesCount++;
    });
    
    return monthlyRevenue;
}

function showNotification(message, type = 'success') {
    alert(message);
}

function formatNaira(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-NG', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatAction(action) {
    const actions = {
        login: 'Login',
        logout: 'Logout',
        product_add: 'Product Added',
        product_update: 'Product Updated',
        stock_update: 'Stock Updated',
        sale: 'Sale Recorded'
    };
    return actions[action] || action;
}
