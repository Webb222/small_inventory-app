# Master Products Architecture Guide

## Overview
The inventory system now uses a **two-table architecture** for clean separation of product definitions and location-specific stock levels.

## Database Structure

### 1. `master_products` Table
**Purpose:** Universal product definition (not tied to any location)

**Fields:**
- `id` - Primary key
- `name` - Product name
- `sku` - Unique SKU code
- `category` - Product category
- `price` - Universal price (₦)
- `liters` - Volume specification
- `unit_type` - Type: seal, drum, bottle, can, piece
- `units_per_carton` - Units per carton
- `image` - Product image (base64 or URL)
- `description` - Product description
- `created_at`, `updated_at` - Timestamps

**Key Point:** When admin updates price here, it affects **ALL locations**

### 2. `product_inventory` Table
**Purpose:** Location-specific stock levels

**Fields:**
- `id` - Primary key
- `master_product_id` - FK to master_products
- `location_id` - FK to locations
- `quantity` - Stock quantity at this location
- `reorder_level` - Minimum stock alert threshold
- `added_by` - Who added it
- `created_at`, `updated_at` - Timestamps

**Constraint:** Unique(master_product_id, location_id) - Each product can only appear once per location

## API Endpoints

### Master Products (Admin Only)
```
GET    /api/v1/master-products          - List all master products
GET    /api/v1/master-products/{id}     - Get one master product
POST   /api/v1/master-products          - Create new master product
PUT    /api/v1/master-products/{id}     - Update master product (affects all locations)
DELETE /api/v1/master-products/{id}     - Delete master product (removes from all locations)
```

### Inventory (Admin & Workers)
```
GET    /api/v1/inventory                - List products with inventory (combined view)
GET    /api/v1/inventory/{id}           - Get one inventory record
POST   /api/v1/inventory                - Add existing product to a location
PUT    /api/v1/inventory/{id}           - Update quantity at location
DELETE /api/v1/inventory/{id}           - Remove product from location
```

### Products (Compatibility Layer)
```
GET    /api/v1/products                 - Works like before (uses new structure)
GET    /api/v1/products/{id}            - Get product
PUT    /api/v1/products/{id}            - Update product (smart routing)
DELETE /api/v1/products/{id}            - Delete from location
```

## How It Works

### Example: "NNPC OIL" Product

1. **Master Product** (one record):
   ```json
   {
     "id": 1,
     "name": "NNPC OIL",
     "sku": "LOC-ENG-001",
     "category": "Engine Oil",
     "price": 20000,
     "liters": 5,
     "unit_type": "bottle"
   }
   ```

2. **Inventory** (multiple locations):
   ```json
   [
     {
       "id": 10,
       "master_product_id": 1,
       "location_id": 2,
       "quantity": 80
     },
     {
       "id": 11,
       "master_product_id": 1,
       "location_id": 3,
       "quantity": 115
     }
   ]
   ```

### Admin Updates Price

**Before:**
- Location A: NNPC OIL @ ₦15,000
- Location B: NNPC OIL @ ₦20,000  ❌ Inconsistent

**Admin Action:**
```http
PUT /api/v1/master-products/1
{
  "price": 22000
}
```

**After:**
- Location A: NNPC OIL @ ₦22,000 ✅
- Location B: NNPC OIL @ ₦22,000 ✅

Both locations now have the same price automatically!

## Migration Notes

1. ✅ Tables created (`master_products`, `product_inventory`)
2. ✅ Data migrated from old `products` table
3. ✅ Old `products` table cleared (can be dropped later)
4. ✅ API routes implemented with compatibility layer
5. ⏳ Frontend continues using `/products` endpoint (no changes needed)

## Benefits

✅ **Price Consistency** - One update affects all locations
✅ **Clean Separation** - Product definition vs stock levels
✅ **Easier Management** - Admin controls universal specs
✅ **Backward Compatible** - Old frontend code still works
✅ **Scalable** - Easy to add new locations
✅ **Clear Code** - Well-documented, type-safe schemas

## Next Steps

1. Restart backend server
2. Test product editing through admin interface
3. Verify price changes affect all locations
4. Add new products through admin panel
5. (Optional) Update frontend to use new endpoints directly
