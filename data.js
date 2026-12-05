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
