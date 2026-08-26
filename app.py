import os
import json
import sqlite3
import random
import datetime
import shutil
from flask import Flask, request, jsonify, send_from_directory, render_template_string

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# On Vercel / serverless, root filesystem is read-only except /tmp
if os.environ.get('VERCEL') or os.environ.get('AWS_LAMBDA_FUNCTION_NAME') or not os.access(BASE_DIR, os.W_OK):
    DB_PATH = os.path.join('/tmp', 'perfumy.db')
    orig_db = os.path.join(BASE_DIR, 'perfumy.db')
    if os.path.exists(orig_db) and not os.path.exists(DB_PATH):
        try:
            shutil.copy2(orig_db, DB_PATH)
        except Exception:
            pass
else:
    DB_PATH = os.path.join(BASE_DIR, 'perfumy.db')

app = Flask(__name__, static_folder=BASE_DIR, static_url_path='')

# ==============================================================================
# DATABASE SETUP & SEEDING
# ==============================================================================

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Products Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            original_price REAL NOT NULL,
            rating REAL DEFAULT 4.8,
            review_count INTEGER DEFAULT 100,
            notes TEXT NOT NULL,
            badge TEXT,
            badge_type TEXT,
            image_url TEXT NOT NULL,
            description TEXT,
            stock INTEGER DEFAULT 50,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Orders Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL,
            customer_email TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            shipping_address TEXT NOT NULL,
            city TEXT NOT NULL,
            pincode TEXT NOT NULL,
            payment_method TEXT NOT NULL,
            items_json TEXT NOT NULL,
            subtotal REAL NOT NULL,
            delivery_fee REAL DEFAULT 0,
            total_amount REAL NOT NULL,
            status TEXT DEFAULT 'Confirmed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Newsletter Subscribers Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS subscribers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Contact Inquiries Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            subject TEXT,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Seed products if empty
    cursor.execute('SELECT COUNT(*) FROM products')
    count = cursor.fetchone()[0]

    if count == 0:
        seed_products = [
            (
                "Oud Royale",
                "Eau De Parfum",
                2499.0,
                3299.0,
                4.9,
                142,
                "Agarwood, Royal Amber & Kashmir Saffron",
                "Bestseller",
                "badge-gold",
                "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80",
                "An opulent blend of dark Cambodian agarwood enriched with warm golden amber and handpicked Kashmiri saffron.",
                35
            ),
            (
                "Velvet Rose",
                "Extrait De Parfum",
                1999.0,
                2599.0,
                5.0,
                98,
                "Damask Rose, Bourbon Vanilla & White Musk",
                "Trending",
                "badge-rose",
                "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80",
                "Intoxicating Turkish Damask rose layered over decadent bourbon vanilla and clean sensual musk.",
                42
            ),
            (
                "Aqua Sapphire",
                "Eau Fraîche",
                1799.0,
                2299.0,
                4.7,
                76,
                "Calabrian Bergamot, Sea Salt & Atlantic Cedar",
                "New Arrival",
                "badge-blue",
                "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=600&q=80",
                "Crisp ocean breeze harmonized with sparkling Italian bergamot and earthy coastal cedarwood.",
                60
            ),
            (
                "Golden Amber",
                "Pure Parfum",
                2299.0,
                2999.0,
                4.9,
                185,
                "Smoky Cardamom, Wild Honey & Mysore Sandalwood",
                "Limited Edition",
                "badge-amber",
                "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",
                "A captivating warm scent infused with authentic Mysore sandalwood, forest honey, and smoky spices.",
                20
            ),
            (
                "Santal Mystique",
                "Eau De Parfum",
                2199.0,
                2899.0,
                4.8,
                64,
                "Australian Sandalwood, Papyrus & Iris",
                "Popular",
                "badge-gold",
                "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=600&q=80",
                "Earthy, sophisticated woody profile accented by delicate iris petal notes and smoky papyrus.",
                28
            ),
            (
                "Citrus Noir",
                "Eau De Toilette",
                1599.0,
                1999.0,
                4.6,
                52,
                "Blood Orange, Black Pepper & Vetiver",
                "Fresh",
                "badge-blue",
                "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=600&q=80",
                "Energizing zest of Sicilian blood orange spiced with crushed peppercorns and dark smoky vetiver.",
                45
            )
        ]

        cursor.executemany('''
            INSERT INTO products (name, category, price, original_price, rating, review_count, notes, badge, badge_type, image_url, description, stock)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', seed_products)

    conn.commit()
    conn.close()

init_db()

# ==============================================================================
# REST API ENDPOINTS
# ==============================================================================

@app.route('/api/products', methods=['GET'])
def get_products():
    search = request.args.get('search', '').strip().lower()
    category = request.args.get('category', '').strip().lower()

    conn = get_db()
    cursor = conn.cursor()

    query = "SELECT * FROM products WHERE 1=1"
    params = []

    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(notes) LIKE ? OR LOWER(category) LIKE ?)"
        term = f"%{search}%"
        params.extend([term, term, term])

    if category and category != 'all':
        query += " AND LOWER(category) LIKE ?"
        params.append(f"%{category}%")

    query += " ORDER BY id ASC"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    products = [dict(row) for row in rows]
    return jsonify({"status": "success", "count": len(products), "products": products})


@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_product(product_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = cursor.fetchone()
    conn.close()

    if row:
        return jsonify({"status": "success", "product": dict(row)})
    return jsonify({"status": "error", "message": "Product not found"}), 404


@app.route('/api/orders', methods=['POST'])
def create_order():
    try:
        data = request.get_json(force=True)
        name = data.get('customer_name', '').strip()
        email = data.get('customer_email', '').strip()
        phone = data.get('customer_phone', '').strip()
        address = data.get('shipping_address', '').strip()
        city = data.get('city', 'Chennai').strip()
        pincode = data.get('pincode', '').strip()
        payment_method = data.get('payment_method', 'UPI / Online Payment')
        items = data.get('items', [])

        if not name or not phone or not address or not items:
            return jsonify({"status": "error", "message": "Please fill in all required delivery details and add items to cart."}), 400

        # Calculate subtotal and delivery fee in INR
        subtotal = sum(float(item.get('price', 0)) * int(item.get('quantity', 1)) for item in items)
        delivery_fee = 0.0 if subtotal >= 999.0 else 99.0
        total_amount = subtotal + delivery_fee

        order_number = f"PFM-{datetime.datetime.now().strftime('%Y%m%d')}-{random.randint(1000, 9999)}"

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO orders (order_number, customer_name, customer_email, customer_phone, shipping_address, city, pincode, payment_method, items_json, subtotal, delivery_fee, total_amount, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            order_number, name, email, phone, address, city, pincode, payment_method,
            json.dumps(items), subtotal, delivery_fee, total_amount, "Confirmed"
        ))
        conn.commit()
        order_id = cursor.lastrowid
        conn.close()

        return jsonify({
            "status": "success",
            "message": "Order successfully placed!",
            "order": {
                "id": order_id,
                "order_number": order_number,
                "customer_name": name,
                "total_amount": total_amount,
                "subtotal": subtotal,
                "delivery_fee": delivery_fee,
                "payment_method": payment_method,
                "currency": "INR",
                "estimated_delivery": (datetime.date.today() + datetime.timedelta(days=3)).strftime("%d %B, %Y")
            }
        }), 201

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route('/api/orders', methods=['GET'])
def get_orders():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders ORDER BY id DESC LIMIT 50")
    rows = cursor.fetchall()
    conn.close()

    orders = []
    for r in rows:
        order_dict = dict(r)
        try:
            order_dict['items'] = json.loads(order_dict['items_json'])
        except:
            order_dict['items'] = []
        orders.append(order_dict)

    return jsonify({"status": "success", "orders": orders})


@app.route('/api/subscribe', methods=['POST'])
def subscribe():
    try:
        data = request.get_json(force=True)
        email = data.get('email', '').strip().lower()

        if not email or '@' not in email:
            return jsonify({"status": "error", "message": "Please provide a valid email address."}), 400

        conn = get_db()
        cursor = conn.cursor()
        try:
            cursor.execute("INSERT INTO subscribers (email) VALUES (?)", (email,))
            conn.commit()
            conn.close()
            return jsonify({"status": "success", "message": "Welcome to Perfumy Private Club! Your 15% discount coupon is: LUXE15"}), 201
        except sqlite3.IntegrityError:
            conn.close()
            return jsonify({"status": "success", "message": "You are already subscribed to Perfumy Private Club! Use code LUXE15 on checkout."}), 200

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route('/api/contact', methods=['POST'])
def contact():
    try:
        data = request.get_json(force=True)
        name = data.get('name', '').strip()
        email = data.get('email', '').strip()
        phone = data.get('phone', '').strip()
        subject = data.get('subject', 'Customer Inquiry').strip()
        message = data.get('message', '').strip()

        if not name or not email or not message:
            return jsonify({"status": "error", "message": "Please fill in all required fields."}), 400

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO contact_messages (name, email, phone, subject, message)
            VALUES (?, ?, ?, ?, ?)
        ''', (name, email, phone, subject, message))
        conn.commit()
        conn.close()

        return jsonify({"status": "success", "message": "Thank you for contacting Perfumy. Our concierge team will reach out within 24 hours."}), 201

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route('/api/stats', methods=['GET'])
def get_stats():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM products")
    products_count = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*), COALESCE(SUM(total_amount), 0) FROM orders")
    orders_row = cursor.fetchone()
    orders_count = orders_row[0]
    total_revenue = orders_row[1]

    cursor.execute("SELECT COUNT(*) FROM subscribers")
    subscribers_count = cursor.fetchone()[0]

    conn.close()

    return jsonify({
        "status": "success",
        "products_count": products_count,
        "orders_count": orders_count,
        "total_revenue_inr": total_revenue,
        "subscribers_count": subscribers_count
    })


