"""
Add is_active column to users table
Run this once to update the database schema
"""
from sqlalchemy import text
from database import engine

def add_is_active_column():
    print("=" * 70)
    print("Adding is_active column to users table...")
    print("=" * 70)
    
    with engine.connect() as conn:
        try:
            # Check if column already exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='users' AND column_name='is_active'
            """))
            
            if result.fetchone():
                print("✅ Column 'is_active' already exists")
                return
            
            # Add is_active column (default TRUE for existing users)
            print("Adding is_active column...")
            conn.execute(text("""
                ALTER TABLE users 
                ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE
            """))
            conn.commit()
            
            print("✅ Successfully added is_active column")
            print("   All existing users are set to active by default")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            conn.rollback()

if __name__ == "__main__":
    add_is_active_column()
    print("\n✅ Database migration complete!")
    print("   You can now manage user account status from admin panel")
