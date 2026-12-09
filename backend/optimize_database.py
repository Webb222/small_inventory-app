"""
Database optimization script - Add composite indexes for better query performance
Run this once to optimize database queries
"""
from sqlalchemy import create_engine, text, Index
from config import settings

def optimize_database():
    engine = create_engine(settings.DATABASE_URL)
    
    with engine.connect() as conn:
        print("🔧 Optimizing database indexes...")
        
        try:
            # Composite index for products - location + category queries
            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_products_location_category 
                ON products(location_id, category);
            """))
            print("✅ Added composite index: products(location_id, category)")
            
            # Composite index for products - location + quantity (for low stock queries)
            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_products_location_quantity 
                ON products(location_id, quantity);
            """))
            print("✅ Added composite index: products(location_id, quantity)")
            
            # Composite index for sales - location + date (most common query)
            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_sales_location_date 
                ON sales(location_id, sale_date DESC);
            """))
            print("✅ Added composite index: sales(location_id, sale_date)")
            
            # Composite index for sales - product + date
            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_sales_product_date 
                ON sales(product_id, sale_date DESC);
            """))
            print("✅ Added composite index: sales(product_id, sale_date)")
            
            # Index on activity_logs for location + timestamp
            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_activity_logs_location_time 
                ON activity_logs(location_id, timestamp DESC);
            """))
            print("✅ Added composite index: activity_logs(location_id, timestamp)")
            
            # Analyze tables to update statistics
            print("\n📊 Updating table statistics...")
            conn.execute(text("ANALYZE products;"))
            conn.execute(text("ANALYZE sales;"))
            conn.execute(text("ANALYZE activity_logs;"))
            
            conn.commit()
            
            print("\n✅ Database optimization complete!")
            print("💡 Your queries should be faster now.")
            
        except Exception as e:
            print(f"❌ Error during optimization: {e}")
            conn.rollback()

if __name__ == "__main__":
    optimize_database()
