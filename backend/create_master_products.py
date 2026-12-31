"""
Create master_products table and migrate data
This implements proper product management where:
- master_products = Universal product definition (price, name, category, etc.)
- product_inventory = Location-specific stock levels
"""
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from database import SessionLocal
from datetime import datetime

def create_master_products_structure():
    """Create master products table and migrate existing data"""
    db = SessionLocal()
    try:
        print("\n" + "="*80)
        print("🔧 CREATING MASTER PRODUCTS STRUCTURE")
        print("="*80)
        
        # Step 1: Create master_products table
        print("\n1️⃣ Creating master_products table...")
        db.execute(text("""
            CREATE TABLE IF NOT EXISTS master_products (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                sku VARCHAR(100) UNIQUE NOT NULL,
                category VARCHAR(100) NOT NULL,
                price DECIMAL(10, 2) NOT NULL DEFAULT 0,
                liters DECIMAL(10, 2) DEFAULT 0,
                unit_type VARCHAR(50) DEFAULT 'seal',
                units_per_carton INTEGER DEFAULT 12,
                image TEXT,
                description TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE,
                CONSTRAINT check_unit_type CHECK (unit_type IN ('seal', 'drum', 'bottle', 'can', 'piece'))
            )
        """))
        db.commit()
        print("   ✅ master_products table created")
        
        # Step 2: Migrate unique products to master_products
        print("\n2️⃣ Migrating unique products to master_products...")
        
        # Get unique products (by SKU)
        result = db.execute(text("""
            SELECT DISTINCT ON (sku)
                sku, name, category, price, liters, unit_type, units_per_carton, image
            FROM products
            ORDER BY sku, id
        """))
        
        unique_products = result.fetchall()
        print(f"   Found {len(unique_products)} unique products (by SKU)")
        
        for p in unique_products:
            sku, name, category, price, liters, unit_type, units_per_carton, image = p
            
            # Map old unit_type to new valid values
            # 'cartons' or 'pieces' -> determine by category
            if unit_type in ('cartons', 'pieces', 'piece'):
                # Engine Oil, Hydraulic Oil, Lubricants are typically in bottles/cans
                if 'Oil' in category or 'oil' in category.lower():
                    mapped_unit_type = 'bottle'
                else:
                    mapped_unit_type = 'piece'
            elif unit_type in ('seal', 'drum', 'bottle', 'can'):
                mapped_unit_type = unit_type
            else:
                # Default to bottle for oils
                mapped_unit_type = 'bottle'
            
            print(f"   • {name}: {unit_type} -> {mapped_unit_type}")
            
            # Insert into master_products
            db.execute(text("""
                INSERT INTO master_products 
                (sku, name, category, price, liters, unit_type, units_per_carton, image)
                VALUES (:sku, :name, :category, :price, :liters, :unit_type, :units_per_carton, :image)
                ON CONFLICT (sku) DO NOTHING
            """), {
                'sku': sku,
                'name': name,
                'category': category,
                'price': price,
                'liters': liters or 0,
                'unit_type': mapped_unit_type,
                'units_per_carton': units_per_carton or 12,
                'image': image
            })
        
        db.commit()
        print(f"   ✅ Migrated {len(unique_products)} products to master_products")
        
        # Step 3: Create product_inventory table
        print("\n3️⃣ Creating product_inventory table...")
        db.execute(text("""
            CREATE TABLE IF NOT EXISTS product_inventory (
                id SERIAL PRIMARY KEY,
                master_product_id INTEGER NOT NULL REFERENCES master_products(id) ON DELETE CASCADE,
                location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
                quantity INTEGER NOT NULL DEFAULT 0,
                reorder_level INTEGER DEFAULT 5,
                added_by VARCHAR(255),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE,
                UNIQUE(master_product_id, location_id)
            )
        """))
        db.commit()
        print("   ✅ product_inventory table created")
        
        # Step 4: Migrate inventory data
        print("\n4️⃣ Migrating inventory data...")
        
        result = db.execute(text("""
            SELECT 
                p.sku,
                p.location_id,
                p.quantity,
                p.reorder_level,
                p.added_by
            FROM products p
            WHERE p.location_id IS NOT NULL
        """))
        
        inventory_records = result.fetchall()
        print(f"   Found {len(inventory_records)} inventory records")
        
        for inv in inventory_records:
            sku, location_id, quantity, reorder_level, added_by = inv
            
            # Get master_product_id from SKU
            master_result = db.execute(text("""
                SELECT id FROM master_products WHERE sku = :sku
            """), {'sku': sku})
            
            master_row = master_result.fetchone()
            if master_row:
                master_product_id = master_row[0]
                
                # Insert into product_inventory
                db.execute(text("""
                    INSERT INTO product_inventory 
                    (master_product_id, location_id, quantity, reorder_level, added_by)
                    VALUES (:master_product_id, :location_id, :quantity, :reorder_level, :added_by)
                    ON CONFLICT (master_product_id, location_id) 
                    DO UPDATE SET 
                        quantity = EXCLUDED.quantity,
                        reorder_level = EXCLUDED.reorder_level
                """), {
                    'master_product_id': master_product_id,
                    'location_id': location_id,
                    'quantity': quantity,
                    'reorder_level': reorder_level or 5,
                    'added_by': added_by
                })
        
        db.commit()
        print(f"   ✅ Migrated {len(inventory_records)} inventory records")
        
        # Step 5: Verification
        print("\n5️⃣ Verifying migration...")
        
        master_count = db.execute(text("SELECT COUNT(*) FROM master_products")).fetchone()[0]
        inventory_count = db.execute(text("SELECT COUNT(*) FROM product_inventory")).fetchone()[0]
        
        print(f"   📦 Master Products: {master_count}")
        print(f"   📊 Inventory Records: {inventory_count}")
        
        # Show sample data
        print("\n📋 Sample Master Products:")
        result = db.execute(text("""
            SELECT id, name, sku, price, liters, unit_type 
            FROM master_products 
            LIMIT 3
        """))
        for row in result:
            print(f"   ID: {row[0]} | {row[1]} | SKU: {row[2]} | ₦{row[3]} | {row[4]}L | Type: {row[5]}")
        
        print("\n📊 Sample Inventory:")
        result = db.execute(text("""
            SELECT 
                pi.id,
                mp.name,
                l.name as location_name,
                pi.quantity
            FROM product_inventory pi
            JOIN master_products mp ON pi.master_product_id = mp.id
            JOIN locations l ON pi.location_id = l.id
            LIMIT 5
        """))
        for row in result:
            print(f"   ID: {row[0]} | {row[1]} at {row[2]} | Qty: {row[3]}")
        
        print("\n" + "="*80)
        print("✅ MIGRATION COMPLETE!")
        print("="*80)
        print("\n⚠️  NOTE: The old 'products' table still exists.")
        print("   After verifying everything works, you can rename or drop it.")
        print("   For now, we'll keep it as backup.\n")
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    create_master_products_structure()
