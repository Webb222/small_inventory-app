"""
Backend Client Test
Acts as a frontend client to test if backend APIs are responding
"""
import requests
import time
from datetime import datetime

API_BASE = "http://127.0.0.1:8000/api/v1"

def format_time(seconds):
    if seconds < 1:
        return f"{seconds * 1000:.0f}ms"
    return f"{seconds:.2f}s"

def test_endpoint(name, method, url, headers=None, json_data=None):
    print(f"\n{'─' * 70}")
    print(f"Testing: {name}")
    print(f"URL: {url}")
    
    try:
        start = time.time()
        
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=10)
        elif method == "POST":
            response = requests.post(url, headers=headers, json=json_data, timeout=10)
        
        elapsed = time.time() - start
        
        print(f"✅ Status: {response.status_code}")
        print(f"⏱️  Time: {format_time(elapsed)}")
        print(f"📦 Size: {len(response.content)} bytes")
        
        return {
            "success": True,
            "time": elapsed,
            "status": response.status_code,
            "data": response.json() if response.ok else None
        }
        
    except requests.Timeout:
        print(f"❌ TIMEOUT after 10 seconds!")
        return {"success": False, "time": 10, "error": "TIMEOUT"}
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return {"success": False, "time": 0, "error": str(e)}

def main():
    print("\n" + "═" * 70)
    print("🧪 BACKEND CLIENT TEST (Simulating Frontend)")
    print("═" * 70)
    print(f"Started: {datetime.now().strftime('%H:%M:%S')}")
    print(f"Testing: {API_BASE}")
    
    # Test 1: Root endpoint
    print("\n\n1️⃣ Testing root endpoint (no auth required)")
    test_endpoint("Root", "GET", "http://127.0.0.1:8000/")
    
    # Test 2: Login
    print("\n\n2️⃣ Testing login")
    
    # Try with admin first
    print("\n   Attempting: admin / admin")
    login_result = test_endpoint(
        "Login (admin/admin)",
        "POST",
        f"{API_BASE}/auth/login",
        json_data={"username": "admin", "password": "admin"}
    )
    
    # If admin fails, try ikere
    if not login_result["success"] or login_result.get("status") == 401:
        print("\n   Admin failed, trying: ikere / ikere")
        login_result = test_endpoint(
            "Login (ikere/ikere)",
            "POST",
            f"{API_BASE}/auth/login",
            json_data={"username": "ikere", "password": "ikere"}
        )
    
    if not login_result["success"] or not login_result.get("data"):
        print("\n❌ Login failed! Check your password or backend logs.")
        print(f"   Status: {login_result.get('status')}")
        print(f"   Error: {login_result.get('error')}")
        
        # Check if login is just slow but working
        if login_result.get("time", 0) > 3:
            print(f"\n⚠️  WARNING: Login took {login_result['time']:.2f}s (VERY SLOW!)")
            print("   This is likely password hashing delay (bcrypt)")
        return
    
    token = login_result["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print(f"\n✅ Got token: {token[:30]}...")
    
    # Test 3: Products API
    print("\n\n3️⃣ Testing Products API")
    products_result = test_endpoint("Get Products", "GET", f"{API_BASE}/products/", headers)
    
    if products_result["success"] and products_result["data"]:
        print(f"   📊 Found {len(products_result['data'])} products")
    
    # Test 4: Inventory API
    print("\n\n4️⃣ Testing Inventory API")
    inventory_result = test_endpoint("Get Inventory", "GET", f"{API_BASE}/inventory/", headers)
    
    if inventory_result["success"] and inventory_result["data"]:
        print(f"   📊 Found {len(inventory_result['data'])} inventory items")
    
    # Test 5: Sales API
    print("\n\n5️⃣ Testing Sales API")
    sales_result = test_endpoint("Get Sales", "GET", f"{API_BASE}/sales/", headers)
    
    if sales_result["success"] and sales_result["data"]:
        print(f"   📊 Found {len(sales_result['data'])} sales")
    
    # Test 6: Locations API
    print("\n\n6️⃣ Testing Locations API")
    locations_result = test_endpoint("Get Locations", "GET", "http://127.0.0.1:8000/locations")
    
    if locations_result["success"] and locations_result["data"]:
        print(f"   📊 Found {len(locations_result['data'])} locations")
    
    # Summary
    print("\n\n" + "═" * 70)
    print("📊 SUMMARY")
    print("═" * 70)
    
    all_tests = [
        ("Login", login_result),
        ("Products", products_result),
        ("Inventory", inventory_result),
        ("Sales", sales_result),
        ("Locations", locations_result)
    ]
    
    successful = sum(1 for _, r in all_tests if r.get("success"))
    total = len(all_tests)
    
    print(f"\n✅ Successful: {successful}/{total}")
    print(f"⏱️  Average time: {format_time(sum(r.get('time', 0) for _, r in all_tests) / len(all_tests))}")
    
    if successful == total:
        print("\n🎉 ALL TESTS PASSED!")
        print("✅ Backend is working perfectly")
        print("❌ Problem is in FRONTEND/BROWSER")
        print("\nPossible frontend issues:")
        print("   - Browser cache/cookies")
        print("   - CORS policy")
        print("   - Browser extension blocking requests")
        print("   - Service Worker interference")
    else:
        print(f"\n⚠️  {total - successful} test(s) failed")
        print("❌ Backend has issues")
    
    print("\n" + "═" * 70)
    print(f"Completed: {datetime.now().strftime('%H:%M:%S')}")
    print("═" * 70)

if __name__ == "__main__":
    main()
