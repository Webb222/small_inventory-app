"""
Diagnose database connection issues
"""
import time
import socket
from urllib.parse import urlparse
from database import engine
from sqlalchemy import text

def test_dns_resolution():
    """Test DNS resolution speed"""
    print("\n🌐 Testing DNS Resolution...")
    hostname = "aws-1-eu-west-1.pooler.supabase.com"
    
    start = time.time()
    try:
        ip = socket.gethostbyname(hostname)
        elapsed = time.time() - start
        print(f"✅ DNS Resolution: {elapsed:.2f}s -> {ip}")
        return elapsed
    except Exception as e:
        print(f"❌ DNS Resolution failed: {e}")
        return None

def test_tcp_connection():
    """Test raw TCP connection speed"""
    print("\n🔌 Testing TCP Connection...")
    hostname = "aws-1-eu-west-1.pooler.supabase.com"
    port = 5432
    
    start = time.time()
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(10)
        sock.connect((hostname, port))
        elapsed = time.time() - start
        sock.close()
        print(f"✅ TCP Connection: {elapsed:.2f}s")
        return elapsed
    except Exception as e:
        print(f"❌ TCP Connection failed: {e}")
        return None

def test_db_connection():
    """Test database connection speed"""
    print("\n🗄️  Testing Database Connection...")
    
    start = time.time()
    try:
        conn = engine.connect()
        elapsed = time.time() - start
        print(f"✅ DB Connection: {elapsed:.2f}s")
        conn.close()
        return elapsed
    except Exception as e:
        print(f"❌ DB Connection failed: {e}")
        return None

def test_simple_query():
    """Test simple query speed"""
    print("\n📊 Testing Simple Query (SELECT 1)...")
    
    start = time.time()
    try:
        conn = engine.connect()
        result = conn.execute(text("SELECT 1"))
        result.fetchone()
        elapsed = time.time() - start
        print(f"✅ Simple Query: {elapsed:.2f}s")
        conn.close()
        return elapsed
    except Exception as e:
        print(f"❌ Simple Query failed: {e}")
        return None

def test_products_query():
    """Test products query speed"""
    print("\n📦 Testing Products Query...")
    
    start = time.time()
    try:
        conn = engine.connect()
        result = conn.execute(text("SELECT * FROM products"))
        products = result.fetchall()
        elapsed = time.time() - start
        print(f"✅ Products Query: {elapsed:.2f}s ({len(products)} rows)")
        conn.close()
        return elapsed
    except Exception as e:
        print(f"❌ Products Query failed: {e}")
        return None

def test_connection_reuse():
    """Test if connection reuse is faster"""
    print("\n🔄 Testing Connection Reuse...")
    
    try:
        conn = engine.connect()
        
        # First query
        start = time.time()
        result = conn.execute(text("SELECT * FROM products"))
        result.fetchall()
        first_query = time.time() - start
        print(f"  First query: {first_query:.2f}s")
        
        # Second query on same connection
        start = time.time()
        result = conn.execute(text("SELECT * FROM products"))
        result.fetchall()
        second_query = time.time() - start
        print(f"  Second query (reused connection): {second_query:.2f}s")
        
        conn.close()
        
        speedup = first_query / second_query if second_query > 0 else 0
        print(f"✅ Speedup: {speedup:.1f}x faster on reuse")
        
        return first_query, second_query
    except Exception as e:
        print(f"❌ Connection reuse test failed: {e}")
        return None, None

def main():
    print("=" * 60)
    print("🔍 DATABASE CONNECTION DIAGNOSTICS")
    print("=" * 60)
    
    # Run all tests
    dns_time = test_dns_resolution()
    tcp_time = test_tcp_connection()
    db_time = test_db_connection()
    simple_time = test_simple_query()
    products_time = test_products_query()
    first_time, second_time = test_connection_reuse()
    
    # Summary
    print("\n" + "=" * 60)
    print("📋 SUMMARY")
    print("=" * 60)
    
    if dns_time and dns_time > 1:
        print("⚠️  DNS resolution is SLOW (>1s)")
    
    if tcp_time and tcp_time > 2:
        print("⚠️  TCP connection is SLOW (>2s)")
        print("   → Likely network latency or firewall issues")
    
    if db_time and db_time > 5:
        print("⚠️  Database connection is EXTREMELY SLOW (>5s)")
        print("   → Supabase database might be paused/sleeping")
        print("   → Consider upgrading plan or using direct connection")
    
    if simple_time and products_time:
        overhead = products_time - simple_time
        if overhead > 2:
            print(f"⚠️  Query execution overhead: {overhead:.2f}s")
            print("   → Consider adding indexes or checking RLS policies")
    
    if first_time and second_time and second_time < 1:
        print("✅ Connection reuse works well - keep connections alive!")
    
    print("\n💡 RECOMMENDATIONS:")
    
    if db_time and db_time > 10:
        print("1. ✨ Switch to direct connection (non-pooler URL)")
        print("   Get it from: Supabase Dashboard → Settings → Database → Connection String (Direct)")
        print("2. ⏰ Keep database active with periodic queries")
        print("3. 💰 Consider upgrading to paid plan (no pause)")
    
    if tcp_time and tcp_time > 2:
        print("4. 🌍 Check if EU-West-1 is optimal region for you")
        print("5. 🔥 Use connection pooling (already configured)")
    
    print("\n" + "=" * 60)

if __name__ == "__main__":
    main()
