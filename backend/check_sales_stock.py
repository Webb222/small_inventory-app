"""
Check if sales are recording stock_before and stock_after values
"""
import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

def check_sales():
    with engine.connect() as conn:
        print("🔍 Checking recent sales with stock tracking...\n")
        
        result = conn.execute(text("""
            SELECT 
                id,
                invoice_number,
                product_name,
                quantity,
                stock_before,
                stock_after,
                total_amount,
                sale_date
            FROM sales
            ORDER BY sale_date DESC
            LIMIT 5;
        """))
        
        print("📋 Recent Sales:")
        print("-" * 100)
        
        for row in result:
            print(f"ID: {row[0]}")
            print(f"Invoice: {row[1]}")
            print(f"Product: {row[2]}")
            print(f"Quantity: {row[3]}")
            print(f"Stock Before: {row[4]} ⬅️ {'✅ OK' if row[4] is not None else '❌ NULL'}")
            print(f"Stock After: {row[5]} ⬅️ {'✅ OK' if row[5] is not None else '❌ NULL'}")
            print(f"Total: ₦{row[6]}")
            print(f"Date: {row[7]}")
            print("-" * 100)

if __name__ == "__main__":
    check_sales()
