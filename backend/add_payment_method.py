"""
Add payment_method column to sales table
"""
from sqlalchemy import text
from database import engine

def add_payment_method_column():
    """Add payment_method column to sales table"""
    
    print("\n" + "="*60)
    print("🔧 ADDING PAYMENT_METHOD COLUMN TO SALES TABLE")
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
            
            # Check if payment_method column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='sales' AND column_name='payment_method'
            """))
            
            if result.fetchone():
                print("✅ Column 'payment_method' already exists")
            else:
                print("➕ Adding 'payment_method' column...")
                conn.execute(text("""
                    ALTER TABLE sales 
                    ADD COLUMN payment_method VARCHAR(20) DEFAULT 'cash'
                """))
                conn.commit()
                print("✅ Column 'payment_method' added with default value 'cash'")
            
            print("\n" + "="*60)
            print("✅ SALES TABLE UPDATED SUCCESSFULLY")
            print("="*60 + "\n")
            
        except Exception as e:
            print(f"\n❌ Error updating table: {e}")
            conn.rollback()
            raise

if __name__ == "__main__":
    add_payment_method_column()
