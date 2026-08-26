/**
 * PERFUMY - LUXURY E-COMMERCE FRONTEND ENGINE
 * Integrates with Python Flask Backend & SQLite Database
 */

// Global State
let allProducts = [];
let cart = JSON.parse(localStorage.getItem('perfumy_cart')) || [];

// Fallback initial products if opened as static file:// without backend server
const defaultFallbackProducts = [
    {
        id: 1,
        name: "Oud Royale",
        category: "Eau De Parfum",
        price: 2499,
        original_price: 3299,
        rating: 4.9,
        review_count: 142,
        notes: "Agarwood, Royal Amber & Kashmir Saffron",
        badge: "Bestseller",
        badge_type: "badge-gold",
        image_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80",
        description: "An opulent blend of dark Cambodian agarwood enriched with warm golden amber and Kashmiri saffron."
    },
    {
        id: 2,
        name: "Velvet Rose",
        category: "Extrait De Parfum",
        price: 1999,
        original_price: 2599,
        rating: 5.0,
        review_count: 98,
        notes: "Damask Rose, Bourbon Vanilla & White Musk",
        badge: "Trending",
        badge_type: "badge-rose",
        image_url: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80",
        description: "Intoxicating Turkish Damask rose layered over decadent bourbon vanilla and clean sensual musk."
    },
    {
        id: 3,
        name: "Aqua Sapphire",
        category: "Eau Fraîche",
        price: 1799,
        original_price: 2299,
        rating: 4.7,
        review_count: 76,
        notes: "Calabrian Bergamot, Sea Salt & Atlantic Cedar",
        badge: "New Arrival",
        badge_type: "badge-blue",
        image_url: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=600&q=80",
        description: "Crisp ocean breeze harmonized with sparkling Italian bergamot and earthy coastal cedarwood."
    },
    {
        id: 4,
        name: "Golden Amber",
        category: "Pure Parfum",
        price: 2299,
        original_price: 2999,
        rating: 4.9,
        review_count: 185,
        notes: "Smoky Cardamom, Wild Honey & Mysore Sandalwood",
        badge: "Limited Edition",
        badge_type: "badge-amber",
        image_url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",
        description: "A captivating warm scent infused with authentic Mysore sandalwood, forest honey, and smoky spices."
    },
    {
        id: 5,
        name: "Santal Mystique",
        category: "Eau De Parfum",
        price: 2199,
        original_price: 2899,
        rating: 4.8,
        review_count: 64,
        notes: "Australian Sandalwood, Papyrus & Iris",
        badge: "Popular",
        badge_type: "badge-gold",
        image_url: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=600&q=80",
        description: "Earthy, sophisticated woody profile accented by delicate iris petal notes and smoky papyrus."
    },
    {
        id: 6,
        name: "Citrus Noir",
        category: "Eau De Toilette",
        price: 1599,
        original_price: 1999,
        rating: 4.6,
        review_count: 52,
        notes: "Blood Orange, Black Pepper & Vetiver",
        badge: "Fresh",
        badge_type: "badge-blue",
        image_url: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=600&q=80",
        description: "Energizing zest of Sicilian blood orange spiced with crushed peppercorns and dark smoky vetiver."
    }
];

// Document Ready
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    setupCartUI();
    setupModals();
    setupEventListeners();
    await loadProducts();
    updateCartUI();
}

// ==============================================================================
// PRODUCT FETCHING & RENDERING
// ==============================================================================

async function loadProducts(searchQuery = '') {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    try {
        const url = searchQuery ? `/api/products?search=${encodeURIComponent(searchQuery)}` : '/api/products';
        const res = await fetch(url);
        if (res.ok) {
            const data = await res.json();
            allProducts = data.products || [];
        } else {
            allProducts = defaultFallbackProducts;
        }
    } catch (e) {
        // Fallback for offline or direct static file inspection
        if (searchQuery) {
            allProducts = defaultFallbackProducts.filter(p => 
                p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                p.notes.toLowerCase().includes(searchQuery.toLowerCase())
            );
        } else {
            allProducts = defaultFallbackProducts;
        }
    }

    renderProducts(allProducts);
}

