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
    // Locations (hardcoded, stored for reference)
    if (!localStorage.getItem('locations')) {
        localStorage.setItem('locations', JSON.stringify(LOCATIONS));
    }
    
    // Users (for demo purposes)
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify(DEMO_USERS));
    }
    
    // Products (each has locationId for privacy)
    if (!localStorage.getItem('products')) {
        const products = [
            {
                id: 1,
                name: 'MacBook Pro 15"',
                category: 'Electronics',
                price: 1850000,
                quantity: 15,
                minStock: 5,
                sku: 'LAG-LAP-001',
                image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&h=400&fit=crop',
                locationId: 1,
                addedBy: 'John Adebayo',
                dateAdded: new Date('2024-01-15').toISOString()
            },
            {
                id: 2,
                name: 'Wireless Mouse',
                category: 'Electronics',
                price: 25000,
                quantity: 45,
                minStock: 10,
                sku: 'LAG-MOU-002',
                image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&h=400&fit=crop',
                locationId: 1,
                addedBy: 'John Adebayo',
                dateAdded: new Date('2024-01-16').toISOString()
            },
            {
                id: 3,
                name: 'Office Chair Executive',
                category: 'Furniture',
                price: 185000,
                quantity: 8,
                minStock: 3,
                sku: 'ABJ-FUR-001',
                image: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=600&h=400&fit=crop',
                locationId: 2,
                addedBy: 'Sarah Ibrahim',
                dateAdded: new Date('2024-01-18').toISOString()
            },
            {
                id: 4,
                name: 'Standing Desk',
                category: 'Furniture',
                price: 450000,
                quantity: 5,
                minStock: 2,
                sku: 'ABJ-FUR-002',
                image: 'https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=600&h=400&fit=crop',
                locationId: 2,
                addedBy: 'Sarah Ibrahim',
                dateAdded: new Date('2024-01-20').toISOString()
            },
            {
                id: 5,
                name: 'USB-C Cable 2M',
                category: 'Electronics',
                price: 12500,
                quantity: 60,
                minStock: 15,
                sku: 'PHC-CBL-001',
                image: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=600&h=400&fit=crop',
                locationId: 3,
                addedBy: 'Michael Okonkwo',
                dateAdded: new Date('2024-01-22').toISOString()
            },
            {
                id: 6,
                name: 'Notebook Premium Set',
                category: 'Office Supplies',
                price: 8500,
                quantity: 25,
                minStock: 10,
                sku: 'PHC-OFF-001',
                image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=600&h=400&fit=crop',
                locationId: 3,
                addedBy: 'Michael Okonkwo',
                dateAdded: new Date('2024-01-25').toISOString()
            },
            {
                id: 7,
                name: 'Mechanical Keyboard RGB',
                category: 'Electronics',
                price: 95000,
                quantity: 12,
                minStock: 5,
                sku: 'KAN-KEY-001',
                image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&h=400&fit=crop',
                locationId: 4,
                addedBy: 'Fatima Usman',
                dateAdded: new Date('2024-01-28').toISOString()
            },
            {
                id: 8,
                name: 'LED Desk Lamp',
                category: 'Furniture',
                price: 35000,
                quantity: 18,
                minStock: 8,
                sku: 'KAN-FUR-001',
                image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&h=400&fit=crop',
                locationId: 4,
                addedBy: 'Fatima Usman',
                dateAdded: new Date('2024-02-01').toISOString()
            }
        ];
        localStorage.setItem('products', JSON.stringify(products));
    }
    
    // Sales Records (automatic accounting)
    if (!localStorage.getItem('sales')) {
        // Sample past sales for analytics
        const pastSales = generatePastSales();
        localStorage.setItem('sales', JSON.stringify(pastSales));
    }
    
    // Activity Logs (audit trail)
    if (!localStorage.getItem('activityLogs')) {
        localStorage.setItem('activityLogs', JSON.stringify([]));
    }
}

// Generate sample past sales for analytics (last 12 months)
function generatePastSales() {
    const sales = [];
    const products = ['Laptop', 'Mouse', 'Chair', 'Desk', 'Cable', 'Notebook', 'Keyboard', 'Lamp'];
    const locations = [1, 2, 3, 4];
    
    for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo--) {
        const salesCount = Math.floor(Math.random() * 15) + 10; // 10-25 sales per month
        
        for (let i = 0; i < salesCount; i++) {
            const date = new Date();
            date.setMonth(date.getMonth() - monthsAgo);
            date.setDate(Math.floor(Math.random() * 28) + 1);
            
            const locationId = locations[Math.floor(Math.random() * locations.length)];
            const productName = products[Math.floor(Math.random() * products.length)];
            const quantity = Math.floor(Math.random() * 5) + 1;
            const unitPrice = Math.floor(Math.random() * 500000) + 10000;
            
            sales.push({
                id: Date.now() + Math.random(),
                invoiceNumber: `INV-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-${String(i + 1).padStart(4, '0')}`,
                productName: productName,
                quantity: quantity,
                unitPrice: unitPrice,
                totalAmount: unitPrice * quantity,
                customerName: `Customer ${i + 1}`,
                locationId: locationId,
                locationName: LOCATIONS.find(l => l.id === locationId).name,
                soldBy: LOCATIONS.find(l => l.id === locationId).manager,
                date: date.toISOString()
            });
        }
    }
    
    return sales.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Data retrieval functions
function getLocations() {
    return JSON.parse(localStorage.getItem('locations') || '[]');
}

function getLocationName(id) {
    const locations = getLocations();
    const location = locations.find(l => l.id === id);
    return location ? location.name : 'Unknown';
}

function getUsers() {
    return JSON.parse(localStorage.getItem('users') || '[]');
}

function getProducts() {
    return JSON.parse(localStorage.getItem('products') || '[]');
}

function saveProducts(products) {
    localStorage.setItem('products', JSON.stringify(products));
}

function getSales() {
    return JSON.parse(localStorage.getItem('sales') || '[]');
}

function saveSales(sales) {
    localStorage.setItem('sales', JSON.stringify(sales));
}

function getActivityLogs() {
    return JSON.parse(localStorage.getItem('activityLogs') || '[]');
}

function saveActivityLogs(logs) {
    localStorage.setItem('activityLogs', JSON.stringify(logs));
}

// Analytics helper functions
function getTodaySales() {
    const sales = getSales();
    const today = new Date().toDateString();
    return sales.filter(sale => new Date(sale.date).toDateString() === today);
}

function getSalesInPeriod(months) {
    const sales = getSales();
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - months);
    return sales.filter(sale => new Date(sale.date) >= cutoffDate);
}

function getTotalRevenue(sales) {
    return sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
}

function getRevenueByLocation(sales) {
    const byLocation = {};
    sales.forEach(sale => {
        if (!byLocation[sale.locationId]) {
            byLocation[sale.locationId] = {
                locationName: sale.locationName,
                revenue: 0,
                salesCount: 0
            };
        }
        byLocation[sale.locationId].revenue += sale.totalAmount;
        byLocation[sale.locationId].salesCount++;
    });
    return byLocation;
}

function getRevenueByMonth(sales, months = 12) {
    const monthlyData = {};
    const now = new Date();
    
    // Initialize all months
    for (let i = months - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        monthlyData[key] = { revenue: 0, salesCount: 0 };
    }
    
    // Fill with actual data
    sales.forEach(sale => {
        const date = new Date(sale.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (monthlyData[key]) {
            monthlyData[key].revenue += sale.totalAmount;
            monthlyData[key].salesCount++;
        }
    });
    
    return monthlyData;
}

// Initialize data on load
initializeData();
