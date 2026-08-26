# Perfumy-Project
Perfumy – A responsive full-stack web project built with HTML, CSS, JavaScript, and Python.

## Vercel deployment

This project uses the Flask serverless entry point at `api/index.py` and the deployment settings in `vercel.json`.

The SQLite database is intentionally excluded from deployments. Vercel serverless storage is temporary, so orders and newsletter subscriptions are not suitable for production persistence. Use a hosted database before accepting real customer data.
