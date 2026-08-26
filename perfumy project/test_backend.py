import sys
import io
import app
import json

# Ensure UTF-8 output on Windows console
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

def test_api():
    print("Testing Perfumy Backend APIs...")
    client = app.app.test_client()

    # Test GET products
    res = client.get('/api/products')
    assert res.status_code == 200, f"Products failed: {res.status_code}"
    data = res.get_json()
    assert data['status'] == 'success'
    assert len(data['products']) > 0
    print(f"[SUCCESS] Products API: Retrieved {len(data['products'])} luxury perfumes (Prices in INR)")

    # Test Search
    res = client.get('/api/products?search=oud')
    assert res.status_code == 200
    data = res.get_json()
    assert len(data['products']) >= 1
    print(f"[SUCCESS] Search API: Found {len(data['products'])} results for 'oud'")

    # Test Newsletter Subscription
    res = client.post('/api/subscribe', json={"email": "vip_test@perfumy.com"})
    assert res.status_code in [200, 201]
    print(f"[SUCCESS] Newsletter API: {res.get_json()['message']}")

    # Test Order Creation
    order_payload = {
        "customer_name": "Arun Kumar",
        "customer_phone": "9876543210",
        "customer_email": "arun@example.com",
        "shipping_address": "Flat 4B, Emerald Heights, Anna Nagar",
        "city": "Chennai",
        "pincode": "600040",
        "payment_method": "UPI (GPay / PhonePe)",
        "items": [
            {
                "id": 1,
                "name": "Oud Royale",
                "price": 2499,
                "quantity": 1
            },
            {
                "id": 2,
                "name": "Velvet Rose",
                "price": 1999,
                "quantity": 1
            }
        ]
    }
    res = client.post('/api/orders', json=order_payload)
    assert res.status_code == 201, f"Order failed: {res.get_json()}"
    order_data = res.get_json()['order']
    print(f"[SUCCESS] Order Checkout API: Order #{order_data['order_number']} created. Total: INR {order_data['total_amount']}")

    # Test Stats API
    res = client.get('/api/stats')
    assert res.status_code == 200
    stats = res.get_json()
    print(f"[SUCCESS] Stats API: {stats['orders_count']} orders, Total Revenue: INR {stats['total_revenue_inr']}")

    # Test Admin page
    res = client.get('/admin')
    assert res.status_code == 200
    print("[SUCCESS] Admin Portal: Loaded successfully")

    print("\nALL BACKEND TESTS PASSED SUCCESSFULLY!")

if __name__ == '__main__':
    test_api()

