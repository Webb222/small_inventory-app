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

def add_is_depot_column():
    db = SessionLocal()
    try:
        print("\n🔄 Adding is_depot column to locations table...")
        
        # Check if column exists
        result = db.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='locations' AND column_name='is_depot'
        """))
        
        if result.fetchone():
            print("✅ Column is_depot already exists!")
            return
        
        # Add column
        db.execute(text("""
            ALTER TABLE locations 
            ADD COLUMN is_depot BOOLEAN NOT NULL DEFAULT FALSE
        """))
        db.commit()
        
        print("✅ Successfully added is_depot column to locations table")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    add_is_depot_column()
