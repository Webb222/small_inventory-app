"""
Migration: Update sales table to use product_inventory instead of products

Changes:
1. Add inventory_id column (references product_inventory.id)
2. Make product_id nullable (backward compatibility)
3. Remove foreign key constraint from product_id to products table
"""
import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

def update_sales_table():
    with engine.connect() as conn:
        try:
            print("🔧 Starting sales table migration...")
            
            # Step 1: Drop foreign key constraint on product_id (if exists)
            print("1️⃣ Dropping foreign key constraint on product_id...")
            try:
                conn.execute(text("""
                    ALTER TABLE sales 
                    DROP CONSTRAINT IF EXISTS sales_product_id_fkey;
                """))
                conn.commit()
                print("   ✅ Foreign key constraint dropped")
            except Exception as e:
                print(f"   ⚠️ Warning: {e}")
                conn.rollback()
            
            # Step 2: Make product_id nullable
            print("2️⃣ Making product_id nullable...")
            try:
                conn.execute(text("""
                    ALTER TABLE sales 
                    ALTER COLUMN product_id DROP NOT NULL;
                """))
                conn.commit()
                print("   ✅ product_id is now nullable")
            except Exception as e:
                print(f"   ⚠️ Warning: {e}")
                conn.rollback()
            
            # Step 3: Add inventory_id column
            print("3️⃣ Adding inventory_id column...")
            try:
                conn.execute(text("""
                    ALTER TABLE sales 
                    ADD COLUMN IF NOT EXISTS inventory_id INTEGER;
                """))
                conn.commit()
                print("   ✅ inventory_id column added")
            except Exception as e:
                print(f"   ⚠️ Warning: {e}")
                conn.rollback()
            
            # Step 4: Add foreign key constraint for inventory_id
            print("4️⃣ Adding foreign key constraint for inventory_id...")
            try:
                conn.execute(text("""
                    ALTER TABLE sales 
                    ADD CONSTRAINT sales_inventory_id_fkey 
                    FOREIGN KEY (inventory_id) 
                    REFERENCES product_inventory(id) 
                    ON DELETE RESTRICT;
                """))
                conn.commit()
                print("   ✅ Foreign key constraint added")
            except Exception as e:
                print(f"   ⚠️ Warning: {e}")
                conn.rollback()
            
            # Step 5: Add index on inventory_id
            print("5️⃣ Adding index on inventory_id...")
            try:
                conn.execute(text("""
                    CREATE INDEX IF NOT EXISTS idx_sales_inventory_id 
                    ON sales(inventory_id);
                """))
                conn.commit()
                print("   ✅ Index added")
            except Exception as e:
                print(f"   ⚠️ Warning: {e}")
                conn.rollback()
            
            print("\n✅ Sales table migration completed successfully!")
            
            # Verify changes
            print("\n🔍 Verifying table structure...")
            result = conn.execute(text("""
                SELECT column_name, data_type, is_nullable 
                FROM information_schema.columns 
                WHERE table_name = 'sales' 
                AND column_name IN ('product_id', 'inventory_id')
                ORDER BY column_name;
            """))
            
            print("\n📋 Current sales table columns:")
            for row in result:
                print(f"   {row[0]}: {row[1]} (Nullable: {row[2]})")
            
        except Exception as e:
            print(f"❌ Error during migration: {e}")
            conn.rollback()
            raise

if __name__ == "__main__":
    update_sales_table()
    print("\n✅ Migration script completed!")
