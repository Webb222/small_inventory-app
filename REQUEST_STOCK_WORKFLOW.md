# Request Stock Workflow - Solard Heritage Seal Oil

## Overview
This document explains the complete workflow for requesting stock from the depot to retail locations.

---

## 🏭 Depot Setup (One-Time)

### Step 1: Login as Depot Manager
- Username: `depot_manager`
- Password: `depot_manager`

### Step 2: Add Products to Depot
1. Go to **"Add Bulk Stock"** page
2. Fill in product details:
   - **Product Name**: e.g., "NNPC Engine Oil 5W-30"
   - **Category**: Select from dropdown
   - **Unit Price**: Price per piece (₦)
   - **Initial Quantity**: Number of cartons (e.g., 50)
   - **Units per Carton**: How many pieces in one carton (e.g., 20)
   - **Reorder Level**: Minimum stock alert
3. System shows: **Total Pieces** = Cartons × Units per Carton
4. Click **"Add Product"**

**Example:**
```
Product: NNPC Engine Oil 5W-30
Quantity: 50 cartons
Units per Carton: 20 pieces
Total Available: 1,000 pieces
```

---

## 🏪 Retail Store Request Process

### Step 1: Login as Retail Worker
- Aramoko: `aramoko` / `aramoko`
- Ikere: `ikere` / `ikere`
- Oye: `oye` / `oye`
- Otun: `otun` / `otun`

### Step 2: Request Stock from Depot
1. Go to **"Request Stock"** page
2. View available depot products:
   - Shows: "Product Name - Available: X cartons (Y pieces)"
3. **Select Product** from dropdown
4. **Enter Quantity in PIECES** you need
   - System automatically calculates cartons needed
   - Shows: "≈ Z carton(s) needed from depot (N pieces per carton)"
5. Add optional notes
6. Click **"Submit Request"**

**Example:**
```
Select: NNPC Engine Oil 5W-30 - Available: 50 cartons (1,000 pieces)
Request: 240 pieces
System calculates: 240 ÷ 20 = 12 cartons needed
Status: Pending approval from depot
```

### Step 3: View Request Status
Check **"My Stock Requests"** table on the same page:
- **⏳ Pending**: Waiting for depot approval
- **✅ Ready to Receive**: Depot packaged it, ready for pickup
- **📦 Received**: Stock received and added to inventory
- **❌ Cancelled**: Request was cancelled

---

## 🏭 Depot Approval Process

### Step 1: Login as Depot Manager
- Username: `depot_manager`
- Password: `depot_manager`

### Step 2: Manage Incoming Requests
1. Go to **"Manage Requests"** page
2. View all pending requests from retail stores
3. See request details:
   - Which retail location
   - Which product
   - How many cartons to pack
   - How many retail pieces
4. Click **"Package"** button to approve

**What Happens:**
- Depot stock reduced by number of cartons
- Request status changed to "Approved (Ready)"
- Retail store can now receive the stock

**Example:**
```
Request from: Aramoko Seal Oil
Product: NNPC Engine Oil 5W-30
Cartons to Pack: 12
Retail Pieces: 240
Action: Click "Package" → Depot stock: 50 → 38 cartons
```

---

## 🏪 Retail Receive Process

### Step 1: Check Approved Requests
1. Go to **"Request Stock"** page
2. Look for requests with status: **"✅ Ready to Receive"**

### Step 2: Receive Physical Stock
1. When physical stock arrives at your store
2. Click **"Receive"** button
3. Confirm receipt

**What Happens:**
- 240 pieces added to your store inventory
- Request status changed to "Received"
- Stock is now available for sales

---

## 📊 Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│  🏭 DEPOT (Ido Shop)                                        │
│  depot_manager adds: 50 cartons × 20 pieces = 1,000 pieces │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        │ Step 1: Request
                        ▼
            ┌───────────────────────────┐
            │ 🏪 RETAIL (Aramoko)      │
            │ Requests: 240 pieces     │
            │ System: needs 12 cartons │
            └───────────┬───────────────┘
                        │
                        │ Step 2: Approve
                        ▼
            ┌───────────────────────────┐
            │ 🏭 DEPOT Manager         │
            │ Packages: 12 cartons     │
            │ Depot stock: 50 → 38     │
            └───────────┬───────────────┘
                        │
                        │ Step 3: Receive
                        ▼
            ┌───────────────────────────┐
            │ 🏪 RETAIL (Aramoko)      │
            │ Receives: 240 pieces     │
            │ Ready to sell            │
            └───────────────────────────┘
```

---

## 🎯 Key Features

### Automatic Conversion
- **Depot thinks in CARTONS**: Easier to manage bulk inventory
- **Retail thinks in PIECES**: Easier to sell individual items
- **System handles conversion**: Based on each product's units_per_carton

### Product-Specific Conversion
Each product can have different units per carton:
- NNPC Oil: 20 pieces per carton
- Total Oil: 12 pieces per carton
- Bovas Oil: 24 pieces per carton

### Smart Stock Validation
- System checks if depot has enough stock before allowing request
- Shows available pieces to help retail workers make informed requests
- Prevents over-requesting

### Full Audit Trail
- Every request is tracked
- Admin can see all transfers
- Complete history of who requested what and when

---

## 📱 Depot Manager Navigation

**What Depot Sees:**
- ✅ Dashboard
- ✅ Inventory Stock (view depot products)
- ✅ **Manage Requests** (handle incoming requests)
- ✅ Add Bulk Stock (add products in cartons)
- ❌ Request Stock (hidden - depot doesn't request)
- ❌ Record Sale (hidden - depot doesn't sell)
- ❌ Sales History (hidden - depot distributes, doesn't sell)

**Why:**
- Depot is a **distribution center**, not a retail store
- Depot manages incoming requests from retail locations
- Depot tracks **distributions** (transfers out), not sales

---

## 📱 Retail Worker Navigation

**What Retail Sees:**
- ✅ Dashboard
- ✅ All Products (their store inventory)
- ✅ **Request Stock** (request from depot)
- ✅ Add New Product (add local products not from depot)
- ✅ Record Sale (sell to customers)
- ✅ Sales History (track customer sales)
- ❌ Manage Requests (hidden - only depot manages)

**Why:**
- Retail stores **request** stock from depot
- Retail stores **sell** to customers
- Each store manages their own inventory independently

---

## 💡 Best Practices

### For Depot Manager:
1. Keep accurate units_per_carton for each product
2. Process requests promptly to avoid retail stock-outs
3. Monitor depot stock levels for reordering from suppliers
4. Use "Distribution History" to track outgoing transfers

### For Retail Workers:
1. Request stock before running out (check reorder levels)
2. Request realistic quantities based on sales patterns
3. Mark as "Received" only when physical stock arrives
4. Regularly check "My Stock Requests" for approved items

### For Admin:
1. Monitor all transfers on "Stock Transfers" page
2. Ensure depot maintains adequate stock levels
3. Review request patterns to optimize inventory
4. Export transfer history for reporting

---

## ❓ Troubleshooting

### "No products available at depot"
- **Solution**: Login as depot_manager and add products first

### "Insufficient depot stock"
- **Solution**: Depot needs to restock from suppliers before fulfilling requests

### "User has no location assigned"
- **Solution**: Contact admin to assign your location

### Request shows "Pending" for too long
- **Solution**: Follow up with depot manager to approve/package

---

**Last Updated**: December 17, 2026
