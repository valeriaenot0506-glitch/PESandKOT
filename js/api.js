// js/api.js - ПОЛНАЯ РАБОЧАЯ ВЕРСИЯ С FIREBASE

// ========== ТОВАРЫ ==========
async function getProducts() {
    const querySnapshot = await window.firebaseGetDocs(window.firebaseCollection(window.db, 'products'));
    const products = [];
    querySnapshot.forEach(doc => {
        products.push({ id: doc.id, ...doc.data() });
    });
    return products;
}

async function getProductById(id) {
    const docRef = window.firebaseDoc(window.db, 'products', id);
    const docSnap = await window.firebaseGetDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
}

async function addProduct(product) {
    const docRef = await window.firebaseAddDoc(window.firebaseCollection(window.db, 'products'), product);
    return { id: docRef.id, ...product };
}

async function updateProduct(id, data) {
    const docRef = window.firebaseDoc(window.db, 'products', id);
    await window.firebaseUpdateDoc(docRef, data);
}

async function deleteProduct(id) {
    const docRef = window.firebaseDoc(window.db, 'products', id);
    await window.firebaseDeleteDoc(docRef);
}

// ========== ОТЗЫВЫ ==========
async function getReviews(productId) {
    const q = window.firebaseQuery(window.firebaseCollection(window.db, 'reviews'), window.firebaseWhere('productId', '==', productId));
    const querySnapshot = await window.firebaseGetDocs(q);
    const reviews = [];
    querySnapshot.forEach(doc => {
        reviews.push({ id: doc.id, ...doc.data() });
    });
    return reviews;
}

async function addReview(review) {
    review.date = new Date().toLocaleString();
    await window.firebaseAddDoc(window.firebaseCollection(window.db, 'reviews'), review);
}

async function deleteReview(id) {
    const docRef = window.firebaseDoc(window.db, 'reviews', id);
    await window.firebaseDeleteDoc(docRef);
}

// ========== ПОЛЬЗОВАТЕЛИ ==========
async function getUsers() {
    const querySnapshot = await window.firebaseGetDocs(window.firebaseCollection(window.db, 'users'));
    const users = [];
    querySnapshot.forEach(doc => {
        users.push({ id: doc.id, ...doc.data() });
    });
    return users;
}

async function login(email, password) {
    const users = await getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        localStorage.setItem('petshop_current_user', JSON.stringify(user));
        updateAuthUI();
        return { success: true, user: user };
    }
    return { success: false, error: 'Неверный email или пароль' };
}

async function register(userData) {
    const users = await getUsers();
    if (users.find(u => u.email === userData.email)) {
        return { success: false, error: 'Пользователь уже существует' };
    }
    const docRef = await window.firebaseAddDoc(window.firebaseCollection(window.db, 'users'), userData);
    return { success: true, user: { id: docRef.id, ...userData } };
}

function getCurrentUser() {
    const user = localStorage.getItem('petshop_current_user');
    return user ? JSON.parse(user) : null;
}

function logout() {
    localStorage.removeItem('petshop_current_user');
    window.location.href = 'index.html';
}

function isAdmin() {
    const user = getCurrentUser();
    return user && user.role === 'admin';
}

function updateAuthUI() {
    const user = getCurrentUser();
    const profileLink = document.getElementById('profileLink');
    const loginLink = document.getElementById('loginLink');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminLink = document.getElementById('adminLink');
    
    if (user) {
        if (profileLink) profileLink.style.display = 'flex';
        if (loginLink) loginLink.style.display = 'none';
        if (logoutBtn) {
            logoutBtn.style.display = 'flex';
            logoutBtn.onclick = (e) => {
                e.preventDefault();
                logout();
            };
        }
        if (adminLink) {
            adminLink.style.display = user.role === 'admin' ? 'flex' : 'none';
        }
    } else {
        if (profileLink) profileLink.style.display = 'none';
        if (loginLink) loginLink.style.display = 'flex';
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
    }
}

// ========== КОРЗИНА ==========
async function getCart(userId) {
    const q = window.firebaseQuery(window.firebaseCollection(window.db, 'cart'), window.firebaseWhere('userId', '==', userId));
    const querySnapshot = await window.firebaseGetDocs(q);
    if (querySnapshot.empty) {
        return { userId, items: [] };
    }
    let cart = null;
    querySnapshot.forEach(doc => {
        cart = { id: doc.id, ...doc.data() };
    });
    return cart;
}

async function saveCart(cart) {
    const existing = await getCart(cart.userId);
    if (existing.id) {
        const docRef = window.firebaseDoc(window.db, 'cart', existing.id);
        await window.firebaseUpdateDoc(docRef, { items: cart.items });
    } else {
        await window.firebaseAddDoc(window.firebaseCollection(window.db, 'cart'), { userId: cart.userId, items: cart.items });
    }
    updateCartCount();
}

