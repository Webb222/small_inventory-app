// Centralized Data Management

// HARDCODED: 4 Locations (customize here)
const LOCATIONS = [
    { 
        id: 1, 
        name: 'Otun Ekiti Store', 
        address: 'Otun Ekiti, Ekiti State',
        phone: '+234 803 456 7890',
        manager: 'John Adebayo'
    },
    { 
        id: 2, 
        name: 'Ikere Ekiti Branch', 
        address: 'Ikere Ekiti, Ekiti State',
        phone: '+234 805 123 4567',
        manager: 'Sarah Ibrahim'
    },
    { 
        id: 3, 
        name: 'Ado Ekiti Outlet', 
        address: 'Ado Ekiti, Ekiti State',
        phone: '+234 807 890 1234',
        manager: 'Michael Okonkwo'
    },
    { 
        id: 4, 
        name: 'Oye Ekiti Office', 
        address: 'Oye Ekiti, Ekiti State',
        phone: '+234 809 345 6789',
        manager: 'Fatima Usman'
    }
];

// Demo users with location assignments
const DEMO_USERS = [
    {
        id: 1,
        username: 'admin',
        password: 'admin123',
        role: 'admin',
        name: 'Admin User',
        email: 'admin@oilpro.com',
        locationId: null, // Admin sees all locations
        locationName: 'All Locations'
    },
    {
        id: 2,
        username: 'otun',
        password: 'worker123',
        role: 'worker',
        name: 'John Adebayo',
        email: 'otun@oilpro.com',
        locationId: 1,
        locationName: 'Otun Ekiti Store'
    },
    {
        id: 3,
        username: 'ikere',
        password: 'worker123',
        role: 'worker',
        name: 'Sarah Ibrahim',
        email: 'ikere@oilpro.com',
        locationId: 2,
        locationName: 'Ikere Ekiti Branch'
    },
    {
        id: 4,
        username: 'ado',
        password: 'worker123',
        role: 'worker',
        name: 'Michael Okonkwo',
        email: 'ado@oilpro.com',
        locationId: 3,
        locationName: 'Ado Ekiti Outlet'
    },
    {
        id: 5,
        username: 'oye',
        password: 'worker123',
        role: 'worker',
        name: 'Fatima Usman',
        email: 'oye@oilpro.com',
        locationId: 4,
        locationName: 'Oye Ekiti Office'
    }
];

// Initialize data in localStorage if not exists
function initializeData() {
    // Check if we need to do a fresh start (clear old demo data)
    const needsReset = localStorage.getItem('system_version') !== '3.0_ekiti';
    
    if (needsReset) {
        // Clear all old data
        localStorage.clear();
        // Set new version
        localStorage.setItem('system_version', '3.0_ekiti');
    }
    
    // Locations (hardcoded, stored for reference)
    if (!localStorage.getItem('locations')) {
        localStorage.setItem('locations', JSON.stringify(LOCATIONS));
    }
    
    // Users (for demo purposes)
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify(DEMO_USERS));
    }
    
    // Products (empty - users will add their own)
    if (!localStorage.getItem('products')) {
        localStorage.setItem('products', JSON.stringify([]));
    }
    
    // Sales records (empty - will be populated as sales are made)
    if (!localStorage.getItem('sales')) {
        localStorage.setItem('sales', JSON.stringify([]));
    }
    
    // Activity logs (empty - will track all actions)
    if (!localStorage.getItem('activityLogs')) {
        localStorage.setItem('activityLogs', JSON.stringify([]));
    }
}

// Auto-initialize on load
initializeData();

// === GETTER FUNCTIONS ===

function getLocations() {
    return JSON.parse(localStorage.getItem('locations')) || LOCATIONS;
}

function getProducts() {
    // Try to sync from backend if API is available
    if (typeof syncProductsFromBackend === 'function' && window.isAPIAvailable !== false) {
        syncProductsFromBackend()
            .then(products => {
                localStorage.setItem('products', JSON.stringify(products));
            })
            .catch(err => {
                console.warn('API sync failed, using localStorage:', err);
                window.isAPIAvailable = false;
            });
    }
    
    return JSON.parse(localStorage.getItem('products')) || [];
}

function getSales() {
    return JSON.parse(localStorage.getItem('sales')) || [];
}

function getActivityLogs() {
    return JSON.parse(localStorage.getItem('activityLogs')) || [];
}

