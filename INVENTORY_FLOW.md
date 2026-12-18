# Solard Heritage Seal Oil - Inventory Flow

## 🏭 Complete Business Flow

### Step 1: Depot Receives Products (Warehouse)
**Who**: Depot Manager (`depot_manager`)  
**Location**: Ido Shop (Depot)

1. Depot manager logs in
2. Goes to "Add Bulk Stock" page
3. Adds products received from suppliers with:
   - Product name, category, price
   - **Units per Carton** (e.g., 20 pieces per carton)
   - Quantity in CARTONS (e.g., 50 cartons)
   - System calculates total pieces (50 × 20 = 1,000 pieces)
4. All products stored at depot warehouse

**Example:**
- Product: Total Oil
- Quantity: 50 cartons
- Units per Carton: 20 pieces
- **Total Available**: 1,000 pieces
- Location: Ido Shop (Depot)

---

### Step 2: Retail Store Requests Stock
**Who**: Retail Workers (aramoko, ikere, oye, otun)  
**Location**: Their respective retail stores

1. Retail worker logs in
2. Goes to "Request Stock" page
3. Sees list of products **available at depot** with available cartons and pieces
4. Selects product and enters quantity in **PIECES** needed
5. System automatically calculates cartons needed based on product's units_per_carton
6. Adds optional notes
7. Submits request

**Example:**
- Worker: `aramoko` (Aramoko Seal Oil)
- Product: Total Oil (20 pieces per carton, 50 cartons available = 1,000 pieces)
- Requests: 240 pieces
- System calculates: 240 ÷ 20 = **12 cartons needed**
- Notes: "Need for weekend sales rush"
- Status: **Pending**

---

### Step 3: Depot Packages and Approves
**Who**: Depot Manager (`depot_manager`)  
**Location**: Ido Shop (Depot)

1. Depot manager logs in
2. Goes to "Manage Requests" page
3. Sees all **pending requests** from retail stores
4. Reviews request details (which store, product, cartons needed, pieces)
5. Packages the products physically
6. Clicks "Approve & Package"
7. Depot stock is **reduced by cartons**
8. Status changes to: **Approved (Ready for pickup)**

**What Happens:**
- Request: 12 cartons of Total Oil to Aramoko
- Depot stock: 50 cartons → 38 cartons (reduced by 12)
- Pieces: 1,000 → 760 pieces (reduced by 240)
- Transfer record created with status "approved"
- Retail store notified (can see on their Request Stock page)

---

### Step 4: Retail Store Receives Stock
**Who**: Retail Workers (aramoko, ikere, oye, otun)  
**Location**: Their respective retail stores

1. Retail worker checks "Request Stock" page
2. Sees approved requests marked "Approved (Ready)"
3. When physical stock arrives, clicks "Mark as Received"
4. Products are **added to their local inventory in PIECES**
5. Status changes to: **Received**

**What Happens:**
- Retail store stock: Total Oil added 240 pieces (0 → 240)
- Worker can now sell these 240 pieces individually to customers
- Transfer complete
- Full audit trail maintained

---

### Step 5: Retail Store Sells Products
**Who**: Retail Workers  
**Location**: Their retail store

1. Worker goes to "Record Sale" page
2. Selects product from **their local inventory**
3. Records quantity sold and payment
4. Local stock is **reduced**

**Example:**
- Product: Total Oil
- Quantity sold: 10 units
- Payment: ₦100,000 (Cash)
- Local stock: 120 → 110 units

---

### Step 6: Admin Oversight (Full Audit Trail)
**Who**: Admin (`admin@gmail.com`)  
**Location**: Admin panel

1. Admin logs in
2. Goes to "Stock Transfers" page
3. Views **complete audit trail**:
   - All requests from retail stores
   - All approvals by depot
   - All received confirmations
   - Full transfer history
4. Can filter by location, status, date
5. Export to CSV for reports

---

## 📊 Visual Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    SUPPLIERS                                 │
│                        │                                     │
│                        ▼                                     │
│  ┌──────────────────────────────────────────────────┐       │
│  │  🏭 DEPOT (Ido Shop)                             │       │
│  │  - depot_manager adds products                   │       │
│  │  - Main warehouse with ALL inventory             │       │
│  │  - Quantities in cartons/packs                   │       │
│  └──────────────────────────────────────────────────┘       │
│         │              │              │              │       │
│         │ Request      │ Request      │ Request      │       │
│         ▼              ▼              ▼              ▼       │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐ │
│  │🏪 Aramoko│    │🏪 Ikere │    │🏪 Oye   │    │🏪 Otun  │ │
│  │ aramoko │    │ ikere   │    │ oye     │    │ otun    │ │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘ │
│         │              │              │              │       │
│         ▼              ▼              ▼              ▼       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              👥 CUSTOMERS                            │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  👨‍💼 ADMIN (Oversees Everything)                     │   │
│  │  - View all transfers                                │   │
│  │  - Full audit trail                                  │   │
│  │  - Manage accounts                                   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Transfer States

1. **Pending** - Retail store requested, waiting for depot approval
2. **Approved** - Depot packaged and approved, ready for pickup
3. **Received** - Retail store confirmed receipt, stock transferred
4. **Cancelled** - Request was cancelled before approval

---

## 🎯 Key Points

✅ **Depot is the ONLY source** - Retail stores cannot add products directly  
✅ **Request-based system** - Retail stores request what they need  
✅ **Approval required** - Depot manager must approve all transfers  
✅ **Inventory tracking** - System tracks stock at depot and each retail location  
✅ **Admin oversight** - Admin can see all movements across all locations  
✅ **Sales tracking** - Each location tracks their own sales separately  

---

## 🚫 What Each Role CANNOT Do

### Depot Manager CANNOT:
❌ Request stock from anywhere (they ARE the warehouse)  
❌ See "Request Stock" page (redirects to "Manage Requests")  
❌ Transfer products to other depots (only one depot exists)

### Retail Workers CANNOT:
❌ Add products directly to their inventory (must request from depot)  
❌ See other retail stores' inventory  
❌ Approve their own requests  
❌ Transfer products between retail stores  
❌ See "Manage Requests" page (only depot sees this)  

---

## ✅ Current Setup

- **Depot**: Ido Shop (Empty - ready for you to add products)
- **Retail Stores**: Aramoko, Ikere, Oye, Otun (Empty - will request from depot)
- **Flow**: Working and tested
- **UI**: Depot shows cartons/packs, Retail shows units

**Next Action**: Login as `depot_manager` and add products to the depot warehouse! 🎉
