"""
Test Sales API to verify response includes stock_before and stock_after
"""
import requests
import json

# First, login to get token
login_url = "http://127.0.0.1:8000/auth/login"
login_data = {
    "username": "israeal",  # Update with actual username
    "password": "1234"      # Update with actual password
}

print("🔐 Logging in...")
login_response = requests.post(login_url, data=login_data)

if login_response.status_code == 200:
    token = login_response.json()['access_token']
    print(f"✅ Login successful! Token: {token[:20]}...\n")
    
    # Now fetch sales
    sales_url = "http://127.0.0.1:8000/sales/"
    headers = {
        "Authorization": f"Bearer {token}"
    }
    
    print("📡 Fetching sales...")
    sales_response = requests.get(sales_url, headers=headers)
    
    if sales_response.status_code == 200:
        sales = sales_response.json()
        print(f"✅ Found {len(sales)} sales\n")
        
        if sales:
            print("📋 First Sale Details:")
            print("-" * 80)
            first_sale = sales[0]
            print(json.dumps(first_sale, indent=2))
            print("-" * 80)
            
            # Check if stock fields are present
            if 'stock_before' in first_sale and 'stock_after' in first_sale:
                print(f"\n✅ stock_before: {first_sale['stock_before']}")
                print(f"✅ stock_after: {first_sale['stock_after']}")
            else:
                print("\n❌ stock_before and stock_after NOT in response!")
                print(f"Available fields: {list(first_sale.keys())}")
    else:
        print(f"❌ Failed to fetch sales: {sales_response.status_code}")
        print(sales_response.text)
else:
    print(f"❌ Login failed: {login_response.status_code}")
    print(login_response.text)
