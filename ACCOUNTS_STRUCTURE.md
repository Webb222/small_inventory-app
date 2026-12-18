# Solard Heritage Seal Oil - Account Structure

## Overview
The system has two roles: **Admin** and **Worker**. All workers (including depot manager) are subject to admin oversight.

---

## Account Types

### 1. Admin Account (1)
- **Username**: `admin@gmail.com`
- **Password**: `admin123`
- **Role**: `admin`
- **Location**: None (oversees all locations)
- **Permissions**:
  - Manage all users (activate/deactivate accounts)
  - View all locations and products
  - Full audit trail access
  - View all transfers and stock movements
  - Analytics and reporting

---

### 2. Worker Accounts (5)

All workers have the same role but are assigned to different locations.

#### Retail Store Workers (4)

1. **Aramoko Seal Oil**
   - Username: `aramoko`
   - Password: `aramoko`

2. **Ikere Seal Oil**
   - Username: `ikere`
   - Password: `ikere`

3. **Oye Seal Oil**
   - Username: `oye`
   - Password: `oye`

4. **Otun Seal Oil**
   - Username: `otun`
   - Password: `otun`

**Retail Worker Permissions**:
- Request stock from depot
- Add new products to their location
- Record sales
- View sales history
- View products at their location
- Track incoming transfers

---

#### Depot Manager (1)

**Ido Shop (Depot)**
- **Username**: `depot_manager`
- **Password**: `depot_manager`
- **Role**: `worker` (subject to admin)
- **Location**: Ido Shop (Depot)

**Depot Manager Permissions**:
- Manage incoming stock requests from retail stores
- Approve/package transfers
- Add products in cartons/packs (bulk quantities)
- Track stock levels at depot
- View transfer history

**Depot-Specific Features**:
- UI shows "cartons" and "packs" instead of "units"
- Special "Manage Requests" page for handling retail requests
- Conversion: 12 units = 1 carton (default)

---

## Role Structure

```
┌─────────────────────────────────────────┐
│          Admin (1 account)              │
│  - admin@gmail.com / admin123           │
│  - Full system oversight                │
└─────────────────────────────────────────┘
                    │
                    │ manages
                    ▼
┌─────────────────────────────────────────┐
│        Workers (5 accounts)             │
├─────────────────────────────────────────┤
│  Retail (4):                            │
│  - aramoko, ikere, oye, otun            │
│  - Request stock, record sales          │
├─────────────────────────────────────────┤
│  Depot (1):                             │
│  - depot_manager                        │
│  - Approve requests, manage depot stock │
└─────────────────────────────────────────┘
```

---

## Stock Transfer Flow

1. **Retail Worker** → Requests stock from depot
2. **Depot Manager** → Receives request, packages, approves
3. **Retail Worker** → Marks as received when stock arrives
4. **Admin** → Views full audit trail of all transfers

---

## Password Policy

All accounts currently use **username = password** for easy initial access.

**Security Recommendation**: Users should change passwords after first login (feature to be implemented).

---

## Notes

- Only **one depot account** exists: `depot_manager`
- Depot manager is a **worker role**, not a separate role type
- Admin can activate/deactivate any worker account
- All workers are tied to specific locations (location_id)
- Depot is identified by `is_depot = true` flag in locations table

---

**Last Updated**: December 17, 2026
