// Centralized Data Management

// HARDCODED: 4 Locations (customize here)
const LOCATIONS = [
    { 
        id: 1, 
        name: 'Lagos Store', 
        address: '123 Marina Road, Lagos Island, Lagos',
        phone: '+234 803 456 7890',
        manager: 'John Adebayo'
    },
    { 
        id: 2, 
        name: 'Abuja Branch', 
        address: '45 Central Area, Abuja',
        phone: '+234 805 123 4567',
        manager: 'Sarah Ibrahim'
    },
    { 
        id: 3, 
        name: 'Port Harcourt Outlet', 
        address: '78 Trans-Amadi, Port Harcourt',
        phone: '+234 807 890 1234',
        manager: 'Michael Okonkwo'
    },
    { 
        id: 4, 
        name: 'Kano Office', 
        address: '12 Bompai Road, Kano',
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
        email: 'admin@inventorypro.com',
        locationId: null, // Admin sees all locations
        locationName: 'All Locations'
    },
    {
        id: 2,
        username: 'lagos',
        password: 'worker123',
        role: 'worker',
        name: 'John Adebayo',
        email: 'john@inventorypro.com',
        locationId: 1,
        locationName: 'Lagos Store'
    },
    {
        id: 3,
        username: 'abuja',
        password: 'worker123',
        role: 'worker',
        name: 'Sarah Ibrahim',
        email: 'sarah@inventorypro.com',
        locationId: 2,
        locationName: 'Abuja Branch'
    },
    {
        id: 4,
        username: 'portharcourt',
        password: 'worker123',
        role: 'worker',
        name: 'Michael Okonkwo',
        email: 'michael@inventorypro.com',
        locationId: 3,
        locationName: 'Port Harcourt Outlet'
    },
    {
        id: 5,
        username: 'kano',
        password: 'worker123',
        role: 'worker',
        name: 'Fatima Usman',
        email: 'fatima@inventorypro.com',
        locationId: 4,
        locationName: 'Kano Office'
    }
];

// Initialize data in localStorage if not exists
function initializeData() {
    // Check if we need to do a fresh start (clear old demo data)
    const needsReset = localStorage.getItem('system_version') !== '2.0_oilpro';
    
    if (needsReset) {
        // Clear all old data
        localStorage.clear();
        // Set new version
        localStorage.setItem('system_version', '2.0_oilpro');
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
