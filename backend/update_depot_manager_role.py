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

def update_depot_manager_role():
    db = SessionLocal()
    try:
        print("\n🔧 Updating depot_manager role...")
        print("=" * 80)
        
        # Check current role
        result = db.execute(
            text("SELECT id, username, role FROM users WHERE username = 'depot_manager'")
        )
        depot_manager = result.fetchone()
        
        if not depot_manager:
            print("❌ depot_manager account not found!")
            return
        
        print(f"Current role: {depot_manager.role}")
        
        # Update role to 'worker'
        db.execute(
            text("UPDATE users SET role = 'worker' WHERE username = 'depot_manager'")
        )
        db.commit()
        
        # Verify update
        result = db.execute(
            text("SELECT username, role, name FROM users WHERE username = 'depot_manager'")
        )
        updated = result.fetchone()
        
        print(f"✅ Updated role to: {updated.role}")
        print("\n" + "=" * 80)
        print(f"📋 Depot Manager Account:")
        print(f"   Username: {updated.username}")
        print(f"   Name: {updated.name}")
        print(f"   Role: {updated.role} (subject to admin)")
        print("\n✅ Update complete!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    update_depot_manager_role()
