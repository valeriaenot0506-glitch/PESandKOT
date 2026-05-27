// js/cart.js - ОБНОВЛЁННАЯ ВЕРСИЯ (требуется регистрация для заказа)

let currentCart = [];

async function loadCart() {
    try {
        const user = await getCurrentUser();
        if (user) {
            // Для авторизованных - корзина из Firestore
            const cartData = await getCart(user.id);
            currentCart = cartData || [];
        } else {
            // Для неавторизованных - корзина в localStorage (только для просмотра)
            const saved = localStorage.getItem('cart_guest');
            currentCart = saved ? JSON.parse(saved) : [];
        }
        updateCartCount();
        if (document.getElementById('cartItems')) renderCartPage();
    } catch(e) {
        console.error('Ошибка загрузки корзины:', e);
    }
}

async function saveCartToFirebase(cart) {
    try {
        const user = await getCurrentUser();
        if (user) {
            await saveCartToDB(user.id, cart);
        } else {
            // Неавторизованным сохраняем только в localStorage
            localStorage.setItem('cart_guest', JSON.stringify(cart));
        }
        currentCart = cart;
        updateCartCount();
        if (document.getElementById('cartItems')) renderCartPage();
    } catch(e) {
        console.error('Ошибка сохранения корзины:', e);
    }
}

async function addToCart(productId, quantity = 1, productData = null) {
    try {
        const cleanProductId = parseInt(String(productId).replace(/[^0-9]/g, ''));
        
        if (!productData) {
            const snapshot = await db.collection('products').where('productId', '==', cleanProductId).get();
            if (!snapshot.empty) {
                const doc = snapshot.docs[0];
                const product = doc.data();
                productData = {
                    name: product.name,
                    price: product.price,
                    imageUrl: product.imageUrl
                };
            } else {
                console.error('❌ Товар не найден');
                return;
            }
        }
        
        const existing = currentCart.find(item => item.productId === cleanProductId);
        if (existing) {
            existing.quantity += quantity;
        } else {
            currentCart.push({
                productId: cleanProductId,
                name: productData.name,
                price: productData.price,
                imageUrl: productData.imageUrl,
                quantity: quantity
            });
        }
        
        await saveCartToFirebase(currentCart);
        
        // Показываем уведомление
        const user = await getCurrentUser();
        const notif = document.createElement('div');
        if (!user) {
            notif.innerHTML = '✅ Товар добавлен в корзину! <a href="login.html" style="color:#ffd700;">Войдите</a> для оформления заказа.';
        } else {
            notif.innerHTML = '✅ Товар добавлен в корзину!';
        }
        notif.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#15803d;color:white;padding:12px 24px;border-radius:30px;z-index:2000;cursor:pointer;';
        notif.onclick = () => window.location.href = 'cart.html';
        document.body.appendChild(notif);
        setTimeout(() => notif.remove(), 3000);
    } catch(e) {
        console.error('Ошибка добавления:', e);
    }
}

async function removeFromCart(productId) {
    const cleanProductId = parseInt(String(productId).replace(/[^0-9]/g, ''));
    currentCart = currentCart.filter(item => item.productId !== cleanProductId);
    await saveCartToFirebase(currentCart);
}

async function updateQuantity(productId, newQuantity) {
    const cleanProductId = parseInt(String(productId).replace(/[^0-9]/g, ''));
    const cleanQuantity = Math.max(0, parseInt(newQuantity) || 0);
    
    if (cleanQuantity <= 0) {
        await removeFromCart(cleanProductId);
        return;
    }
    
    const item = currentCart.find(item => item.productId === cleanProductId);
    if (item) {
        item.quantity = cleanQuantity;
        await saveCartToFirebase(currentCart);
    }
}

function updateCartCount() {
    const total = currentCart.reduce((sum, item) => sum + (item.quantity || 0), 0);
    document.querySelectorAll('#cartCount').forEach(span => span.textContent = total);
}

function getCartTotal() {
    return currentCart.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 0)), 0);
}

async function renderCartPage() {
    const container = document.getElementById('cartItems');
    if (!container) return;
    
    const user = await getCurrentUser();
    
    if (!currentCart.length) {
        container.innerHTML = '<p style="text-align:center;padding:2rem;"><img src="images/cart-non.png" style="width:80px;height:80px;"><br>Корзина пуста. <a href="catalog.html">Перейти в каталог</a></p>';
        updateCartTotalDisplay();
        
        // Скрываем кнопку оформления заказа
        const checkoutBtn = document.getElementById('checkoutBtn');
        if (checkoutBtn) checkoutBtn.style.display = 'none';
        return;
    }
    
    let html = '';
    for (const item of currentCart) {
        const imgHtml = item.imageUrl
            ? `<img src="${item.imageUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" onerror="this.src='images/paw.png'">`
            : `<img src="images/paw.png" style="width:50px;height:50px;">`;
        
        html += `<div class="cart-item">
            <div class="cart-item-image">${imgHtml}</div>
            <div class="cart-item-info">
                <h4>${escapeHtml(item.name)}</h4>
                <div style="color:#15803d;font-weight:bold;">${(item.price || 0).toLocaleString()} ₽</div>
                <div class="cart-item-quantity">
                    <button onclick="updateQuantity(${item.productId}, ${(item.quantity || 1) - 1})">-</button>
                    <span>${item.quantity || 1}</span>
                    <button onclick="updateQuantity(${item.productId}, ${(item.quantity || 1) + 1})">+</button>
                    <button class="delete-btn" onclick="removeFromCart(${item.productId})"><img src="images/trash.png" style="width:14px;height:14px;"></button>
                </div>
            </div>
            <div class="cart-item-total">${((item.price || 0) * (item.quantity || 1)).toLocaleString()} ₽</div>
        </div>`;
    }
    container.innerHTML = html;
    updateCartTotalDisplay();
    
    // Показываем/скрываем кнопку оформления заказа и предупреждение
    const checkoutBtn = document.getElementById('checkoutBtn');
    const authWarning = document.getElementById('authWarning');
    
    if (!user) {
        if (checkoutBtn) checkoutBtn.style.display = 'none';
        if (authWarning) {
            authWarning.style.display = 'flex';
            authWarning.innerHTML = `
                <p>⚠️ Для оформления заказа необходимо <strong>войти в аккаунт</strong></p>
                <div style="display:flex; gap:0.5rem;">
                    <a href="login.html" class="btn-primary" style="padding:0.5rem 1rem; font-size:0.8rem;">Войти</a>
                    <a href="register.html" style="background:#94a3b8; color:white; padding:0.5rem 1rem; border-radius:30px; text-decoration:none; font-size:0.8rem;">Регистрация</a>
                </div>
            `;
        }
    } else {
        if (checkoutBtn) checkoutBtn.style.display = 'block';
        if (authWarning) authWarning.style.display = 'none';
    }
}

function updateCartTotalDisplay() {
    const subtotal = getCartTotal();
    const delivery = subtotal > 1500 ? 0 : 250;
    const total = subtotal + delivery;
    
    if (document.getElementById('subtotal')) document.getElementById('subtotal').textContent = `${subtotal.toLocaleString()} ₽`;
    if (document.getElementById('deliveryPrice')) document.getElementById('deliveryPrice').textContent = `${delivery.toLocaleString()} ₽`;
    if (document.getElementById('total')) document.getElementById('total').textContent = `${total.toLocaleString()} ₽`;
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text).replace(/[&<>]/g, m => m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;');
}

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;
window.renderCartPage = renderCartPage;

loadCart();