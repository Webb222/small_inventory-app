# Inventory Pro - System Architecture

## Overview
Multi-location inventory management system with location-based privacy and central administration.

## Core Concept

### **4 Hardcoded Locations**
Each location operates independently with its own inventory space, but can be accessed centrally by admins.

**Locations:**
1. Lagos Store
2. Abuja Branch  
3. Port Harcourt Outlet
4. Kano Office

---

## User Roles & Access

### **Worker (Location-Specific)**
**Purpose:** Manage inventory for THEIR assigned location only

**Access:**
- ✅ View ONLY their location's products (privacy enforced)
- ✅ Add new products to their location
- ✅ Update stock levels in their location
- ✅ Record sales from their location
- ✅ View their location's sales history
- ❌ Cannot see other locations' data
- ❌ Cannot access analytics/reports

**Login Accounts:**
- `lagos` / `worker123` → Lagos Store
- `abuja` / `worker123` → Abuja Branch
- `portharcourt` / `worker123` → Port Harcourt Outlet
- `kano` / `worker123` → Kano Office

---

### **Admin (Central Access)**
**Purpose:** Monitor all locations, audit, and analytics

**Access:**
- ✅ View ALL locations' products
- ✅ See which location has what products
- ✅ Full audit trail (who did what, when, where)
- ✅ Analytics dashboard
- ✅ Revenue tracking across all locations
- ✅ Automatic accounting
- ✅ Comparative location analysis
- ✅ Charts & reports (2 months, 6 months, 1 year)

**Login Account:**
- `admin` / `admin123` → All Locations

---

## Data Structure

### **Products**
Each product is tied to a specific location:
```javascript
{
    id: 1,
    name: 'MacBook Pro 15"',
    category: 'Electronics',
    price: 1850000,
    quantity: 15,
    minStock: 5,
    sku: 'LAG-LAP-001',    // Location prefix in SKU
    locationId: 1,          // Privacy: Only location 1 sees this
    addedBy: 'John Adebayo',
    dateAdded: '2024-01-15T10:30:00Z'
}
```

### **Sales (Automatic Accounting)**
Every sale is automatically recorded with:
```javascript
{
    id: 123456,
    invoiceNumber: 'INV-2024-0001',
    productName: 'MacBook Pro',
    quantity: 1,
    unitPrice: 1850000,
    totalAmount: 1850000,     // Automatic calculation
    customerName: 'Customer Name',
    locationId: 1,
    locationName: 'Lagos Store',
    soldBy: 'John Adebayo',
    date: '2024-02-10T14:25:00Z'
}
```

### **Activity Logs (Audit Trail)**
Every action is logged:
```javascript
{
    userId: 2,
    userName: 'John Adebayo',
    locationId: 1,
    locationName: 'Lagos Store',
    action: 'product_add',
    description: 'Added MacBook Pro to inventory',
    timestamp: '2024-02-10T14:25:00Z'
}
```

---

## Worker Workflow

### 1. **Dashboard**
- See quick stats for THEIR location only
- Today's sales count
- Stock levels
- Low stock alerts

### 2. **Add Product**
- Fill in product form
- Product automatically assigned to their location
- SKU can include location prefix (e.g., LAG-LAP-001)
- Added to their location's inventory

### 3. **View Products**
- See ONLY products in their location
- Cannot see other locations' inventory
- Privacy enforced at data level

### 4. **Update Stock**
- Select product from their location
- Add/Remove/Set stock quantity
- Provide reason for audit
- Action logged automatically

### 5. **Record Sale**
- Select product from their location
- Enter quantity and customer info
- System automatically:
  - Deducts stock
  - Calculates total amount
  - Generates invoice number
  - Records sale with location
  - Logs activity

---

## Admin Workflow

### 1. **Central Dashboard**
- View combined stats from ALL locations
- Total revenue across all locations
- Today's sales (all locations)
- Low stock alerts (any location)
- Location comparison

### 2. **View All Products**
- See products from all 4 locations
- Filter by location
- See which location has which product
- Full audit trail (who added, when)

### 3. **Analytics & Reports**
- **Today's Sales:**
  - Revenue: ₦X,XXX,XXX
  - Breakdown by location
  - Top selling products