# ==============================================================================
# ADMIN DASHBOARD
# ==============================================================================

ADMIN_HTML = '''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Perfumy Atelier | Admin & Orders Dashboard</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        :root {
            --bg-dark: #0f1117;
            --bg-card: #181b24;
            --border: #262b3a;
            --gold: #c5a059;
            --text-light: #f3f4f6;
            --text-muted: #8c93a8;
            --green: #10b981;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Plus Jakarta Sans', sans-serif; background: var(--bg-dark); color: var(--text-light); padding: 2rem; }
        .container { max-width: 1200px; margin: 0 auto; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border); }
        .logo { font-family: 'Playfair Display', serif; font-size: 1.8rem; color: #fff; }
        .logo span { color: var(--gold); }
        .store-btn { background: var(--gold); color: #fff; text-decoration: none; padding: 0.6rem 1.2rem; border-radius: 99px; font-size: 0.85rem; font-weight: 600; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.5rem; margin-bottom: 2.5rem; }
        .stat-card { background: var(--bg-card); padding: 1.5rem; border-radius: 14px; border: 1px solid var(--border); }
        .stat-title { font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 0.5rem; }
        .stat-value { font-size: 1.9rem; font-weight: 700; color: #fff; }
        .stat-value.gold { color: var(--gold); }
        .section-title { font-size: 1.3rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem; }
        .table-wrap { background: var(--bg-card); border-radius: 14px; border: 1px solid var(--border); overflow-x: auto; margin-bottom: 3rem; }
        table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem; }
        th { padding: 1rem 1.2rem; background: rgba(0,0,0,0.2); color: var(--text-muted); font-weight: 600; border-bottom: 1px solid var(--border); }
        td { padding: 1rem 1.2rem; border-bottom: 1px solid var(--border); color: #e2e8f0; }
        tr:hover td { background: rgba(255,255,255,0.02); }
        .badge-status { background: rgba(16, 185, 129, 0.15); color: #34d399; padding: 0.25rem 0.65rem; border-radius: 99px; font-size: 0.75rem; font-weight: 600; }
        .empty-state { padding: 3rem; text-align: center; color: var(--text-muted); }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">Perfumy<span>.</span> Atelier Backend</div>
            <a href="/" class="store-btn"><i class="fa-solid fa-arrow-left"></i> Back to Storefront</a>
        </div>

        <div class="stats-grid" id="statsGrid">
            <div class="stat-card">
                <div class="stat-title">Total Orders</div>
                <div class="stat-value" id="totalOrders">...</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">Total Revenue</div>
                <div class="stat-value gold" id="totalRevenue">₹0</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">Fragrance Catalog</div>
                <div class="stat-value" id="totalProducts">...</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">VIP Club Members</div>
                <div class="stat-value" id="totalSubscribers">...</div>
            </div>
        </div>

        <h3 class="section-title"><i class="fa-solid fa-receipt"></i> Recent Orders (Live Database)</h3>
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Phone</th>
                        <th>Items & Qty</th>
                        <th>Amount (INR)</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody id="ordersTableBody">
                    <tr><td colspan="8" class="empty-state"><i class="fa-solid fa-spinner fa-spin"></i> Loading live orders from SQLite...</td></tr>
                </tbody>
            </table>
        </div>
    </div>

    <script>
        async function loadAdminData() {
            try {
                const statsRes = await fetch('/api/stats');
                const stats = await statsRes.json();
                document.getElementById('totalOrders').textContent = stats.orders_count;
                document.getElementById('totalRevenue').textContent = '₹' + Number(stats.total_revenue_inr).toLocaleString('en-IN');
                document.getElementById('totalProducts').textContent = stats.products_count;
                document.getElementById('totalSubscribers').textContent = stats.subscribers_count;

                const ordersRes = await fetch('/api/orders');
                const ordersData = await ordersRes.json();
                const tbody = document.getElementById('ordersTableBody');
                tbody.innerHTML = '';

                if (!ordersData.orders || ordersData.orders.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No orders placed yet. Place an order on the storefront to test!</td></tr>';
                    return;
                }

                ordersData.orders.forEach(o => {
                    const itemsSummary = o.items.map(i => `${i.name} (x${i.quantity})`).join(', ') || 'Custom item';
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td style="font-weight:600; color:var(--gold);">${o.order_number}</td>
                        <td>${o.customer_name}</td>
                        <td>${o.customer_phone}</td>
                        <td style="max-width:240px; font-size:0.85rem;">${itemsSummary}</td>
                        <td style="font-weight:700;">₹${Number(o.total_amount).toLocaleString('en-IN')}</td>
                        <td>${o.payment_method}</td>
                        <td><span class="badge-status">${o.status}</span></td>
                        <td style="color:var(--text-muted); font-size:0.8rem;">${o.created_at}</td>
                    `;
                    tbody.appendChild(tr);
                });
            } catch (err) {
                console.error(err);
            }
        }
        loadAdminData();
        setInterval(loadAdminData, 5000);
    </script>
</body>
</html>
'''

@app.route('/admin')
def admin_dashboard():
    return render_template_string(ADMIN_HTML)


# ==============================================================================
# STATIC & FRONTEND SERVING
# ==============================================================================

@app.route('/')
def serve_index():
    if os.path.exists(os.path.join(BASE_DIR, 'index.html')):
        return send_from_directory(BASE_DIR, 'index.html')
    return send_from_directory(BASE_DIR, 'intex.html')


@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory(BASE_DIR, path)


if __name__ == '__main__':
    print("✨ Perfumy Luxury Backend Server running on http://127.0.0.1:5000")
    print("📊 Admin & Live Orders Dashboard at http://127.0.0.1:5000/admin")
    app.run(host='0.0.0.0', port=5000, debug=True)

