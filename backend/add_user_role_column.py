"""
Add user_role column to activity_logs table
"""
from sqlalchemy import text
from database import engine

def add_user_role_column():
    """Add user_role column and rename created_at to timestamp"""
    
    print("\n" + "="*60)
    print("🔧 UPDATING ACTIVITY_LOGS TABLE")
    print("="*60 + "\n")
    
    with engine.connect() as conn:
        try:
            # Check if column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='activity_logs' AND column_name='user_role'
            """))
            
            if result.fetchone():
                print("✅ Column 'user_role' already exists")
            else:
                print("➕ Adding 'user_role' column...")
                conn.execute(text("""
                    ALTER TABLE activity_logs 
                    ADD COLUMN user_role VARCHAR(50)
                """))
                conn.commit()
                print("✅ Column 'user_role' added")
            
            # Check if we need to rename created_at to timestamp
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='activity_logs' AND column_name='created_at'
            """))
            
            if result.fetchone():
                print("🔄 Renaming 'created_at' to 'timestamp'...")
                conn.execute(text("""
                    ALTER TABLE activity_logs 
                    RENAME COLUMN created_at TO timestamp
                """))
                conn.commit()
                print("✅ Column renamed to 'timestamp'")
            else:
                print("✅ Column 'timestamp' already exists")
            
            print("\n" + "="*60)
            print("✅ DATABASE UPDATED SUCCESSFULLY")
            print("="*60 + "\n")
            
        except Exception as e:
            print(f"\n❌ Error updating database: {e}")
            conn.rollback()
            raise

if __name__ == "__main__":
    add_user_role_column()
