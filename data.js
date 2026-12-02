// Centralized Data Management

// Warehouses
const warehouses = [
    { id: 1, name: 'Lagos Main Warehouse', location: 'Lagos, Nigeria', capacity: 10000 },
    { id: 2, name: 'Abuja Branch', location: 'Abuja, Nigeria', capacity: 5000 },
    { id: 3, name: 'Port Harcourt', location: 'Port Harcourt, Nigeria', capacity: 7000 },
    { id: 4, name: 'Kano Storage', location: 'Kano, Nigeria', capacity: 4000 }
];

// Suppliers
const suppliers = [
    { 
        id: 1, 
        name: 'TechSupply Nigeria', 
        contact: 'John Adebayo',
        email: 'contact@techsupply.ng',
        phone: '+234 803 456 7890',
        address: 'Lagos, Nigeria',
        category: 'Electronics'
    },
    { 
        id: 2, 
        name: 'Furniture World Ltd', 
        contact: 'Sarah Ibrahim',
        email: 'info@furnitureworld.ng',
        phone: '+234 805 123 4567',
        address: 'Abuja, Nigeria',
        category: 'Furniture'
    },
    { 
        id: 3, 
        name: 'Office Pro Supplies', 
        contact: 'Michael Okonkwo',
        email: 'sales@officepro.ng',
        phone: '+234 807 890 1234',
        address: 'Port Harcourt, Nigeria',
        category: 'Office Supplies'
    }
];

// Initialize data in localStorage if not exists
function initializeData() {
    // Warehouses
    if (!localStorage.getItem('warehouses')) {
        localStorage.setItem('warehouses', JSON.stringify(warehouses));
    }
    
    // Suppliers
    if (!localStorage.getItem('suppliers')) {
        localStorage.setItem('suppliers', JSON.stringify(suppliers));
    }
    
    // Inventory (with warehouse assignments)
    if (!localStorage.getItem('inventory')) {
        const inventory = [
            {
                id: 1,
                name: 'MacBook Pro 15"',
                category: 'Electronics',
                price: 1850000,
                quantity: 15,
                minStock: 5,
                sku: 'LAP-001',
                image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&h=400&fit=crop',
                warehouseId: 1,
                supplierId: 1
            },
            {
                id: 2,
                name: 'Logitech Wireless Mouse',
                category: 'Electronics',
                price: 25000,
                quantity: 45,
                minStock: 10,
                sku: 'MOU-002',
                image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&h=400&fit=crop',
                warehouseId: 1,
                supplierId: 1
            },
            {
                id: 3,
                name: 'Executive Office Chair',
                category: 'Furniture',
                price: 185000,
                minStock: 3,
                quantity: 8,
                sku: 'FUR-003',
                image: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=600&h=400&fit=crop',
                warehouseId: 2,
                supplierId: 2
            },
            {
                id: 4,
                name: 'Electric Standing Desk',
                category: 'Furniture',
                price: 450000,
                quantity: 5,
                minStock: 2,
                sku: 'FUR-004',
                image: 'https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=600&h=400&fit=crop',
                warehouseId: 2,
                supplierId: 2
            },
            {
                id: 5,
                name: 'USB-C Charging Cable',
                category: 'Electronics',
                price: 12500,
                quantity: 120,
                minStock: 20,
                sku: 'CBL-005',
                image: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=600&h=400&fit=crop',
                warehouseId: 3,
                supplierId: 1
            },
            {
                id: 6,
                name: 'Premium Notebook Set',
                category: 'Office Supplies',
                price: 8500,
                quantity: 3,
                minStock: 5,
                sku: 'OFF-006',
                image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=600&h=400&fit=crop',
                warehouseId: 3,
                supplierId: 3
            },
            {
                id: 7,
                name: 'Mechanical RGB Keyboard',
                category: 'Electronics',
                price: 95000,
                quantity: 22,
                minStock: 8,
                sku: 'KEY-007',
                image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&h=400&fit=crop',
                warehouseId: 4,
                supplierId: 1
            },
            {
                id: 8,
                name: 'LED Desk Lamp',
                category: 'Furniture',
                price: 35000,
                quantity: 18,
                minStock: 5,
                sku: 'FUR-008',
                image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&h=400&fit=crop',
                warehouseId: 4,
                supplierId: 2
            },
            {
                id: 9,
                name: 'Samsung 27" Monitor',
                category: 'Electronics',
                price: 285000,
                quantity: 12,
                minStock: 4,
                sku: 'MON-009',
                image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&h=400&fit=crop',
                warehouseId: 1,
                supplierId: 1
            },
            {
                id: 10,
                name: 'Portable Hard Drive 2TB',
                category: 'Electronics',
                price: 65000,
                quantity: 30,
                minStock: 10,
                sku: 'HDD-010',
                image: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&h=400&fit=crop',
                warehouseId: 2,
                supplierId: 1
            }
        ];
        localStorage.setItem('inventory', JSON.stringify(inventory));
    }
    
    // Stock Transfers
    if (!localStorage.getItem('transfers')) {
        localStorage.setItem('transfers', JSON.stringify([]));
    }
    
    // Sales/Invoices
    if (!localStorage.getItem('sales')) {
        localStorage.setItem('sales', JSON.stringify([]));
    }
    
    // Activity Logs
    if (!localStorage.getItem('activityLogs')) {
        localStorage.setItem('activityLogs', JSON.stringify([]));
    }
}

// Data retrieval functions
function getWarehouses() {
    return JSON.parse(localStorage.getItem('warehouses') || '[]');
}

function getWarehouseName(id) {
    const warehouses = getWarehouses();
    const warehouse = warehouses.find(w => w.id === id);
    return warehouse ? warehouse.name : 'Unknown';
}

function getSuppliers() {
    return JSON.parse(localStorage.getItem('suppliers') || '[]');
}

function getSupplierName(id) {
    const suppliers = getSuppliers();
    const supplier = suppliers.find(s => s.id === id);
    return supplier ? supplier.name : 'Unknown';
}

function getInventory() {
    return JSON.parse(localStorage.getItem('inventory') || '[]');
}

function saveInventory(inventory) {
    localStorage.setItem('inventory', JSON.stringify(inventory));
}

function getTransfers() {
    return JSON.parse(localStorage.getItem('transfers') || '[]');
}

function saveTransfers(transfers) {
    localStorage.setItem('transfers', JSON.stringify(transfers));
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

// Initialize data on load
initializeData();