async function addToCart(productId, quantity = 1) {
    const user = getCurrentUser();
    if (!user) {
        alert('Войдите в аккаунт');
        window.location.href = 'login.html';
        return;
    }
    
    const products = await getProducts();
    const product = products.find(p => p.id == productId);
    if (!product) return;
    
    let cart = await getCart(user.id);
    const existing = cart.items.find(item => item.id == productId);
    
    if (existing) {
        existing.quantity += quantity;
    } else {
        cart.items.push({
            id: product.id,
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            quantity: quantity
        });
    }
    
    await saveCart(cart);
    alert('✅ Товар добавлен в корзину!');
}

async function removeFromCart(productId) {
    const user = getCurrentUser();
    if (!user) return;
    
    let cart = await getCart(user.id);
    cart.items = cart.items.filter(item => item.id != productId);
    await saveCart(cart);
    if (typeof renderCartPage === 'function') renderCartPage();
}

async function updateQuantity(productId, newQuantity) {
    if (newQuantity <= 0) {
        await removeFromCart(productId);
        return;
    }
    
    const user = getCurrentUser();
    if (!user) return;
    
    let cart = await getCart(user.id);
    const item = cart.items.find(i => i.id == productId);
    if (item) {
        item.quantity = newQuantity;
        await saveCart(cart);
        if (typeof renderCartPage === 'function') renderCartPage();
    }
}

async function updateCartCount() {
    const user = getCurrentUser();
    if (!user) {
        document.querySelectorAll('#cartCount').forEach(span => span.textContent = '0');
        return;
    }
    
    const cart = await getCart(user.id);
    const total = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('#cartCount').forEach(span => {
        span.textContent = total;
    });
}

async function getCartTotal() {
    const user = getCurrentUser();
    if (!user) return 0;
    
    const cart = await getCart(user.id);
    return cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

// ========== ЗАКАЗЫ ==========
async function getOrders(userId) {
    const q = window.firebaseQuery(window.firebaseCollection(window.db, 'orders'), window.firebaseWhere('userId', '==', userId));
    const querySnapshot = await window.firebaseGetDocs(q);
    const orders = [];
    querySnapshot.forEach(doc => {
        orders.push({ id: doc.id, ...doc.data() });
    });
    return orders.sort((a,b) => new Date(b.date) - new Date(a.date));
}

async function getAllOrders() {
    const querySnapshot = await window.firebaseGetDocs(window.firebaseCollection(window.db, 'orders'));
    const orders = [];
    querySnapshot.forEach(doc => {
        orders.push({ id: doc.id, ...doc.data() });
    });
    return orders.sort((a,b) => new Date(b.date) - new Date(a.date));
}

async function createOrder(orderData) {
    const user = getCurrentUser();
    if (!user) {
        alert('Войдите в аккаунт');
        return null;
    }
    
    const newOrder = {
        ...orderData,
        userId: user.id,
        status: 'new',
        date: new Date().toLocaleString()
    };
    
    await window.firebaseAddDoc(window.firebaseCollection(window.db, 'orders'), newOrder);
    
    // Очищаем корзину
    const cart = await getCart(user.id);
    if (cart.id) {
        const docRef = window.firebaseDoc(window.db, 'cart', cart.id);
        await window.firebaseDeleteDoc(docRef);
    }
    updateCartCount();
    
    return newOrder;
}

async function updateOrderStatus(orderId, status) {
    const docRef = window.firebaseDoc(window.db, 'orders', orderId);
    await window.firebaseUpdateDoc(docRef, { status });
}

async function deleteOrder(orderId) {
    const docRef = window.firebaseDoc(window.db, 'orders', orderId);
    await window.firebaseDeleteDoc(docRef);
}

document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    updateAuthUI();
});

// Делаем функции глобальными
window.getProducts = getProducts;
window.getProductById = getProductById;
window.addProductToDB = addProductToDB;
window.updateProduct = updateProduct;
window.deleteProductFromDB = deleteProductFromDB;
window.getAllOrdersFromDB = getAllOrdersFromDB;
window.updateOrderStatusInDB = updateOrderStatusInDB;
window.deleteOrderFromDB = deleteOrderFromDB;
window.getUsersFromDB = getUsersFromDB;
window.deleteUserFromDB = deleteUserFromDB;
window.getProductById = getProductById;
window.addProduct = addProduct;
window.updateProduct = updateProduct;
window.deleteProduct = deleteProduct;
window.getReviews = getReviews;
window.addReview = addReview;
window.deleteReview = deleteReview;
window.login = login;
window.register = register;
window.getCurrentUser = getCurrentUser;
window.logout = logout;
window.isAdmin = isAdmin;
window.getCart = getCart;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;
window.getCartTotal = getCartTotal;
window.getOrders = getOrders;
window.getAllOrders = getAllOrders;
window.createOrder = createOrder;
window.updateOrderStatus = updateOrderStatus;
window.deleteOrder = deleteOrder;