// === SETTER FUNCTIONS ===

function saveProducts(products) {
    localStorage.setItem('products', JSON.stringify(products));
}

function saveSales(sales) {
    localStorage.setItem('sales', JSON.stringify(sales));
}

function saveActivityLogs(logs) {
    localStorage.setItem('activityLogs', JSON.stringify(logs));
}

// === UTILITY FUNCTIONS ===

function generateProductId() {
    const products = getProducts();
    return products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
}

function generateSaleId() {
    const sales = getSales();
    return sales.length > 0 ? Math.max(...sales.map(s => s.id)) + 1 : 1;
}

function formatCurrency(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Add activity log entry
function addActivityLog(action, description, additionalData = {}) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) return;
    
    const logs = getActivityLogs();
    const newLog = {
        id: logs.length + 1,
        timestamp: new Date().toISOString(),
        userId: user.id,
        userName: user.name || user.username,
        locationId: user.locationId || null,
        locationName: user.locationName || 'All Locations',
        action: action,
        description: description,
        ...additionalData
    };
    
    logs.push(newLog);
    saveActivityLogs(logs);
    
    return newLog;
}


// ==================== NOTIFICATIONS ====================

// Get notifications from localStorage
function getNotifications() {
    const notifications = localStorage.getItem('notifications');
    return notifications ? JSON.parse(notifications) : [];
}

// Save notifications to localStorage
function saveNotifications(notifications) {
    localStorage.setItem('notifications', JSON.stringify(notifications));
}

// Add a new notification
function addNotification(type, title, message, locationId = null, metadata = {}) {
    const notifications = getNotifications();
    
    const notification = {
        id: 'NOTIF-' + Date.now(),
        type: type, // low_stock, out_of_stock, product_add, sale, system
        title: title,
        message: message,
        locationId: locationId,
        locationName: locationId ? getLocations().find(l => l.id === locationId)?.name : null,
        read: false,
        timestamp: new Date().toISOString(),
        metadata: metadata // Can store additional data like product SKU, etc.
    };
    
    notifications.unshift(notification); // Add to beginning
    
    // Keep only last 100 notifications
    if (notifications.length > 100) {
        notifications.splice(100);
    }
    
    saveNotifications(notifications);
    return notification;
}

// Mark notification as read
function markNotificationAsRead(notificationId) {
    const notifications = getNotifications();
    const notification = notifications.find(n => n.id === notificationId);
    if (notification) {
        notification.read = true;
        saveNotifications(notifications);
    }
}

// Mark all notifications as read
function markAllNotificationsAsRead() {
    const notifications = getNotifications();
    notifications.forEach(n => n.read = true);
    saveNotifications(notifications);
}

// Delete notification
function deleteNotification(notificationId) {
    let notifications = getNotifications();
    notifications = notifications.filter(n => n.id !== notificationId);
    saveNotifications(notifications);
}

// Get unread notifications count
function getUnreadNotificationsCount() {
    const notifications = getNotifications();
    return notifications.filter(n => !n.read).length;
}

// Generate stock alerts (should be called periodically)
async function generateStockAlerts() {
    try {
        // Get products from database
        const products = await getProducts();
        const existingNotifications = getNotifications();
        
        products.forEach(product => {
            const reorderLevel = product.reorder_level || product.reorderLevel || product.minStock || 5;
            
            // Check if already notified recently (within last 24 hours)
            const recentNotification = existingNotifications.find(n => 
                n.metadata?.productId === product.id && 
                n.type === (product.quantity === 0 ? 'out_of_stock' : 'low_stock') &&
                new Date(n.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
            );
            
            if (recentNotification) return; // Skip if already notified
            
            if (product.quantity === 0) {
                addNotification(
                    'out_of_stock',
                    'Out of Stock Alert',
                    `${product.name} (${product.sku}) is out of stock!`,
                    product.location_id || product.locationId,
                    { productId: product.id, sku: product.sku }
                );
            } else if (product.quantity <= reorderLevel) {
                addNotification(
                    'low_stock',
                    'Low Stock Alert',
                    `${product.name} (${product.sku}) is running low. Current stock: ${product.quantity} units (minimum: ${reorderLevel})`,
                    product.location_id || product.locationId,
                    { productId: product.id, sku: product.sku, quantity: product.quantity }
                );
            }
        });
    } catch (error) {
        console.error('Failed to generate stock alerts:', error);
    }
}
