let cart = [];
let token = localStorage.getItem('token');
let user = null;

// Initialize
window.onload = async () => {
    if (token) {
        await fetchUser();
    }
    updateNav();
    showPage('catalog');
    loadProducts();
};

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.innerText = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${pageId}`).classList.add('active');
    
    if (pageId === 'admin') loadAdminData();
}

function updateNav() {
    document.getElementById('nav-login').style.display = user ? 'none' : 'inline';
    document.getElementById('nav-logout').style.display = user ? 'inline' : 'none';
    document.getElementById('nav-admin').style.display = (user && user.is_admin) ? 'inline' : 'none';
}

async function fetchUser() {
    try {
        const res = await fetch('/users/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            user = await res.json();
        } else {
            logout();
        }
    } catch (e) {
        console.error(e);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('username', document.getElementById('login-email').value);
    formData.append('password', document.getElementById('login-password').value);
    
    try {
        const res = await fetch('/token', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        if (res.ok) {
            token = data.access_token;
            localStorage.setItem('token', token);
            await fetchUser();
            updateNav();
            showToast('Logged in successfully');
            showPage('catalog');
        } else {
            showToast(data.detail || 'Login failed');
        }
    } catch (e) {
        showToast('Error logging in');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    try {
        const res = await fetch('/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        if (res.ok) {
            showToast('Registered successfully! Please log in.');
            showPage('login');
        } else {
            const data = await res.json();
            showToast(data.detail || 'Registration failed');
        }
    } catch (e) {
        showToast('Error registering');
    }
}

function logout() {
    token = null;
    user = null;
    localStorage.removeItem('token');
    updateNav();
    showPage('catalog');
    showToast('Logged out');
}

// Products
async function loadProducts() {
    try {
        const res = await fetch('/products/');
        const products = await res.json();
        const container = document.getElementById('products-container');
        container.innerHTML = products.map(p => `
            <div class="product-card">
                <img src="${p.image_url || 'https://via.placeholder.com/300'}" alt="${p.name}" class="product-img">
                <div class="product-info">
                    <div class="product-title">${p.name}</div>
                    <div class="product-desc">${p.description}</div>
                    <div class="product-footer">
                        <span class="product-price">$${p.price.toFixed(2)}</span>
                        <button class="btn btn-primary" onclick="addToCart(${p.id}, '${p.name}', ${p.price})">Add to Cart</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
    }
}

// Cart
function addToCart(id, name, price) {
    const existing = cart.find(i => i.id === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ id, name, price, quantity: 1 });
    }
    updateCartUI();
    showToast(`${name} added to cart`);
}

function updateCartUI() {
    document.getElementById('cart-count').innerText = cart.reduce((sum, i) => sum + i.quantity, 0);
    const container = document.getElementById('cart-items');
    const total = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    
    container.innerHTML = cart.map(i => `
        <div class="cart-item">
            <div>
                <h4>${i.name}</h4>
                <p>$${i.price.toFixed(2)} x ${i.quantity}</p>
            </div>
            <div>$${(i.price * i.quantity).toFixed(2)}</div>
        </div>
    `).join('');
    
    document.getElementById('cart-total').innerText = total.toFixed(2);
}

async function checkout() {
    if (!user) {
        showToast('Please login to checkout');
        showPage('login');
        return;
    }
    if (cart.length === 0) {
        showToast('Cart is empty');
        return;
    }
    
    const items = cart.map(i => ({ product_id: i.id, quantity: i.quantity }));
    try {
        const res = await fetch('/orders/', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ items })
        });
        if (res.ok) {
            showToast('Order placed successfully!');
            cart = [];
            updateCartUI();
            showPage('catalog');
            loadProducts(); // update stock
        } else {
            const data = await res.json();
            showToast(data.detail || 'Checkout failed');
        }
    } catch (e) {
        showToast('Error during checkout');
    }
}

// Admin
async function handleAddProduct(e) {
    e.preventDefault();
    const product = {
        name: document.getElementById('prod-name').value,
        description: document.getElementById('prod-desc').value,
        price: parseFloat(document.getElementById('prod-price').value),
        stock: parseInt(document.getElementById('prod-stock').value),
        image_url: document.getElementById('prod-img').value
    };
    
    try {
        const res = await fetch('/products/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(product)
        });
        if (res.ok) {
            showToast('Product added');
            e.target.reset();
            loadProducts();
        } else {
            showToast('Failed to add product');
        }
    } catch (e) {
        showToast('Error adding product');
    }
}

async function loadAdminData() {
    try {
        const res = await fetch('/orders/all', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const orders = await res.json();
            document.getElementById('admin-orders-container').innerHTML = orders.map(o => `
                <div class="cart-item">
                    <div>
                        <strong>Order #${o.id}</strong>
                        <p>Status: ${o.status}</p>
                    </div>
                    <div>$${o.total_price.toFixed(2)}</div>
                </div>
            `).join('');
        }
    } catch (e) {
        console.error(e);
    }
}
