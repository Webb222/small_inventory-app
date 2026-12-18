# Depot vs Retail - Page Access Guide

## 🏭 Depot Manager Pages

**Username**: `depot_manager` / `depot_manager`  
**Location**: Ido Shop (Depot)

### ✅ Pages Depot CAN Access:

1. **Dashboard** (`worker.html`)
   - Overview of depot operations
   - Quick stats and actions

2. **Inventory Stock** (`worker-products.html`)
   - View all depot products
   - Shows in CARTONS and PIECES
   - Manage depot inventory levels

3. **Manage Requests** (`depot-manage-requests.html`) 🔥
   - See PENDING requests from retail stores
   - Approve and package transfers
   - Reduce depot stock when approved
   - Main operational page for depot

4. **Add Bulk Stock** (`worker-add-stock.html`)
   - Add new products to depot
   - Define units_per_carton for each product
   - Enter quantities in CARTONS
   - Track total PIECES available

5. **Distribution History** (`depot-distribution-history.html`) 🔥
   - View ALL distributions (approved + received)
   - Filter by location, status, date range
   - Export to CSV
   - Track cartons and pieces distributed
   - See completion status

### ❌ Pages Depot CANNOT Access (Hidden):

1. **Request Stock** - Depot doesn't request, they fulfill requests
2. **Record Sale** - Depot doesn't sell, they distribute
3. **Sales History** - Depot distributes, not sells

---

## 🏪 Retail Worker Pages

**Usernames**: `aramoko`, `ikere`, `oye`, `otun` (password same as username)  
**Locations**: Aramoko/Ikere/Oye/Otun Seal Oil

### ✅ Pages Retail CAN Access:

1. **Dashboard** (`worker.html`)
   - Overview of store operations
   - Quick stats and actions

2. **All Products** (`worker-products.html`)
   - View store inventory
   - Shows in PIECES
   - Manage stock levels

3. **Request Stock** (`worker-request-stock.html`) 🔥
   - Request products from depot
   - See available depot stock
   - Enter quantity in PIECES needed
   - System calculates cartons
   - Track request status
   - Receive approved transfers

4. **Add New Product** (`worker-add-stock.html`)
   - Add local products (not from depot)
   - Enter quantities in PIECES
   - Manage product details

5. **Record Sale** (`worker-record-sale.html`)
   - Sell products to customers
   - Track cash/transfer payments
   - Reduce inventory

6. **Sales History** (`worker-sales-history.html`)
   - View all customer sales
   - Filter by date, payment method
   - Export to CSV
   - Track revenue

### ❌ Pages Retail CANNOT Access (Hidden):

1. **Manage Requests** - Only depot manages requests
2. **Distribution History** - Only depot tracks distributions

---

## 📊 Page Purpose Comparison

| Feature | Depot Manager | Retail Worker |
|---------|--------------|---------------|
| **View Inventory** | ✅ Depot Stock (Cartons) | ✅ Store Stock (Pieces) |
| **Add Products** | ✅ Bulk (Cartons) | ✅ Individual (Pieces) |
| **Handle Requests** | ✅ Approve & Package | ✅ Create & Receive |
| **Track Outgoing** | ✅ Distribution History | ❌ Not Applicable |
| **Track Incoming** | ❌ Not Applicable | ✅ Request Status |
| **Record Sales** | ❌ No Sales | ✅ Customer Sales |
| **View Sales** | ❌ No Sales History | ✅ Sales History |

---

## 🔄 Complete Workflow

### Depot Workflow:
```
1. Add Bulk Stock → Products in depot (cartons)
2. Wait for Requests → Retail stores request
3. Manage Requests → Approve & package
4. Distribution History → Track all distributions
```

### Retail Workflow:
```
1. Request Stock → Ask depot for products (pieces)
2. Wait for Approval → Depot packages it
3. Receive Stock → Confirm receipt (pieces added)
4. Record Sale → Sell to customers (pieces)
5. Sales History → Track customer sales
```

---

## 🎯 Key Pages Explained

### Depot: Manage Requests
**Purpose**: Handle incoming stock requests  
**Shows**: PENDING requests only  
**Actions**:
- View request details
- Package products
- Approve transfer
- Reduces depot stock

### Depot: Distribution History
**Purpose**: Track all completed distributions  
**Shows**: APPROVED + RECEIVED transfers  
**Features**:
- Filter by location, status, date
- Export to CSV
- View cartons and pieces
- See completion status
- Track who received what

### Retail: Request Stock
**Purpose**: Request products from depot  
**Shows**: Available depot products + My requests  
**Actions**:
- Select product and quantity (pieces)
- Submit request (pending)
- Receive approved transfers
- Cancel pending requests

---

## 🚀 Navigation Changes

### Dynamic Sidebar (Depot):
- ❌ "Request Stock" → Hidden
- ✅ "Manage Requests" → Shown
- ❌ "Record Sale" → Hidden
- ❌ "Sales History" → Hidden
- ✅ "Distribution History" → Shown

### Dynamic Sidebar (Retail):
- ✅ "Request Stock" → Shown
- ❌ "Manage Requests" → Hidden
- ✅ "Record Sale" → Shown
- ✅ "Sales History" → Shown
- ❌ "Distribution History" → Hidden

---

## 💡 Summary

**Depot = Distribution Center**
- Receives bulk from suppliers (cartons)
- Fulfills retail requests
- Tracks distributions out
- NO selling to customers

**Retail = Sales Outlet**
- Requests stock from depot (pieces)
- Receives transfers
- Sells to customers
- Tracks customer sales

**System handles conversion automatically based on each product's `units_per_carton`!** 🎉

---

**Last Updated**: December 17, 2026
