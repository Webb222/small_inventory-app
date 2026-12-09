"""
Check RLS policies that might be slowing down queries
"""
from sqlalchemy import text
from database import engine

def check_rls_policies():
    print("=" * 70)
    print("🔒 CHECKING ROW LEVEL SECURITY (RLS) POLICIES")
    print("=" * 70)
    
    conn = engine.connect()
    
    # Check if RLS is enabled on tables
    print("\n📊 RLS Status on Tables:")
    result = conn.execute(text("""
        SELECT 
            schemaname,
            tablename,
            rowsecurity as rls_enabled
        FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename IN ('products', 'sales', 'activity_logs', 'users', 'locations')
        ORDER BY tablename;
    """))
    
    for row in result:
        status = "🔒 ENABLED" if row.rls_enabled else "🔓 DISABLED"
        print(f"  {row.tablename:20} {status}")
    
    # Check policies on products table
    print("\n📋 Policies on 'products' table:")
    result = conn.execute(text("""
        SELECT 
            polname as policy_name,
            polcmd as command,
            qual as using_expression
        FROM pg_policy
        WHERE polrelid = 'products'::regclass
        ORDER BY polname;
    """))
    
    policies = result.fetchall()
    if policies:
        for policy in policies:
            print(f"\n  Policy: {policy.policy_name}")
            print(f"  Command: {policy.command}")
            print(f"  Expression: {policy.using_expression}")
    else:
        print("  ✅ No RLS policies found")
    
    # Check policies on sales table
    print("\n📋 Policies on 'sales' table:")
    result = conn.execute(text("""
        SELECT 
            polname as policy_name,
            polcmd as command,
            qual as using_expression
        FROM pg_policy
        WHERE polrelid = 'sales'::regclass
        ORDER BY polname;
    """))
    
    policies = result.fetchall()
    if policies:
        for policy in policies:
            print(f"\n  Policy: {policy.policy_name}")
            print(f"  Command: {policy.command}")
            print(f"  Expression: {policy.using_expression}")
    else:
        print("  ✅ No RLS policies found")
    
    conn.close()
    
    print("\n" + "=" * 70)
    print("💡 ANALYSIS")
    print("=" * 70)
    print("""
RLS policies using auth.jwt() are SLOW because:
1. They parse JWT on every row (not query) checked
2. Supabase's auth.jwt() function has overhead
3. For 13 products, it runs 13 times per query

SOLUTION: Handle permissions in application layer (FastAPI)
- Your FastAPI routes already check user roles
- RLS adds redundant overhead
- Consider disabling RLS for backend API access
    """)

if __name__ == "__main__":
    check_rls_policies()
