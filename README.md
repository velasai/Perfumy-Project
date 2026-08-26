# Perfumy Project

Perfumy is a responsive full-stack perfume storefront built with HTML, CSS, JavaScript, Python, Flask, and SQLite. It includes a customer-facing shopping experience, cart and checkout flows, newsletter signup, contact submission, and an admin dashboard for viewing orders and store statistics.

## Features

- Responsive luxury perfume storefront for desktop and mobile screens
- Product catalogue with search and category filtering
- Product detail views with pricing, ratings, notes, stock, and descriptions
- Client-side shopping cart backed by browser `localStorage`
- Checkout form with order creation through the Flask API
- Newsletter subscription and contact form endpoints
- Admin dashboard at `/admin` for orders and store statistics
- Seed data that creates the initial product catalogue automatically
- Vercel-compatible Flask serverless entry point

## Technology Stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript
- **Backend:** Python 3, Flask
- **Database:** SQLite
- **Deployment:** Vercel serverless Python function
- **Testing:** Python smoke-test script in `test_backend.py`

## Project Structure

```text
.
├── api/
│   └── index.py          # Vercel entry point that exports the Flask app
├── app.py                # Flask application, routes, database setup, and admin view
├── app.js                # Frontend state, catalogue, cart, and API integration
├── index.html            # Main storefront page
├── style.css             # Storefront styling and responsive layout
├── test_backend.py       # Backend API smoke tests
├── requirements.txt      # Python dependencies
├── vercel.json           # Vercel routing configuration
├── .vercelignore         # Files excluded from Vercel uploads
└── .gitignore            # Local and generated files excluded from Git
```

## Run Locally

### Prerequisites

- Python 3.10 or newer
- `pip`

### Setup

```bash
git clone https://github.com/velasai/Perfumy-Project.git
cd Perfumy-Project
python -m venv .venv
```

Activate the virtual environment:

**Windows PowerShell**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS/Linux**

```bash
source .venv/bin/activate
```

Install dependencies and start Flask:

```bash
python -m pip install -r requirements.txt
python app.py
```

Open these URLs in a browser:

- Storefront: `http://127.0.0.1:5000/`
- Admin dashboard: `http://127.0.0.1:5000/admin`

The SQLite database is initialized automatically on first startup. If no products exist, the application inserts the built-in seed catalogue.

## API Reference

### List products

```http
GET /api/products
GET /api/products?search=oud
GET /api/products?category=parfum
```

Returns a JSON response containing the product list, result count, and a success status.

### Get one product

```http
GET /api/products/<product_id>
```

Returns one product by numeric ID, or `404` when the product does not exist.

### Create an order

```http
POST /api/orders
Content-Type: application/json
```

Example request body:

```json
{
	"customer_name": "Arun Kumar",
	"customer_phone": "9876543210",
	"customer_email": "arun@example.com",
	"shipping_address": "Flat 4B, Emerald Heights",
	"city": "Chennai",
	"pincode": "600040",
	"payment_method": "UPI / Online Payment",
	"items": [
		{
			"id": 1,
			"name": "Oud Royale",
			"price": 2499,
			"quantity": 1
		}
	]
}
```

### List orders

```http
GET /api/orders
```

Returns orders for the admin dashboard. This endpoint should be protected with authentication before production use.

### Subscribe to the newsletter

```http
POST /api/subscribe
Content-Type: application/json
```

Request body:

```json
{
	"email": "customer@example.com"
}
```

### Submit a contact message

```http
POST /api/contact
Content-Type: application/json
```

Accepts the customer's name, email, phone, subject, and message fields.

### Store statistics

```http
GET /api/stats
```

Returns order count and revenue information used by the admin dashboard.

## Run Tests

The repository includes a standalone API smoke test. Run it from the project root:

```bash
python test_backend.py
```

The script checks product listing, search, newsletter subscription, order creation, statistics, and admin page loading. The tests write sample data to the local SQLite database, so use a disposable development database when needed.

## Deploy to Vercel

1. Import the GitHub repository into Vercel.
2. Set the project root to the repository root.
3. Leave the build command empty; Vercel detects the Python function in `api/index.py`.
4. Deploy the project.

The `api/index.py` module adds the repository root to Python's import path and exports `app` from `app.py`. The `vercel.json` rewrites API requests and `/admin` to this serverless function, while the Flask application serves the frontend and static assets.

## Database and Production Notes

The development version uses SQLite stored in `perfumy.db`. Vercel serverless functions run with an ephemeral filesystem, and writes to the deployed filesystem are not durable. For a real store, replace SQLite with a hosted database such as PostgreSQL, MySQL, or a serverless database.

Before accepting real customer data, also add:

- Authentication and authorization for `/admin` and `GET /api/orders`
- Server-side price validation instead of trusting prices from the browser
- A real payment provider and webhook verification
- Input validation, rate limiting, and CSRF protection where applicable
- Environment variables for secrets and third-party service credentials
- Production logging, backups, and error monitoring

## Git Workflow

```bash
git status
git add .
git commit -m "Describe the change"
git push origin main
```

Do not commit local databases, virtual environments, Python cache files, or secrets. The repository's ignore files already exclude these development artifacts.