function renderProducts(products) {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    if (products.length === 0) {
        grid.innerHTML = `
            <div class="empty-search-state" style="grid-column: 1/-1; text-align: center; padding: 3rem 1rem;">
                <i class="fa-solid fa-magnifying-glass" style="font-size: 2.5rem; color: var(--accent-gold); margin-bottom: 1rem;"></i>
                <h3>No Fragrances Found</h3>
                <p style="color: var(--text-muted);">Try searching for notes like "Rose", "Oud", "Sandalwood", or "Citrus"</p>
                <button onclick="clearSearch()" class="search-btn" style="margin-top: 1rem;">View All Fragrances</button>
            </div>
        `;
        return;
    }

    grid.innerHTML = products.map(product => `
        <div class="product-card" data-id="${product.id}">
            ${product.badge ? `<span class="product-badge ${product.badge_type || 'badge-gold'}">${product.badge}</span>` : ''}
            <div class="card-img-wrapper">
                <img src="${product.image_url}" alt="${product.name}" loading="lazy">
                <button class="quick-view-btn" onclick="openQuickView(${product.id})" aria-label="Quick View">
                    <i class="fa-regular fa-eye"></i> Quick View
                </button>
            </div>
            <div class="card-details">
                <span class="product-category">${product.category}</span>
                <h3 class="product-title">${product.name}</h3>
                <p class="product-notes"><i class="fa-solid fa-spray-can-sparkles"></i> ${product.notes}</p>
                <div class="rating">
                    ${renderStarRating(product.rating)}
                    <span>${product.rating} (${product.review_count || 50})</span>
                </div>
                <div class="card-footer">
                    <div class="price">
                        <span class="currency">₹</span>${Number(product.price).toLocaleString('en-IN')}
                    </div>
                    <button class="add-to-cart-btn" onclick="addToCart(${product.id})">
                        <i class="fa-solid fa-plus"></i> Add to Cart
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderStarRating(rating) {
    let stars = '';
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;

    for (let i = 0; i < full; i++) stars += '<i class="fa-solid fa-star"></i>';
    if (half) stars += '<i class="fa-solid fa-star-half-stroke"></i>';
    for (let i = 0; i < empty; i++) stars += '<i class="fa-regular fa-star"></i>';
    return stars;
}

// ==============================================================================
// SHOPPING CART ENGINE (INDIAN RUPEE ₹)
// ==============================================================================

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId) || defaultFallbackProducts.find(p => p.id === productId);
    if (!product) return;

    const existingIndex = cart.findIndex(item => item.id === productId);
    if (existingIndex > -1) {
        cart[existingIndex].quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image_url: product.image_url,
            category: product.category,
            quantity: 1
        });
    }

    saveCart();
    updateCartUI();
    showToast(`Added "${product.name}" to cart! 🛍️`);
    openCartDrawer();
}

function updateCartQuantity(productId, change) {
    const index = cart.findIndex(item => item.id === productId);
    if (index > -1) {
        cart[index].quantity += change;
        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
            showToast('Item removed from cart');
        }
        saveCart();
        updateCartUI();
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
    showToast('Item removed from cart');
}

function saveCart() {
    localStorage.setItem('perfumy_cart', JSON.stringify(cart));
}

function updateCartUI() {
    const cartCountBadges = document.querySelectorAll('.cart-badge');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountBadges.forEach(badge => badge.textContent = totalItems);

    const drawerItems = document.getElementById('cartDrawerItems');
    const subtotalEl = document.getElementById('cartSubtotal');
    const deliveryEl = document.getElementById('cartDelivery');
    const totalEl = document.getElementById('cartTotal');
    const freeDeliveryBar = document.getElementById('freeDeliveryProgress');
    const freeDeliveryText = document.getElementById('freeDeliveryText');

    if (!drawerItems) return;

    if (cart.length === 0) {
        drawerItems.innerHTML = `
            <div class="empty-cart-view">
                <i class="fa-solid fa-bag-shopping" style="font-size: 3rem; color: #d1d5db; margin-bottom: 1rem;"></i>
                <h4>Your Bag is Empty</h4>
                <p>Discover our luxury collection and indulge your senses.</p>
                <button class="search-btn" onclick="closeCartDrawer(); window.location.hash='#products';" style="margin-top: 1rem;">
                    Explore Fragrances
                </button>
            </div>
        `;
        if (subtotalEl) subtotalEl.textContent = '₹0';
        if (deliveryEl) deliveryEl.textContent = '₹0';
        if (totalEl) totalEl.textContent = '₹0';
        if (freeDeliveryBar) freeDeliveryBar.style.width = '0%';
        if (freeDeliveryText) freeDeliveryText.innerHTML = 'Add items worth <strong>₹999</strong> for <strong>Free Delivery</strong>';
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const freeShippingThreshold = 999;
    const isFreeDelivery = subtotal >= freeShippingThreshold;
    const deliveryFee = isFreeDelivery ? 0 : 99;
    const finalTotal = subtotal + deliveryFee;

    // Update Progress Bar
    const progressPercent = Math.min(100, (subtotal / freeShippingThreshold) * 100);
    if (freeDeliveryBar) freeDeliveryBar.style.width = `${progressPercent}%`;
    if (freeDeliveryText) {
        if (isFreeDelivery) {
            freeDeliveryText.innerHTML = `🎉 Congratulations! You have unlocked <strong>FREE Express Delivery</strong>!`;
        } else {
            const needed = freeShippingThreshold - subtotal;
            freeDeliveryText.innerHTML = `Add <strong>₹${Number(needed).toLocaleString('en-IN')}</strong> more for <strong>FREE Delivery</strong>`;
        }
    }

    // Render Cart Items
    drawerItems.innerHTML = cart.map(item => `
        <div class="cart-item-row">
            <img src="${item.image_url}" alt="${item.name}" class="cart-item-thumb">
            <div class="cart-item-info">
                <div class="cart-item-head">
                    <h5>${item.name}</h5>
                    <button class="cart-remove-btn" onclick="removeFromCart(${item.id})" title="Remove"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="cart-item-cat">${item.category}</div>
                <div class="cart-item-bottom">
                    <div class="qty-control">
                        <button onclick="updateCartQuantity(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="updateCartQuantity(${item.id}, 1)">+</button>
                    </div>
                    <div class="cart-item-price">₹${Number(item.price * item.quantity).toLocaleString('en-IN')}</div>
                </div>
            </div>
        </div>
    `).join('');

    if (subtotalEl) subtotalEl.textContent = `₹${Number(subtotal).toLocaleString('en-IN')}`;
    if (deliveryEl) deliveryEl.textContent = isFreeDelivery ? 'FREE' : `₹${deliveryFee}`;
    if (totalEl) totalEl.textContent = `₹${Number(finalTotal).toLocaleString('en-IN')}`;
}

// ==============================================================================
// MODALS & DRAWER CONTROLS
// ==============================================================================

function setupCartUI() {
    // If cart drawer DOM doesn't exist, inject it
    if (!document.getElementById('cartDrawer')) {
        const drawerMarkup = `
            <div class="cart-overlay" id="cartOverlay" onclick="closeCartDrawer()"></div>
            <div class="cart-drawer" id="cartDrawer">
                <div class="cart-drawer-header">
                    <div class="cart-drawer-title">
                        <i class="fa-solid fa-bag-shopping"></i> Shopping Bag (<span class="cart-badge">0</span>)
                    </div>
                    <button class="close-drawer-btn" onclick="closeCartDrawer()"><i class="fa-solid fa-xmark"></i></button>
                </div>

                <div class="free-delivery-banner">
                    <p id="freeDeliveryText">Add items worth <strong>₹999</strong> for <strong>Free Delivery</strong></p>
                    <div class="progress-track"><div class="progress-fill" id="freeDeliveryProgress"></div></div>
                </div>

                <div class="cart-drawer-items" id="cartDrawerItems"></div>

                <div class="cart-drawer-footer">
                    <div class="summary-line">
                        <span>Subtotal</span>
                        <span id="cartSubtotal">₹0</span>
                    </div>
                    <div class="summary-line">
                        <span>Shipping (Pan-India)</span>
                        <span id="cartDelivery">FREE</span>
                    </div>
                    <div class="summary-line total-line">
                        <span>Estimated Total</span>
                        <span id="cartTotal" class="total-amount">₹0</span>
                    </div>
                    <button class="checkout-btn" onclick="openCheckoutModal()">
                        <i class="fa-solid fa-lock"></i> Proceed to Checkout (₹ INR)
                    </button>
                    <p class="secure-badge"><i class="fa-solid fa-shield-halved"></i> 100% Secure Checkout with UPI & Cards</p>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', drawerMarkup);
    }
}

