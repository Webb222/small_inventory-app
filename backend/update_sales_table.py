"""
Update sales table to match new schema
"""
from sqlalchemy import text
from database import engine

def update_sales_table():
    """Update sales table schema"""
    
    print("\n" + "="*60)
    print("🔧 UPDATING SALES TABLE")
    print("="*60 + "\n")
    
    with engine.connect() as conn:
        try:
            # Check if sales table exists
            result = conn.execute(text("""
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_name = 'sales'
                )
            """))
            
            if not result.fetchone()[0]:
                print("ℹ️  Sales table doesn't exist yet - will be created on first use")
                return
            
            # Check if created_at column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='sales' AND column_name='created_at'
            """))
            
            if result.fetchone():
                print("🔄 Renaming 'created_at' to 'sale_date'...")
                conn.execute(text("""
                    ALTER TABLE sales 
                    RENAME COLUMN created_at TO sale_date
                """))
                conn.commit()
                print("✅ Column renamed to 'sale_date'")
            else:
                print("✅ Column 'sale_date' already exists")
            
            # Remove columns that are no longer needed
            columns_to_remove = ['stock_before', 'stock_after', 'location_name']
            
            for col in columns_to_remove:
                result = conn.execute(text(f"""
                    SELECT column_name 
                    FROM information_schema.columns 
                    WHERE table_name='sales' AND column_name='{col}'
                """))
                
                if result.fetchone():
                    print(f"🗑️  Removing column '{col}'...")
                    conn.execute(text(f"""
                        ALTER TABLE sales 
                        DROP COLUMN IF EXISTS {col}
                    """))
                    conn.commit()
                    print(f"✅ Column '{col}' removed")
            
            print("\n" + "="*60)
            print("✅ SALES TABLE UPDATED SUCCESSFULLY")
            print("="*60 + "\n")
            
        except Exception as e:
            print(f"\n❌ Error updating table: {e}")
            conn.rollback()
            raise

if __name__ == "__main__":
    update_sales_table()
