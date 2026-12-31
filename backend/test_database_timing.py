"""
Database Query Timing Test
Tests how long it takes to connect and query Supabase database
Helps identify if Airtel network is slowing down database queries
"""
import time
from datetime import datetime
from sqlalchemy import text
from database import SessionLocal, engine

def format_time(seconds):
    """Format seconds into human readable format"""
    if seconds < 1:
        return f"{seconds * 1000:.0f}ms"
    elif seconds < 60:
        return f"{seconds:.2f}s"
    else:
        minutes = int(seconds // 60)
        secs = seconds % 60
        return f"{minutes}m {secs:.1f}s"

def test_query(name, query, db):
    """Test a single database query and return timing"""
    print(f"\n{'─' * 70}")
    print(f"Testing: {name}")
    print(f"{'─' * 70}")
    
    try:
        start_time = time.time()
        result = db.execute(text(query))
        rows = result.fetchall()
        elapsed = time.time() - start_time
        
        # Analyze speed
        if elapsed < 0.5:
            speed_icon = "🚀"
            speed_label = "FAST"
        elif elapsed < 2:
            speed_icon = "⏱️"
            speed_label = "OK"
        elif elapsed < 5:
            speed_icon = "🐢"
            speed_label = "SLOW"
        else:
            speed_icon = "🔥"
            speed_label = "CRITICAL"
        
        print(f"✅ Query completed")
        print(f"{speed_icon} Time: {format_time(elapsed)} ({speed_label})")
        print(f"📊 Rows returned: {len(rows)}")
        
        return {
            "name": name,
            "time": elapsed,
            "rows": len(rows),
            "speed_label": speed_label,
            "success": True
        }
        
    except Exception as e:
        elapsed = time.time() - start_time
        print(f"❌ ERROR after {format_time(elapsed)}: {e}")
        return {
            "name": name,
            "time": elapsed,
            "rows": 0,
            "speed_label": "ERROR",
            "success": False
        }

def main():
    print("\n" + "═" * 70)
    print("🔍 DATABASE QUERY TIMING TEST")
    print("═" * 70)
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"Database: Supabase PostgreSQL (via Airtel network)")
    
    results = []
    
    # Test 1: Initial connection
    print("\n\n📝 STEP 1: Testing Initial Database Connection")
    print("This measures cold start time (Airtel DNS + connection)")
    
    connection_start = time.time()
    try:
        db = SessionLocal()
        connection_time = time.time() - connection_start
        print(f"✅ Connected to database in {format_time(connection_time)}")
        
        if connection_time > 5:
            print("🔥 CRITICAL: Connection took over 5 seconds!")
            print("   This is likely Airtel network delay")
        elif connection_time > 2:
            print("🐢 SLOW: Connection is slow")
        else:
            print("🚀 FAST: Connection is good")
            
    except Exception as e:
        print(f"❌ FAILED to connect: {e}")
        return
    
    # Test 2: Simple queries
    print("\n\n📊 STEP 2: Testing Simple Queries")
    
    results.append(test_query(
        "Count Products",
        "SELECT COUNT(*) FROM products",
        db
    ))
    
    results.append(test_query(
        "Count Master Products",
        "SELECT COUNT(*) FROM master_products",
        db
    ))
    
    results.append(test_query(
        "Count Product Inventory",
        "SELECT COUNT(*) FROM product_inventory",
        db
    ))
    
    results.append(test_query(
        "Count Locations",
        "SELECT COUNT(*) FROM locations",
        db
    ))
    
    results.append(test_query(
        "Count Users",
        "SELECT COUNT(*) FROM users",
        db
    ))
    
    results.append(test_query(
        "Count Sales",
        "SELECT COUNT(*) FROM sales",
        db
    ))
    
    results.append(test_query(
        "Count Transfers",
        "SELECT COUNT(*) FROM stock_transfers",
        db
    ))
    
    # Test 3: Complex queries (with JOINs)
    print("\n\n🔗 STEP 3: Testing Complex Queries (JOINs)")
    
    results.append(test_query(
        "Get Products with Inventory (JOINs)",
        """
        SELECT pi.*, mp.name, mp.sku, l.name as location_name
        FROM product_inventory pi
        JOIN master_products mp ON pi.master_product_id = mp.id
        JOIN locations l ON pi.location_id = l.id
        LIMIT 100
        """,
        db
    ))
    
    results.append(test_query(
        "Get Sales with Product Names",
        """
        SELECT s.*, p.name as product_name
        FROM sales s
        LEFT JOIN products p ON s.product_id = p.id
        LIMIT 100
        """,
        db
    ))
    
    results.append(test_query(
        "Get Transfers with Details",
        """
        SELECT st.*, mp.name as product_name, l1.name as from_location, l2.name as to_location
        FROM stock_transfers st
        JOIN master_products mp ON st.master_product_id = mp.id
        JOIN locations l1 ON st.from_location_id = l1.id
        JOIN locations l2 ON st.to_location_id = l2.id
        LIMIT 100
        """,
        db
    ))
    
    # Test 4: Multiple consecutive queries (connection reuse)
    print("\n\n🔄 STEP 4: Testing Consecutive Queries (Connection Reuse)")
    print("This checks if the second query is faster (connection pooling)")
    
    consecutive_times = []
    for i in range(5):
        start = time.time()
        db.execute(text("SELECT COUNT(*) FROM products"))
        elapsed = time.time() - start
        consecutive_times.append(elapsed)
        print(f"  Query {i+1}: {format_time(elapsed)}")
    
    # Close connection
    db.close()
    
    # Summary Report
    print("\n\n" + "═" * 70)
    print("📊 SUMMARY REPORT")
    print("═" * 70)
    
    successful_results = [r for r in results if r["success"]]
    
    if successful_results:
        # Sort by time
        sorted_results = sorted(successful_results, key=lambda x: x["time"], reverse=True)
        
        print("\n🔥 SLOWEST QUERIES:")
        for i, result in enumerate(sorted_results[:5], 1):
            print(f"  {i}. {result['name']}: {format_time(result['time'])} ({result['speed_label']})")
        
        print("\n🚀 FASTEST QUERIES:")
        for i, result in enumerate(reversed(sorted_results[-5:]), 1):
            print(f"  {i}. {result['name']}: {format_time(result['time'])} ({result['speed_label']})")
        
        # Calculate averages
        total_time = sum(r["time"] for r in successful_results)
        avg_time = total_time / len(successful_results)
        
        print(f"\n📈 STATISTICS:")
        print(f"  Initial connection time: {format_time(connection_time)}")
        print(f"  Total queries tested: {len(successful_results)}")
        print(f"  Average query time: {format_time(avg_time)}")
        print(f"  Total time for all queries: {format_time(total_time)}")
        print(f"  First consecutive query: {format_time(consecutive_times[0])}")
        print(f"  Avg consecutive queries: {format_time(sum(consecutive_times[1:]) / len(consecutive_times[1:]))}")
        
        # Identify issues
        slow_queries = [r for r in successful_results if r["time"] > 3]
        if slow_queries:
            print(f"\n⚠️  WARNING: {len(slow_queries)} query(ies) are SLOW (>3s):")
            for r in slow_queries:
                print(f"     - {r['name']}: {format_time(r['time'])}")
        
        # Overall diagnosis
        print("\n🔍 DIAGNOSIS:")
        if connection_time > 5:
            print("  🔥 CRITICAL: Initial connection is very slow")
            print("     → Likely Airtel network DNS/routing issue")
            print("     → Consider using connection pooling in production")
        elif avg_time > 2:
            print("  🐢 SLOW: Queries are generally slow")
            print("     → Network latency between you and Supabase")
            print("     → Consider caching frequently accessed data")
        elif connection_time > 2 and avg_time < 1:
            print("  ⚠️  Cold start issue: First connection slow, queries fast")
            print("     → Keep connections alive with connection pooling")
        else:
            print("  ✅ Database performance is GOOD")
            print("     → Network and database are responding well")
    
    print("\n" + "═" * 70)
    print(f"Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("═" * 70)

if __name__ == "__main__":
    main()