function setupModals() {
    // Inject Checkout Modal and Quick View Modal if not present
    if (!document.getElementById('checkoutModal')) {
        const modalsMarkup = `
            <!-- Checkout Modal -->
            <div class="modal-overlay" id="checkoutOverlay">
                <div class="modal-card checkout-modal-card">
                    <div class="modal-header">
                        <h3><i class="fa-solid fa-bag-shopping" style="color:var(--accent-gold);"></i> Complete Your Order</h3>
                        <button class="close-modal-btn" onclick="closeCheckoutModal()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <form id="checkoutForm" onsubmit="handleCheckoutSubmit(event)">
                        <div class="form-section-title">1. Contact & Delivery Details</div>
                        <div class="form-grid">
                            <div class="form-group">
                                <label>Full Name *</label>
                                <input type="text" id="custName" placeholder="e.g. Arun Kumar" required>
                            </div>
                            <div class="form-group">
                                <label>Phone Number (for SMS & Tracking) *</label>
                                <input type="tel" id="custPhone" placeholder="e.g. 9876543210" pattern="[0-9]{10}" required>
                            </div>
                            <div class="form-group">
                                <label>Email Address</label>
                                <input type="email" id="custEmail" placeholder="demo@perfumy.example">
                            </div>
                            <div class="form-group">
                                <label>PIN Code *</label>
                                <input type="text" id="custPincode" placeholder="600002" required>
                            </div>
                            <div class="form-group full-width">
                                <label>Delivery Address *</label>
                                <textarea id="custAddress" rows="2" placeholder="Door No, Street Name, Landmark" required></textarea>
                            </div>
                            <div class="form-group full-width">
                                <label>City / State</label>
                                <input type="text" id="custCity" value="Chennai, Tamil Nadu">
                            </div>
                        </div>

                        <div class="form-section-title" style="margin-top: 1.5rem;">2. Payment Method</div>
                        <div class="payment-options">
                            <label class="payment-card selected">
                                <input type="radio" name="paymentMethod" value="UPI (GPay / PhonePe / Paytm)" checked>
                                <div class="payment-info">
                                    <strong><i class="fa-solid fa-qrcode" style="color:var(--accent-gold);"></i> UPI (Google Pay, PhonePe, Paytm, QR)</strong>
                                    <span>Fast & Instant 0% Convenience Fee</span>
                                </div>
                            </label>
                            <label class="payment-card">
                                <input type="radio" name="paymentMethod" value="Cash on Delivery (COD)">
                                <div class="payment-info">
                                    <strong><i class="fa-solid fa-money-bill-wave"></i> Cash on Delivery (COD)</strong>
                                    <span>Pay in cash upon doorstep delivery</span>
                                </div>
                            </label>
                            <label class="payment-card">
                                <input type="radio" name="paymentMethod" value="Credit / Debit Card / NetBanking">
                                <div class="payment-info">
                                    <strong><i class="fa-regular fa-credit-card"></i> Credit / Debit Card & NetBanking</strong>
                                    <span>All major Indian & International cards supported</span>
                                </div>
                            </label>
                        </div>

                        <div class="checkout-footer">
                            <div class="order-summary-pill">
                                Total: <strong id="modalTotalAmount">₹0</strong>
                            </div>
                            <button type="submit" class="place-order-btn" id="placeOrderBtn">
                                <i class="fa-solid fa-check"></i> Confirm & Place Order
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Quick View Modal -->
            <div class="modal-overlay" id="quickViewOverlay">
                <div class="modal-card quick-view-card" id="quickViewCard">
                    <button class="close-modal-btn quick-close" onclick="closeQuickView()"><i class="fa-solid fa-xmark"></i></button>
                    <div class="quick-view-grid" id="quickViewContent"></div>
                </div>
            </div>

            <!-- Order Confirmation Modal -->
            <div class="modal-overlay" id="orderSuccessOverlay">
                <div class="modal-card success-modal-card">
                    <div class="success-icon-wrap">
                        <i class="fa-solid fa-circle-check"></i>
                    </div>
                    <h2>Thank You for Your Order!</h2>
                    <p class="success-subtext">Your bespoke fragrance order has been received and confirmed by our atelier.</p>
                    <div class="order-receipt-box" id="successReceipt"></div>
                    <button class="search-btn" onclick="closeOrderSuccessModal()" style="width:100%; margin-top: 1.5rem;">
                        Continue Shopping
                    </button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalsMarkup);
    }
}

function openCartDrawer() {
    document.getElementById('cartOverlay')?.classList.add('active');
    document.getElementById('cartDrawer')?.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
    document.getElementById('cartOverlay')?.classList.remove('active');
    document.getElementById('cartDrawer')?.classList.remove('active');
    document.body.style.overflow = '';
}

function openCheckoutModal() {
    if (cart.length === 0) {
        showToast('Your bag is empty! Add perfumes to proceed.');
        return;
    }
    closeCartDrawer();
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const delivery = subtotal >= 999 ? 0 : 99;
    document.getElementById('modalTotalAmount').textContent = `₹${Number(subtotal + delivery).toLocaleString('en-IN')}`;
    document.getElementById('checkoutOverlay')?.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCheckoutModal() {
    document.getElementById('checkoutOverlay')?.classList.remove('active');
    document.body.style.overflow = '';
}

function openQuickView(productId) {
    const product = allProducts.find(p => p.id === productId) || defaultFallbackProducts.find(p => p.id === productId);
    if (!product) return;

    const content = document.getElementById('quickViewContent');
    if (!content) return;

    content.innerHTML = `
        <div class="qv-image">
            <img src="${product.image_url}" alt="${product.name}">
        </div>
        <div class="qv-details">
            <span class="product-category">${product.category}</span>
            <h2>${product.name}</h2>
            <div class="rating">
                ${renderStarRating(product.rating)}
                <span>${product.rating} / 5.0 (${product.review_count || 100} verified reviews)</span>
            </div>
            <div class="qv-price">
                <span class="currency">₹</span>${Number(product.price).toLocaleString('en-IN')}
                ${product.original_price ? `<span class="orig-price">₹${Number(product.original_price).toLocaleString('en-IN')}</span>` : ''}
            </div>
            <p class="qv-desc">${product.description || 'An artisanal formulation crafted by master perfumers using pure natural absolutes.'}</p>
            
            <div class="qv-notes-box">
                <strong><i class="fa-solid fa-spray-can-sparkles" style="color:var(--accent-gold);"></i> Olfactive Notes:</strong>
                <p>${product.notes}</p>
            </div>

            <div class="qv-actions">
                <button class="search-btn" onclick="addToCart(${product.id}); closeQuickView();" style="flex:1;">
                    <i class="fa-solid fa-plus"></i> Add to Cart (₹${Number(product.price).toLocaleString('en-IN')})
                </button>
            </div>
        </div>
    `;

    document.getElementById('quickViewOverlay')?.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeQuickView() {
    document.getElementById('quickViewOverlay')?.classList.remove('active');
    document.body.style.overflow = '';
}

function closeOrderSuccessModal() {
    document.getElementById('orderSuccessOverlay')?.classList.remove('active');
    document.body.style.overflow = '';
}

// ==============================================================================
// CHECKOUT SUBMISSION (POST TO BACKEND)
// ==============================================================================

async function handleCheckoutSubmit(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('placeOrderBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Placing Order...';

    const orderData = {
        customer_name: document.getElementById('custName').value.trim(),
        customer_phone: document.getElementById('custPhone').value.trim(),
        customer_email: document.getElementById('custEmail').value.trim() || 'demo@perfumy.example',
        shipping_address: document.getElementById('custAddress').value.trim(),
        city: document.getElementById('custCity').value.trim(),
        pincode: document.getElementById('custPincode').value.trim(),
        payment_method: document.querySelector('input[name="paymentMethod"]:checked')?.value || 'UPI',
        items: cart
    };

    let resultOrder = null;

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            const resData = await response.json();
            resultOrder = resData.order;
        } else {
            throw new Error('Backend offline');
        }
    } catch (err) {
        // Local simulation if running without backend
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const delivery = subtotal >= 999 ? 0 : 99;
        resultOrder = {
            order_number: `PFM-${Date.now().toString().slice(-6)}`,
            customer_name: orderData.customer_name,
            total_amount: subtotal + delivery,
            payment_method: orderData.payment_method,
            estimated_delivery: "3-5 Business Days"
        };
    }

    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Confirm & Place Order';
    closeCheckoutModal();

    // Show Confirmation Modal
    const receiptBox = document.getElementById('successReceipt');
    receiptBox.innerHTML = `
        <div class="receipt-row"><span>Order ID:</span> <strong>${resultOrder.order_number}</strong></div>
        <div class="receipt-row"><span>Customer:</span> <strong>${resultOrder.customer_name}</strong></div>
        <div class="receipt-row"><span>Total Paid:</span> <strong style="color:var(--accent-gold); font-size:1.15rem;">₹${Number(resultOrder.total_amount).toLocaleString('en-IN')}</strong></div>
        <div class="receipt-row"><span>Payment:</span> <span>${resultOrder.payment_method}</span></div>
        <div class="receipt-row"><span>Estimated Delivery:</span> <span>${resultOrder.estimated_delivery}</span></div>
    `;

    // Clear cart
    cart = [];
    saveCart();
    updateCartUI();

    document.getElementById('orderSuccessOverlay')?.classList.add('active');
    document.body.style.overflow = 'hidden';
    showToast('🎉 Order successfully confirmed!');
}

// ==============================================================================
// NEWSLETTER & CONTACT HANDLERS
// ==============================================================================

async function handleNewsletterSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const input = form.querySelector('input[type="email"]');
    const email = input.value.trim();

    try {
        const res = await fetch('/api/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        const data = await res.json();
        showToast(data.message || 'Subscribed to Perfumy VIP Club!');
    } catch {
        showToast('🎉 Welcome to Perfumy VIP Club! Use code LUXE15 on checkout for 15% off.');
    }
    input.value = '';
}

// ==============================================================================
// EVENT LISTENERS & SEARCH
// ==============================================================================

function setupEventListeners() {
    // Open Cart button in Header
    document.querySelectorAll('.cart-btn').forEach(btn => {
        btn.addEventListener('click', openCartDrawer);
    });

    // Search bar input
    const searchInput = document.querySelector('.search-box input');
    const searchBtn = document.querySelector('.search-btn');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            loadProducts(e.target.value.trim());
        });
    }

    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', () => {
            loadProducts(searchInput.value.trim());
            document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
        });
    }

    // Trending tags
    document.querySelectorAll('.trending-tags a').forEach(tag => {
        tag.addEventListener('click', (e) => {
            e.preventDefault();
            const note = tag.textContent.trim();
            if (searchInput) searchInput.value = note;
            loadProducts(note);
            document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Newsletter forms
    document.querySelectorAll('.newsletter-form').forEach(form => {
        form.onsubmit = handleNewsletterSubmit;
    });
}

function clearSearch() {
    const searchInput = document.querySelector('.search-box input');
    if (searchInput) searchInput.value = '';
    loadProducts('');
}

// ==============================================================================
// FLOATING TOAST NOTIFICATIONS
// ==============================================================================

function showToast(message) {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.innerHTML = `<i class="fa-solid fa-sparkles" style="color:var(--accent-gold);"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

