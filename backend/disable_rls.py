"""
Disable RLS policies for backend API access
Since FastAPI already handles all permissions, RLS is redundant and slow
"""
from sqlalchemy import text
from database import engine

def disable_rls():
    print("=" * 70)
    print("🔓 DISABLING ROW LEVEL SECURITY")
    print("=" * 70)
    print("\n⚠️  This will disable RLS on all tables")
    print("✅ Security is still enforced by FastAPI routes")
    print()
    
    response = input("Continue? (yes/no): ")
    if response.lower() != 'yes':
        print("❌ Aborted")
        return
    
    conn = engine.connect()
    
    try:
        tables = ['products', 'sales', 'activity_logs', 'users', 'locations']
        
        for table in tables:
            print(f"\n🔓 Disabling RLS on '{table}'...")
            
            # Disable RLS
            conn.execute(text(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;"))
            conn.commit()
            
            print(f"✅ RLS disabled on '{table}'")
        
        print("\n" + "=" * 70)
        print("✅ RLS DISABLED ON ALL TABLES")
        print("=" * 70)
        print("\n💡 Test your queries again - they should be MUCH faster!")
        print("   Run: python -c \"import time; from database import engine; ...\"")
        print()
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    disable_rls()
