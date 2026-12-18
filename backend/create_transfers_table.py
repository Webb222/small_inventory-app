import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database connection
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_transfers_table():
    db = SessionLocal()
    try:
        print("\n📦 Creating Stock Transfers System")
        print("=" * 80)
        
        # Create stock_transfers table
        db.execute(text("""
            CREATE TABLE IF NOT EXISTS stock_transfers (
                id SERIAL PRIMARY KEY,
                transfer_number VARCHAR(50) UNIQUE NOT NULL,
                product_id INTEGER NOT NULL REFERENCES products(id),
                from_location_id INTEGER NOT NULL REFERENCES locations(id),
                to_location_id INTEGER NOT NULL REFERENCES locations(id),
                quantity INTEGER NOT NULL,
                unit_type VARCHAR(20) DEFAULT 'units',
                conversion_rate INTEGER DEFAULT 1,
                retail_units INTEGER,
                status VARCHAR(20) DEFAULT 'pending',
                initiated_by INTEGER REFERENCES users(id),
                approved_by INTEGER REFERENCES users(id),
                received_by INTEGER REFERENCES users(id),
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                approved_at TIMESTAMP,
                received_at TIMESTAMP,
                CONSTRAINT check_different_locations CHECK (from_location_id != to_location_id),
                CONSTRAINT check_positive_quantity CHECK (quantity > 0)
            )
        """))
        print("✅ Created stock_transfers table")
        
        # Create indexes for better performance
        db.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_transfers_from_location 
            ON stock_transfers(from_location_id)
        """))
        
        db.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_transfers_to_location 
            ON stock_transfers(to_location_id)
        """))
        
        db.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_transfers_status 
            ON stock_transfers(status)
        """))
        
        db.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_transfers_product 
            ON stock_transfers(product_id)
        """))
        
        print("✅ Created indexes")
        
        # Create transfer statuses enum documentation
        print("\n📝 Transfer Status Flow:")
        print("   1. pending    - Transfer initiated, awaiting depot approval")
        print("   2. approved   - Depot approved, stock deducted from depot")
        print("   3. in_transit - On the way to destination")
        print("   4. received   - Received by destination, stock added")
        print("   5. cancelled  - Transfer cancelled")
        
        db.commit()
        
        print("\n" + "=" * 80)
        print("✅ Stock Transfers System Created Successfully!")
        print("\n💡 Features:")
        print("   - Track transfers from depot to retail stores")
        print("   - Conversion from bulk (cartons) to retail units")
        print("   - Multi-step approval workflow")
        print("   - Full audit trail with timestamps")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_transfers_table()
