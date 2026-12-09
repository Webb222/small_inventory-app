/**
 * DATA MANAGEMENT - DATABASE ONLY
 * Products and Sales are stored in PostgreSQL database ONLY
 * No localStorage for products/sales
 */

// ==================== CONSTANTS ====================

const LOCATIONS = [
    { id: 1, name: 'Otun Ekiti Store', address: 'Otun Ekiti, Ekiti State', phone: '+234 803 456 7890', manager: 'John Adebayo' },
    { id: 2, name: 'Ikere Ekiti Branch', address: 'Ikere Ekiti, Ekiti State', phone: '+234 805 123 4567', manager: 'Sarah Ibrahim' },
    { id: 3, name: 'Ado Ekiti Outlet', address: 'Ado Ekiti, Ekiti State', phone: '+234 807 890 1234', manager: 'Michael Okonkwo' },
    { id: 4, name: 'Oye Ekiti Office', address: 'Oye Ekiti, Ekiti State', phone: '+234 809 345 6789', manager: 'Fatima Usman' }
];

// ==================== INITIALIZATION ====================

function initializeData() {
    console.log('🗄️  Initializing data...');
    
    // Locations (reference data only)
    if (!localStorage.getItem('locations')) {
        localStorage.setItem('locations', JSON.stringify(LOCATIONS));
    }
    
    // ⚠️ CLEAR ALL OLD BROWSER-STORED DATA
    console.log('🗑️  Removing old browser-based products, sales, and activity logs...');
    localStorage.removeItem('products');
    localStorage.removeItem('sales');
    localStorage.removeItem('activityLogs');  // Clear audit trail
    
    // Initialize empty activity logs
    localStorage.setItem('activityLogs', JSON.stringify([]));
    
    // Notifications
    if (!localStorage.getItem('notifications')) {
        localStorage.setItem('notifications', JSON.stringify([]));
    }
    
    console.log('✅ Data initialized - Products, Sales, and Audit Trail cleared');
    console.log('📊 All data is now DATABASE ONLY');
}

// ==================== GETTER FUNCTIONS ====================

function getLocations() {
    return JSON.parse(localStorage.getItem('locations')) || LOCATIONS;
}

// Products - DATABASE ONLY (async)
async function getProducts() {
    if (typeof window.ProductsAPI === 'undefined') {
        console.error('❌ ProductsAPI not available! Make sure api.js is loaded.');
        throw new Error('ProductsAPI not available');
    }
    
    try {
        const products = await window.ProductsAPI.getAll();
        return products;
    } catch (error) {
        console.error('❌ Failed to fetch products from database:', error);
        throw error;
    }
}

// Sales - DATABASE ONLY (async) - NOT YET IMPLEMENTED
// For now, return empty array synchronously to prevent errors
function getSales() {
    console.warn('⚠️  getSales() - SalesAPI not yet implemented');
    return [];  // Return empty array for now
}

// Activity Logs - Returns empty array (database version in data-db.js)
// This is the fallback version - use data-db.js for database mode
function getActivityLogs() {
    console.warn('⚠️  getActivityLogs() - Using fallback version, returning empty array');
    console.log('💡 For database mode, make sure data-db.js is loaded');
    return [];
}

// Activity Logs - DATABASE VERSION (async)
async function getActivityLogsAsync() {
    if (typeof window.ActivityLogsAPI === 'undefined') {
        console.error('❌ ActivityLogsAPI not available! Make sure api.js is loaded.');
        return [];
    }
    
    try {
        const logs = await window.ActivityLogsAPI.getAll();
        return logs;
    } catch (error) {
        console.error('❌ Failed to fetch activity logs from database:', error);
        return [];
    }
}

// ==================== SETTER FUNCTIONS ====================

// Products - DO NOT USE (use ProductsAPI instead)
function saveProducts(products) {
    console.error('❌ saveProducts() is DEPRECATED!');
    console.error('Use ProductsAPI.create() or ProductsAPI.update() instead');
    throw new Error('saveProducts() is deprecated - use ProductsAPI');
}

// Sales - DO NOT USE (use SalesAPI instead)
function saveSales(sales) {
    console.error('❌ saveSales() is DEPRECATED!');
    console.error('Use SalesAPI.create() instead when available');
    throw new Error('saveSales() is deprecated - use SalesAPI');
}

function saveActivityLogs(logs) {
    localStorage.setItem('activityLogs', JSON.stringify(logs));
}

// ==================== ID GENERATORS (DEPRECATED) ====================

function generateProductId() {
    console.error('❌ generateProductId() is DEPRECATED - Database auto-generates IDs');
    throw new Error('generateProductId() is deprecated');
}

function generateSaleId() {
    console.error('❌ generateSaleId() is DEPRECATED - Database auto-generates IDs');
    throw new Error('generateSaleId() is deprecated');
}

// ==================== UTILITY FUNCTIONS ====================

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
        userName: user.name,
        userRole: user.role,
        locationId: user.locationId,
        locationName: user.locationName,
        action: action,
        description: description,
        ...additionalData
    };
    
    logs.push(newLog);
    saveActivityLogs(logs);
    
    return newLog;
}

// Log activity (alias)
function logActivity(logData) {
    const logs = getActivityLogs();
    logs.push({
        id: logs.length + 1,
        timestamp: new Date().toISOString(),
        ...logData
    });
    saveActivityLogs(logs);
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
        metadata: metadata
    };
    
    notifications.unshift(notification);
    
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
        const products = await getProducts();
        const existingNotifications = getNotifications();
        
        products.forEach(product => {
            const reorderLevel = product.reorder_level || product.reorderLevel || 5;
            
            // Check if already notified recently (within last 24 hours)
            const recentNotification = existingNotifications.find(n => 
                n.metadata?.productId === product.id && 
                n.type === (product.quantity === 0 ? 'out_of_stock' : 'low_stock') &&
                new Date(n.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
            );
            
            if (recentNotification) return;
            
            const locationId = product.location_id || product.locationId;
            
            if (product.quantity === 0) {
                addNotification(
                    'out_of_stock',
                    'Out of Stock Alert',
                    `${product.name} (${product.sku}) is out of stock!`,
                    locationId,
                    { productId: product.id, sku: product.sku }
                );
            } else if (product.quantity <= reorderLevel) {
                addNotification(
                    'low_stock',
                    'Low Stock Alert',
                    `${product.name} (${product.sku}) is running low. Current stock: ${product.quantity} units (minimum: ${reorderLevel})`,
                    locationId,
                    { productId: product.id, sku: product.sku, quantity: product.quantity }
                );
            }
        });
    } catch (error) {
        console.error('Failed to generate stock alerts:', error);
    }
}

// ==================== INITIALIZATION ====================

// Initialize data when script loads
initializeData();

console.log('✅ Data management loaded - DATABASE MODE');
console.log('📦 Products: Use ProductsAPI.getAll()');
console.log('💰 Sales: Use SalesAPI (coming soon)');
