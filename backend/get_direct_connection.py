"""
Get Direct Connection URL from Supabase
This script helps you switch from pooler to direct connection
"""
import os
from dotenv import load_dotenv

load_dotenv()

current_url = os.getenv("DATABASE_URL")

print("=" * 70)
print("🔍 CONNECTION ANALYSIS")
print("=" * 70)

if not current_url:
    print("❌ No DATABASE_URL found in .env file")
    exit(1)

print(f"\n📍 Current connection URL:")
print(f"   {current_url[:50]}...")

if 'pooler.supabase.com' in current_url:
    print("\n⚠️  You are using POOLER connection (pgBouncer)")
    print("   This routes through an extra proxy layer = SLOW")
    
    # Extract connection details
    parts = current_url.split('@')
    if len(parts) == 2:
        auth_part = parts[0].replace('postgresql://', '')
        host_part = parts[1]
        
        # Suggest direct connection
        direct_host = host_part.replace('.pooler.supabase.com', '.supabase.com')
        direct_host = direct_host.replace(':5432', ':6543')  # Different port
        
        suggested_url = f"postgresql://{auth_part}@{direct_host}"
        
        print("\n💡 RECOMMENDED: Switch to DIRECT connection")
        print("=" * 70)
        print("\n📋 STEPS TO FIX:")
        print("\n1. Go to Supabase Dashboard")
        print("   https://supabase.com/dashboard/project/YOUR_PROJECT/settings/database")
        print("\n2. Find 'Connection String' section")
        print("   - Click 'Direct connection' (NOT 'Session pooling')")
        print("   - Copy the connection string")
        print("\n3. Update your .env file:")
        print("   Replace DATABASE_URL with the direct connection string")
        print("\n4. Restart your backend server")
        
        print("\n" + "=" * 70)
        print("⚡ EXPECTED IMPROVEMENT:")
        print("   Current: 15-65 seconds per query")
        print("   After:   < 1 second per query")
        print("=" * 70)
        
elif 'db.' in current_url or ('.supabase.com:6543' in current_url or '.supabase.com:5432' in current_url):
    print("\n✅ You are using DIRECT connection - this is good!")
    print("   But queries are still slow. Other issues:")
    print("\n   1. Database might be paused (free tier)")
    print("   2. Network latency to your region")
    print("   3. RLS (Row Level Security) policies overhead")
    
    print("\n💡 SOLUTIONS:")
    print("   1. Keep database awake with periodic queries")
    print("   2. Consider upgrading to paid plan")
    print("   3. Review RLS policies for performance")
else:
    print("\n❓ Unknown connection type")
    print("   Review your DATABASE_URL configuration")

print()
