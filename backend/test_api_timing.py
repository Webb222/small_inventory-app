"""
API Endpoint Timing Test
Tests how long each API endpoint takes to respond
Helps identify slow endpoints causing Airtel network issues
"""
import time
import requests
from datetime import datetime

API_BASE_URL = "http://127.0.0.1:8000/api/v1"

# Test credentials (replace with actual test user)
USERNAME = "ikere"
PASSWORD = "ikere"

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

def test_endpoint(name, method, url, headers=None, data=None):
    """Test a single endpoint and return timing"""
    print(f"\n{'=' * 70}")
    print(f"Testing: {name}")
    print(f"URL: {url}")
    print(f"{'=' * 70}")
    
    try:
        start_time = time.time()
        
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=30)
        elif method == "POST":
            response = requests.post(url, headers=headers, json=data, timeout=30)
        else:
            print(f"❌ Unsupported method: {method}")
            return None
        
        elapsed = time.time() - start_time
        
        # Determine status
        if response.status_code == 200:
            status_icon = "✅"
        elif response.status_code == 401:
            status_icon = "🔐"
        else:
            status_icon = "⚠️"
        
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
        
        print(f"{status_icon} Status: {response.status_code}")
        print(f"{speed_icon} Time: {format_time(elapsed)} ({speed_label})")
        
        # Show response size
        content_length = len(response.content)
        if content_length > 1024 * 1024:
            size_str = f"{content_length / 1024 / 1024:.2f}MB"
        elif content_length > 1024:
            size_str = f"{content_length / 1024:.2f}KB"
        else:
            size_str = f"{content_length}B"
        print(f"📦 Response size: {size_str}")
        
        return {
            "name": name,
            "time": elapsed,
            "status": response.status_code,
            "size": content_length,
            "speed_label": speed_label
        }
        
    except requests.Timeout:
        print(f"❌ TIMEOUT after 30s!")
        return {"name": name, "time": 30, "status": "TIMEOUT", "size": 0, "speed_label": "TIMEOUT"}
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return {"name": name, "time": 0, "status": "ERROR", "size": 0, "speed_label": "ERROR"}

def main():
    print("\n" + "=" * 70)
    print("🔍 API ENDPOINT TIMING TEST")
    print("=" * 70)
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"Testing: {API_BASE_URL}")
    
    results = []
    
    # Step 1: Login and get token
    print("\n\n📝 STEP 1: Authentication")
    login_result = test_endpoint(
        "Login",
        "POST",
        f"{API_BASE_URL}/auth/login",
        data={"username": USERNAME, "password": PASSWORD}
    )
    results.append(login_result)
    
    if login_result["status"] != 200:
        print("\n❌ Login failed! Cannot continue tests.")
        return
    
    # Get token from response
    response = requests.post(
        f"{API_BASE_URL}/auth/login",
        json={"username": USERNAME, "password": PASSWORD}
    )
    token = response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    print(f"\n✅ Got authentication token")
    
    # Step 2: Test main endpoints
    print("\n\n📊 STEP 2: Testing Main Endpoints")
    
    # Products endpoints
    results.append(test_endpoint("Get All Products", "GET", f"{API_BASE_URL}/products/", headers))
    results.append(test_endpoint("Get Inventory (Location 2)", "GET", f"{API_BASE_URL}/inventory/?location_id=2", headers))
    
    # Locations
    results.append(test_endpoint("Get Locations", "GET", f"{API_BASE_URL}/locations/", headers))
    
    # Sales
    results.append(test_endpoint("Get Sales", "GET", f"{API_BASE_URL}/sales/", headers))
    
    # Transfers
    results.append(test_endpoint("Get Transfers", "GET", f"{API_BASE_URL}/transfers/", headers))
    
    # Users
    results.append(test_endpoint("Get Users", "GET", f"{API_BASE_URL}/users/", headers))
    
    # Activity Logs
    results.append(test_endpoint("Get Activity Logs", "GET", f"{API_BASE_URL}/activity-logs/", headers))
    
    # Summary Report
    print("\n\n" + "=" * 70)
    print("📊 SUMMARY REPORT")
    print("=" * 70)
    
    # Sort by time
    sorted_results = sorted([r for r in results if r["time"] > 0], key=lambda x: x["time"], reverse=True)
    
    print("\n🔥 SLOWEST ENDPOINTS:")
    for i, result in enumerate(sorted_results[:5], 1):
        print(f"  {i}. {result['name']}: {format_time(result['time'])} ({result['speed_label']})")
    
    print("\n🚀 FASTEST ENDPOINTS:")
    for i, result in enumerate(reversed(sorted_results[-5:]), 1):
        print(f"  {i}. {result['name']}: {format_time(result['time'])} ({result['speed_label']})")
    
    # Calculate averages
    total_time = sum(r["time"] for r in results if r["time"] > 0)
    avg_time = total_time / len([r for r in results if r["time"] > 0])
    
    print(f"\n📈 STATISTICS:")
    print(f"  Total endpoints tested: {len(results)}")
    print(f"  Average response time: {format_time(avg_time)}")
    print(f"  Total time for all calls: {format_time(total_time)}")
    
    # Identify issues
    slow_endpoints = [r for r in results if r["time"] > 3]
    if slow_endpoints:
        print(f"\n⚠️  WARNING: {len(slow_endpoints)} endpoint(s) are SLOW (>3s):")
        for r in slow_endpoints:
            print(f"     - {r['name']}: {format_time(r['time'])}")
    else:
        print(f"\n✅ All endpoints are responding reasonably fast!")
    
    print("\n" + "=" * 70)
    print(f"Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 70)

if __name__ == "__main__":
    main()