- **Period Analysis:**
  - Last 2 months
  - Last 6 months
  - Last 1 year
  
- **Charts:**
  - Revenue trend over time
  - Sales volume by location
  - Product category performance
  - Monthly comparison

### 4. **Audit Trail**
- See all activities across locations
- Filter by location, user, date
- Track who did what, when, where
- Export logs for compliance

### 5. **Automatic Accounting**
- **Stock Value:** Quantity × Price per product
- **Total Inventory Value:** Sum across all locations
- **Revenue Tracking:** Sum of all sales
- **Location Performance:** Revenue per location
- **Profit Margins:** (Future feature)

---

## Privacy & Security

### **Location Privacy**
- Workers CANNOT see other locations' data
- Database separation at application level
- Each location operates independently
- Central admin can override for oversight

### **Audit Trail**
- Every action is logged
- Cannot be deleted by workers
- Admin has full access
- Timestamp on every action

### **Data Persistence**
- All data stored in browser's localStorage
- Separated by keys: `products`, `sales`, `activityLogs`
- Location filtering applied at runtime
- No backend required (can be added later)

---

## Technical Implementation

### **Location Filtering (Workers)**
```javascript
// Workers see only their location's products
const products = getProducts();
const myProducts = products.filter(p => p.locationId === currentUser.locationId);
```

### **Central Access (Admin)**
```javascript
// Admin sees all products
const allProducts = getProducts(); // No filtering

// Or grouped by location
const byLocation = groupBy(allProducts, 'locationId');
```

### **Automatic Accounting**
```javascript
// When recording a sale
const totalAmount = quantity * unitPrice;  // Auto-calculated
const sale = {
    totalAmount,
    locationId: currentUser.locationId,
    date: new Date().toISOString()
};

// Update stock automatically
product.quantity -= quantity;
```

### **Analytics Queries**
```javascript
// Today's sales
const today = new Date().toDateString();
const todaySales = sales.filter(s => 
    new Date(s.date).toDateString() === today
);
const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);

// Last 6 months revenue trend
const sixMonthsAgo = new Date();
sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
const recentSales = sales.filter(s => new Date(s.date) >= sixMonthsAgo);
const monthlyRevenue = groupByMonth(recentSales);
```

---

## Customization Guide

### **To Change Locations:**
Edit `data.js` → `LOCATIONS` array:
```javascript
const LOCATIONS = [
    { id: 1, name: 'Your Location 1', address: '...', phone: '...', manager: '...' },
    { id: 2, name: 'Your Location 2', address: '...', phone: '...', manager: '...' },
    // ... up to 4 locations
];
```

### **To Add Users:**
Edit `data.js` → `DEMO_USERS` array:
```javascript
{
    id: 6,
    username: 'newuser',
    password: 'pass123',
    role: 'worker',
    name: 'User Name',
    locationId: 1,  // Assign to location
    locationName: 'Lagos Store'
}
```

---

## Future Enhancements

### **Phase 2:**
- [ ] Backend API integration
- [ ] Database (PostgreSQL/MongoDB)
- [ ] Real-time sync across devices
- [ ] Email notifications
- [ ] SMS alerts for low stock
- [ ] Barcode scanning

### **Phase 3:**
- [ ] Advanced analytics (ML predictions)
- [ ] Profit margin tracking
- [ ] Supplier management
- [ ] Purchase orders
- [ ] Stock transfers between locations
- [ ] Multi-currency support

### **Phase 4:**
- [ ] Mobile apps (iOS/Android)
- [ ] Offline mode with sync
- [ ] Receipt printing
- [ ] Customer loyalty program
- [ ] Advanced reporting (PDF export)

---

## Summary

✅ **4 Locations** - Hardcoded, customizable  
✅ **Location Privacy** - Workers see only their data  
✅ **Central Admin** - Full oversight and analytics  
✅ **Automatic Accounting** - Revenue tracking built-in  
✅ **Audit Trail** - Every action logged  
✅ **Analytics** - Charts for 2m, 6m, 1y periods  
✅ **Mobile Responsive** - Works on all devices  
✅ **No Backend** - Runs entirely in browser  
✅ **Easy Customization** - Edit LOCATIONS array  

**Perfect for small-to-medium businesses with multiple locations!**
