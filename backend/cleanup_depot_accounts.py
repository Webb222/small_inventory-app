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

def cleanup_depot_accounts():
    db = SessionLocal()
    try:
        print("\n🔍 Checking depot accounts...")
        print("=" * 80)
        
        # Check all depot-related accounts
        result = db.execute(
            text("""
                SELECT id, username, name, email, role, location_id 
                FROM users 
                WHERE role = 'depot' OR username LIKE '%depot%'
                ORDER BY username
            """)
        )
        
        accounts = result.fetchall()
        
        if not accounts:
            print("ℹ️  No depot accounts found")
            return
        
        print(f"Found {len(accounts)} depot account(s):\n")
        for account in accounts:
            print(f"  - {account.username} ({account.name}) - ID: {account.id}")
        
        print("\n" + "=" * 80)
        
        # Delete depot_worker if exists
        result = db.execute(
            text("SELECT id, username FROM users WHERE username = 'depot_worker'")
        )
        depot_worker = result.fetchone()
        
        if depot_worker:
            print(f"\n🗑️  Removing depot_worker account (ID: {depot_worker.id})...")
            db.execute(
                text("DELETE FROM users WHERE username = 'depot_worker'")
            )
            db.commit()
            print("✅ depot_worker account removed")
        else:
            print("\nℹ️  No depot_worker account found (already clean)")
        
        # Verify only depot_manager remains
        print("\n" + "=" * 80)
        print("📋 Final depot accounts:")
        result = db.execute(
            text("""
                SELECT username, name, email, role 
                FROM users 
                WHERE role = 'depot' OR username LIKE '%depot%'
                ORDER BY username
            """)
        )
        
        final_accounts = result.fetchall()
        if final_accounts:
            for account in final_accounts:
                print(f"  ✅ {account.username} ({account.name}) - {account.email}")
        else:
            print("  ⚠️  No depot accounts found!")
        
        print("\n✅ Cleanup complete!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    cleanup_depot_accounts()
