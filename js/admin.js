// js/admin.js - ПОЛНАЯ ИСПРАВЛЕННАЯ ВЕРСИЯ

let editingProductDocId = null;
let currentSearchQuery = '';
let currentSortType = 'id_asc';
let currentPetTypeFilter = 'all';
let editingPromoId = null;

// ========== ФУНКЦИИ ДЛЯ ПОДКАТЕГОРИЙ ==========
function updateSubcategoryOptions(petType, selectElementId) {
    const select = document.getElementById(selectElementId);
    if (!select) return;
    
    if (petType !== 'all' && window.CATEGORIES_CONFIG && window.CATEGORIES_CONFIG[petType]) {
        const subcategories = window.getSubcategories(petType);
        select.innerHTML = '';
        
        for (const sub of subcategories) {
            const option = document.createElement('option');
            option.value = sub.id;
            option.textContent = sub.name;
            select.appendChild(option);
        }
    } else {
        select.innerHTML = '<option value="other">Прочее</option>';
    }
}

// ========== ПРОВЕРКА АДМИН ДОСТУПА ==========
async function checkAdminAccess() {
    const user = await getCurrentUser();
    if (!user || user.role !== 'admin') {
        const notAdminMsg = document.getElementById('notAdminMsg');
        const adminContent = document.getElementById('adminContent');
        if (notAdminMsg) notAdminMsg.style.display = 'block';
        if (adminContent) adminContent.style.display = 'none';
        return false;
    }
    const notAdminMsg = document.getElementById('notAdminMsg');
    const adminContent = document.getElementById('adminContent');
    if (notAdminMsg) notAdminMsg.style.display = 'none';
    if (adminContent) adminContent.style.display = 'block';
    return true;
}

function showAdminSection(section) {
    const sections = ['dashboardSection', 'productsSection', 'addProductSection', 'ordersSection', 'usersSection', 'promocodesSection'];
    for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(sections[i]);
        if (el) el.style.display = 'none';
    }
    const navLinks = document.querySelectorAll('.admin-sidebar a');
    for (let i = 0; i < navLinks.length; i++) {
        navLinks[i].classList.remove('active');
    }
    
    if (section === 'dashboard') {
        const el = document.getElementById('dashboardSection');
        if (el) el.style.display = 'block';
        const nav = document.getElementById('navDashboard');
        if (nav) nav.classList.add('active');
        renderDashboard();
    } else if (section === 'products') {
        const el = document.getElementById('productsSection');
        if (el) el.style.display = 'block';
        const nav = document.getElementById('navProducts');
        if (nav) nav.classList.add('active');
        renderProductsTable();
    } else if (section === 'addProduct') {
        const el = document.getElementById('addProductSection');
        if (el) el.style.display = 'block';
        const nav = document.getElementById('navAddProduct');
        if (nav) nav.classList.add('active');
        
        const petTypeSelect = document.getElementById('productPetType');
        if (petTypeSelect) {
            updateSubcategoryOptions(petTypeSelect.value, 'productSubcategory');
        }
    } else if (section === 'orders') {
        const el = document.getElementById('ordersSection');
        if (el) el.style.display = 'block';
        const nav = document.getElementById('navOrders');
        if (nav) nav.classList.add('active');
        renderOrdersTable();
    } else if (section === 'users') {
        const el = document.getElementById('usersSection');
        if (el) el.style.display = 'block';
        const nav = document.getElementById('navUsers');
        if (nav) nav.classList.add('active');
        renderUsersTable();
    } else if (section === 'promocodes') {
        const el = document.getElementById('promocodesSection');
        if (el) el.style.display = 'block';
        const nav = document.getElementById('navPromocodes');
        if (nav) nav.classList.add('active');
        renderPromocodesTable();
    }
}

async function renderDashboard() {
    try {
        const products = await getProducts();
        const orders = await getAllOrdersFromDB();
        const users = await getUsersFromDB();
        let totalRevenue = 0;
        for (let i = 0; i < orders.length; i++) {
            totalRevenue += orders[i].total || 0;
        }
        const statsGrid = document.getElementById('statsGrid');
        if (statsGrid) {
            statsGrid.innerHTML = `
                <div class="stat-card"><h3>📦 Товаров</h3><div class="value">${products.length}</div></div>
                <div class="stat-card"><h3>💰 Выручка</h3><div class="value">${totalRevenue.toLocaleString()} ₽</div></div>
                <div class="stat-card"><h3>📋 Заказов</h3><div class="value">${orders.length}</div></div>
                <div class="stat-card"><h3>👥 Пользователей</h3><div class="value">${users.length}</div></div>
            `;
        }
    } catch(e) {
        console.error(e);
    }
}

// js/admin.js - ОБНОВЛЁННАЯ ФУНКЦИЯ renderProductsTable

async function renderProductsTable() {
    try {
        let products = await getProducts();
        
        if (currentPetTypeFilter !== 'all') {
            products = products.filter(p => p.petType === currentPetTypeFilter);
        }
        
        if (currentSearchQuery) {
            const query = currentSearchQuery.toLowerCase();
            products = products.filter(p => 
                p.name.toLowerCase().includes(query) || 
                (p.brand && p.brand.toLowerCase().includes(query)) ||
                (p.article && p.article.toLowerCase().includes(query))
            );
        }
        
        const container = document.getElementById('productsList');
        if (!container) return;
        
        if (products.length === 0) {
            container.innerHTML = '<p style="text-align:center;padding:2rem;">📦 Нет товаров. Добавьте первый товар.</p>';
            return;
        }
        
        let html = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;">';
        html += '<thead><tr>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Артикул</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Изображение</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Название</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Категория</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Цена</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Остаток</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Действия</th>';
        html += '</tr></thead><tbody>';
        
        for (let i = 0; i < products.length; i++) {
            const p = products[i];
            const docId = p.id;
            const displayArticle = p.article || generateArticleNumber(i + 1);
            
            const imgHtml = p.imageUrl ? 
                `<img src="${p.imageUrl}" style="width:50px;height:50px;object-fit:cover;border-radius:8px;" onerror="this.src='images/paw.png'">` : 
                '<span style="font-size:1.5rem;">🐾</span>';
            
            let subcategoryName = 'Прочее';
            if (window.getSubcategoryName && p.petType && p.subcategory) {
                subcategoryName = window.getSubcategoryName(p.petType, p.subcategory);
            }
            
            html += '<tr>';
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;font-weight:bold;color:#15803d;">${displayArticle}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;text-align:center;">${imgHtml}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;"><strong>${escapeHtml(p.name)}</strong><br><span style="font-size:0.7rem;color:#64748b;">${escapeHtml(p.brand || '')}</span></td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${subcategoryName}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#15803d;font-weight:bold;">${(p.price || 0).toLocaleString()} ₽</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${p.stock || 0}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">`;
            html += `<button class="btn-edit" onclick="openEditModal('${docId}')" style="background:#eab308;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;margin-right:5px;">✏️ Редактировать</button>`;
            html += `<button class="btn-delete" onclick="deleteProductHandler('${docId}')" style="background:#ef4444;color:white;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">🗑️ Удалить</button>`;
            html += `</td>`;
            html += '</tr>';
        }
        
        html += '</tbody>}</div>';
        container.innerHTML = html;
    } catch(e) {
        console.error('Ошибка загрузки товаров:', e);
        const container = document.getElementById('productsList');
        if (container) {
            container.innerHTML = `<p style="text-align:center;padding:2rem;color:#dc2626;">❌ Ошибка загрузки товаров: ${e.message}</p>`;
        }
    }
}

// ========== ФУНКЦИЯ ПЕРЕИНДЕКСАЦИИ ==========
async function reindexProducts() {
    if (!confirm('Внимание! Переиндексация изменит ID всех товаров. Продолжить?')) {
        return;
    }
    
    const btn = document.querySelector('button[onclick="reindexProducts()"]');
    if (btn) {
        btn.textContent = '⏳ Переиндексация...';
        btn.disabled = true;
    }
    
    try {
        const snapshot = await db.collection('products').get();
        const products = [];
        
        snapshot.forEach(doc => {
            products.push({
                id: doc.id,
                data: doc.data()
            });
        });
        
        // Сортируем по дате создания
        products.sort((a, b) => {
            const dateA = a.data.createdAt || '';
            const dateB = b.data.createdAt || '';
            return dateA.localeCompare(dateB);
        });
        
        let counter = 1;
        
        for (const product of products) {
            await db.collection('products').doc(product.id).update({
                productId: counter
            });
            console.log(`✅ Товар ${product.id} получил ID: ${counter}`);
            counter++;
        }
        
        alert(`✅ Переиндексация завершена! Обновлено ${counter - 1} товаров`);
        
        if (typeof refreshProductsCache === 'function') {
            await refreshProductsCache();
        }
        
        await renderProductsTable();
        await renderDashboard();
        
    } catch (error) {
        console.error('Ошибка переиндексации:', error);
        alert('❌ Ошибка при переиндексации: ' + error.message);
    } finally {
        if (btn) {
            btn.textContent = '🔄 Переиндексировать ID товаров';
            btn.disabled = false;
        }
    }
}

function applyProductsFilters() {
    const searchInput = document.getElementById('searchProductsInput');
    const sortSelect = document.getElementById('sortProductsSelect');
    const petTypeSelect = document.getElementById('filterPetTypeSelect');
    
    if (searchInput) currentSearchQuery = searchInput.value;
    if (sortSelect) currentSortType = sortSelect.value;
    if (petTypeSelect) currentPetTypeFilter = petTypeSelect.value;
    
    renderProductsTable();
}

function resetProductsFilters() {
    const searchInput = document.getElementById('searchProductsInput');
    const sortSelect = document.getElementById('sortProductsSelect');
    const petTypeSelect = document.getElementById('filterPetTypeSelect');
    
    if (searchInput) searchInput.value = '';
    if (sortSelect) sortSelect.value = 'id_asc';
    if (petTypeSelect) petTypeSelect.value = 'all';
    
    currentSearchQuery = '';
    currentSortType = 'id_asc';
    currentPetTypeFilter = 'all';
    
    renderProductsTable();
}

function openEditModal(docId) {
    if (!docId) {
        alert('Ошибка: ID товара не передан');
        return;
    }
    editingProductDocId = docId;
    loadProductToEdit(docId);
    const modal = document.getElementById('editProductModal');
    if (modal) modal.classList.add('active');
}

function closeEditModal() {
    const modal = document.getElementById('editProductModal');
    if (modal) modal.classList.remove('active');
    editingProductDocId = null;
}

async function loadProductToEdit(docId) {
    if (!docId) {
        alert('Ошибка: ID товара не передан');
        closeEditModal();
        return;
    }
    
    try {
        const doc = await db.collection('products').doc(String(docId)).get();
        
        if (!doc.exists) {
            alert('Товар не найден в базе данных.');
            closeEditModal();
            renderProductsTable();
            return;
        }
        
        const p = doc.data();
        
        const nameInput = document.getElementById('editProductName');
        const priceInput = document.getElementById('editProductPrice');
        const stockInput = document.getElementById('editProductStock');
        const petTypeSelect = document.getElementById('editProductPetType');
        const brandInput = document.getElementById('editProductBrand');
        const imageInput = document.getElementById('editProductImage');
        const descInput = document.getElementById('editProductDescription');
        const popularSelect = document.getElementById('editProductIsPopular');
        const subcategorySelect = document.getElementById('editProductSubcategory');
        
        if (nameInput) nameInput.value = p.name || '';
        if (priceInput) priceInput.value = p.price || 0;
        if (stockInput) stockInput.value = p.stock || 0;
        if (petTypeSelect) petTypeSelect.value = p.petType || 'cat';
        if (brandInput) brandInput.value = p.brand || '';
        if (imageInput) imageInput.value = p.imageUrl || '';
        if (descInput) descInput.value = p.description || '';
        if (popularSelect) popularSelect.value = p.isPopular ? 'true' : 'false';
        
        if (petTypeSelect && subcategorySelect) {
            updateSubcategoryOptions(petTypeSelect.value, 'editProductSubcategory');
            setTimeout(() => {
                if (p.subcategory) {
                    subcategorySelect.value = p.subcategory;
                }
            }, 100);
        }
        
        const preview = document.getElementById('editImagePreview');
        if (preview) {
            if (p.imageUrl) {
                preview.innerHTML = `<img src="${p.imageUrl}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<span>🖼️</span>'">`;
            } else {
                preview.innerHTML = '<span>🖼️</span>';
            }
        }
    } catch(e) {
        console.error('Ошибка загрузки товара:', e);
        alert('Ошибка загрузки товара: ' + e.message);
        closeEditModal();
    }
}

async function saveEditedProduct() {
    if (!editingProductDocId) {
        alert('Ошибка: ID товара не найден');
        return;
    }
    
    const name = document.getElementById('editProductName').value;
    const price = parseInt(document.getElementById('editProductPrice').value);
    const stock = parseInt(document.getElementById('editProductStock').value);
    const petType = document.getElementById('editProductPetType').value;
    const brand = document.getElementById('editProductBrand').value;
    const imageUrl = document.getElementById('editProductImage').value || null;
    const description = document.getElementById('editProductDescription').value;
    const isPopular = document.getElementById('editProductIsPopular').value === 'true';
    const subcategory = document.getElementById('editProductSubcategory')?.value || 'other';
    
    if (!name || !price) {
        alert('Заполните название и цену!');
        return;
    }
    
    try {
        await db.collection('products').doc(String(editingProductDocId)).update({
            name: name,
            price: price,
            stock: stock,
            petType: petType,
            brand: brand,
            imageUrl: imageUrl,
            description: description,
            isPopular: isPopular,
            subcategory: subcategory
        });
        
        closeEditModal();
        await renderProductsTable();
        await renderDashboard();
        alert('✅ Товар успешно обновлён!');
    } catch(e) {
        console.error('Ошибка сохранения:', e);
        alert('❌ Ошибка при сохранении: ' + e.message);
    }
}

// js/admin.js - ОБНОВЛЁННАЯ ФУНКЦИЯ addProduct

// js/admin.js - ОБНОВЛЁННАЯ ФУНКЦИЯ addProduct С АРТИКУЛОМ

async function addProduct() {
    try {
        const name = document.getElementById('productName').value;
        const price = parseInt(document.getElementById('productPrice').value);
        const stock = parseInt(document.getElementById('productStock').value);
        const petType = document.getElementById('productPetType').value;
        const brand = document.getElementById('productBrand').value;
        const imageUrl = document.getElementById('productImage').value || null;
        const description = document.getElementById('productDescription').value;
        const isPopular = document.getElementById('productIsPopular').value === 'true';
        const subcategory = document.getElementById('productSubcategory')?.value || 'other';
        
        if (!name || !price) {
            alert('Заполните название и цену!');
            return;
        }
        
        // Генерируем уникальный артикул
        const article = await getNextArticleNumber();
        console.log(`🆕 Новый товар получит артикул: ${article}`);
        
        const newProduct = {
            article: article,
            name: name,
            price: price,
            oldPrice: null,
            stock: stock,
            petType: petType,
            brand: brand || '',
            imageUrl: imageUrl,
            description: description || '',
            isPopular: isPopular,
            subcategory: subcategory,
            isActive: true,
            rating: 0,
            reviewsCount: 0,
            createdAt: new Date().toISOString()
        };
        
        await db.collection('products').add(newProduct);
        alert(`✅ Товар добавлен! Артикул: ${article}`);
        
        // Очищаем форму
        document.getElementById('productName').value = '';
        document.getElementById('productPrice').value = '';
        document.getElementById('productStock').value = '';
        document.getElementById('productBrand').value = '';
        document.getElementById('productImage').value = '';
        document.getElementById('productDescription').value = '';
        const preview = document.getElementById('imagePreview');
        if (preview) preview.innerHTML = '<span>🖼️</span>';
        
        // Очищаем кэш
        if (typeof refreshProductsCache === 'function') {
            await refreshProductsCache();
        }
        
        await renderProductsTable();
        await renderDashboard();
        showAdminSection('products');
    } catch(e) {
        console.error('Ошибка добавления:', e);
        alert('❌ Ошибка при добавлении товара: ' + e.message);
    }
}

async function deleteProductHandler(docId) {
    if (!docId) {
        alert('Ошибка: ID товара не найден');
        return;
    }
    
    if (!confirm('Вы уверены, что хотите удалить этот товар?')) {
        return;
    }
    
    try {
        const doc = await db.collection('products').doc(String(docId)).get();
        if (!doc.exists) {
            alert('Товар уже был удалён или не существует');
            renderProductsTable();
            return;
        }
        
        const deletedProductId = doc.data().productId;
        await db.collection('products').doc(String(docId)).delete();
        
        // НЕ переиндексируем, просто очищаем кэш
        if (typeof refreshProductsCache === 'function') {
            await refreshProductsCache();
        }
        
        console.log(`✅ Товар с ID ${deletedProductId} удалён`);
        
        await renderProductsTable();
        await renderDashboard();
        alert(`✅ Товар удалён! (ID: ${deletedProductId})`);
    } catch(e) {
        console.error('Ошибка при удалении:', e);
        alert('❌ Ошибка при удалении товара: ' + e.message);
    }
}

async function renderOrdersTable() {
    try {
        const orders = await getAllOrdersFromDB();
        const container = document.getElementById('ordersList');
        if (!container) return;
        
        if (!orders || orders.length === 0) {
            container.innerHTML = '<p style="text-align:center;padding:2rem;">Нет заказов</p>';
            return;
        }
        
        let html = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;">';
        html += '<thead><tr>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">№</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Дата</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Клиент</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Сумма</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Статус</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Действия</th>';
        html += '</tr></thead><tbody>';
        
        for (let i = 0; i < orders.length; i++) {
            const o = orders[i];
            let shortId = String(o.id);
            if (shortId.length > 6) shortId = shortId.slice(-6);
            html += '<tr>';
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">#${shortId}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${new Date(o.createdAt).toLocaleString()}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${escapeHtml(o.fullName || o.userName || '-')}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#15803d;font-weight:bold;">${(o.total || 0).toLocaleString()} ₽</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">`;
            html += `<select onchange="updateOrderStatusHandler('${o.id}', this.value)" style="padding:4px 8px;border-radius:20px;border:1px solid #cbd5e1;">`;
            html += `<option value="new" ${o.status === 'new' ? 'selected' : ''}>🆕 Новый</option>`;
            html += `<option value="paid" ${o.status === 'paid' ? 'selected' : ''}>💳 Оплачен</option>`;
            html += `<option value="shipped" ${o.status === 'shipped' ? 'selected' : ''}>🚚 Доставка</option>`;
            html += `<option value="completed" ${o.status === 'completed' ? 'selected' : ''}>✅ Выполнен</option>`;
            html += `<option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>❌ Отменён</option>`;
            html += `</select>`;
            html += `</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;"><button class="btn-delete" onclick="deleteOrderHandler('${o.id}')" style="background:#ef4444;color:white;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">🗑️ Удалить</button></td>`;
            html += '</tr>';
        }
        
        html += '</tbody>}</div>';
        container.innerHTML = html;
    } catch(e) {
        console.error(e);
    }
}

async function updateOrderStatusHandler(id, status) {
    try {
        await updateOrderStatusInDB(id, status);
        renderOrdersTable();
        renderDashboard();
        alert('✅ Статус обновлён');
    } catch(e) {
        console.error(e);
        alert('❌ Ошибка');
    }
}

async function deleteOrderHandler(id) {
    if (confirm('Удалить заказ?')) {
        try {
            await deleteOrderFromDB(id);
            renderOrdersTable();
            renderDashboard();
            alert('✅ Заказ удалён');
        } catch(e) {
            console.error(e);
            alert('❌ Ошибка');
        }
    }
}

async function renderUsersTable() {
    try {
        const users = await getUsersFromDB();
        const container = document.getElementById('usersList');
        if (!container) return;
        
        if (!users || users.length === 0) {
            container.innerHTML = '<p style="text-align:center;padding:2rem;">Нет пользователей</p>';
            return;
        }
        
        let html = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;">';
        html += '<thead><tr>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">ID</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Имя</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Email</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Телефон</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Роль</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Действия</th>';
        html += '<tr></thead><tbody>';
        
        for (let i = 0; i < users.length; i++) {
            const u = users[i];
            let shortId = String(u.id);
            if (shortId.length > 6) shortId = shortId.slice(-6);
            html += '<tr>';
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${shortId}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${escapeHtml(u.name || '-')}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${escapeHtml(u.email)}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${escapeHtml(u.phone || '-')}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${u.role === 'admin' ? '👑 Админ' : '👤 Пользователь'}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">`;
            if (u.role !== 'admin') {
                html += `<button class="btn-delete" onclick="deleteUserHandler('${u.id}')" style="background:#ef4444;color:white;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">🗑️ Удалить</button>`;
            } else {
                html += '-';
            }
            html += `</td>`;
            html += '</tr>';
        }
        
        html += '</tbody>}</div>';
        container.innerHTML = html;
    } catch(e) {
        console.error(e);
    }
}

async function deleteUserHandler(id) {
    if (confirm('Удалить пользователя?')) {
        try {
            await deleteUserFromDB(id);
            renderUsersTable();
            renderDashboard();
            alert('✅ Пользователь удалён');
        } catch(e) {
            console.error(e);
            alert('❌ Ошибка');
        }
    }
}

async function renderPromocodesTable() {
    try {
        const promocodes = await getAllPromoCodes();
        const container = document.getElementById('promocodesList');
        if (!container) return;
        
        if (!promocodes || promocodes.length === 0) {
            container.innerHTML = '<p style="text-align:center;padding:2rem;">🎟️ Нет промокодов. Добавьте первый промокод.</p>';
            return;
        }
        
        let html = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;">';
        html += '<thead><tr>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Код</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Описание</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Скидка</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Мин. заказ</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Использовано</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Срок действия</th>';
        html += '<th style="padding:12px;text-align:left;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Действия</th>';
        html += '</tr></thead><tbody>';
        
        const now = new Date();
        
        for (let p of promocodes) {
            const isExpired = p.expiresAt && new Date(p.expiresAt) < now;
            const discountText = p.discountType === 'percentage' 
                ? `${p.discountValue}%` 
                : `${p.discountValue.toLocaleString()} ₽`;
            const expiresText = p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : '∞';
            const maxUsesText = p.maxUses ? `${p.usedCount || 0}/${p.maxUses}` : `${p.usedCount || 0}/∞`;
            
            html += `<tr style="${isExpired ? 'opacity:0.6;' : ''}">`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;"><strong>${escapeHtml(p.code)}</strong></td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${escapeHtml(p.description || '-')}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#15803d;font-weight:bold;">${discountText}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${p.minOrderAmount > 0 ? p.minOrderAmount.toLocaleString() + ' ₽' : '0 ₽'}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${maxUsesText}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">${expiresText}</td>`;
            html += `<td style="padding:12px;border-bottom:1px solid #e2e8f0;">`;
            html += `<button class="btn-edit" onclick="openEditPromoModal('${p.id}')" style="background:#eab308;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;margin-right:5px;">✏️ Редактировать</button>`;
            html += `<button class="btn-delete" onclick="deletePromoCodeHandler('${p.id}')" style="background:#ef4444;color:white;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">🗑️ Удалить</button>`;
            html += `</td>`;
            html += `</tr>`;
        }
        
        html += '</tbody>}</div>';
        container.innerHTML = html;
    } catch(e) {
        console.error(e);
    }
}

function openAddPromoModal() {
    editingPromoId = null;
    const modalTitle = document.getElementById('promoModalTitle');
    if (modalTitle) modalTitle.innerHTML = '➕ Добавить промокод';
    
    const codeInput = document.getElementById('promoCodeInput');
    const descInput = document.getElementById('promoDescription');
    const typeSelect = document.getElementById('promoDiscountType');
    const valueInput = document.getElementById('promoDiscountValue');
    const minOrderInput = document.getElementById('promoMinOrder');
    const maxDiscountInput = document.getElementById('promoMaxDiscount');
    const expiresInput = document.getElementById('promoExpiresAt');
    const maxUsesInput = document.getElementById('promoMaxUses');
    const perUserInput = document.getElementById('promoPerUserLimit');
    
    if (codeInput) codeInput.value = '';
    if (descInput) descInput.value = '';
    if (typeSelect) typeSelect.value = 'percentage';
    if (valueInput) valueInput.value = '';
    if (minOrderInput) minOrderInput.value = '0';
    if (maxDiscountInput) maxDiscountInput.value = '';
    if (expiresInput) expiresInput.value = '';
    if (maxUsesInput) maxUsesInput.value = '';
    if (perUserInput) perUserInput.value = '1';
    
    const modal = document.getElementById('promoModal');
    if (modal) modal.classList.add('active');
}

async function openEditPromoModal(promoId) {
    editingPromoId = promoId;
    try {
        const promocodes = await getAllPromoCodes();
        const promo = promocodes.find(p => p.id === promoId);
        if (!promo) return;
        
        const modalTitle = document.getElementById('promoModalTitle');
        if (modalTitle) modalTitle.innerHTML = '✏️ Редактировать промокод';
        
        const codeInput = document.getElementById('promoCodeInput');
        const descInput = document.getElementById('promoDescription');
        const typeSelect = document.getElementById('promoDiscountType');
        const valueInput = document.getElementById('promoDiscountValue');
        const minOrderInput = document.getElementById('promoMinOrder');
        const maxDiscountInput = document.getElementById('promoMaxDiscount');
        const expiresInput = document.getElementById('promoExpiresAt');
        const maxUsesInput = document.getElementById('promoMaxUses');
        const perUserInput = document.getElementById('promoPerUserLimit');
        
        if (codeInput) codeInput.value = promo.code;
        if (descInput) descInput.value = promo.description || '';
        if (typeSelect) typeSelect.value = promo.discountType;
        if (valueInput) valueInput.value = promo.discountValue;
        if (minOrderInput) minOrderInput.value = promo.minOrderAmount || 0;
        if (maxDiscountInput) maxDiscountInput.value = promo.maxDiscount || '';
        if (expiresInput && promo.expiresAt) {
            const date = new Date(promo.expiresAt);
            expiresInput.value = date.toISOString().slice(0, 16);
        } else if (expiresInput) {
            expiresInput.value = '';
        }
        if (maxUsesInput) maxUsesInput.value = promo.maxUses || '';
        if (perUserInput) perUserInput.value = promo.perUserLimit || 1;
        
        const modal = document.getElementById('promoModal');
        if (modal) modal.classList.add('active');
    } catch(e) {
        console.error(e);
        alert('Ошибка загрузки промокода');
    }
}

function closePromoModal() {
    const modal = document.getElementById('promoModal');
    if (modal) modal.classList.remove('active');
    editingPromoId = null;
}

async function savePromoCode() {
    const codeInput = document.getElementById('promoCodeInput');
    const descInput = document.getElementById('promoDescription');
    const typeSelect = document.getElementById('promoDiscountType');
    const valueInput = document.getElementById('promoDiscountValue');
    const minOrderInput = document.getElementById('promoMinOrder');
    const maxDiscountInput = document.getElementById('promoMaxDiscount');
    const expiresInput = document.getElementById('promoExpiresAt');
    const maxUsesInput = document.getElementById('promoMaxUses');
    const perUserInput = document.getElementById('promoPerUserLimit');
    
    const code = codeInput ? codeInput.value.trim().toUpperCase() : '';
    const description = descInput ? descInput.value : '';
    const discountType = typeSelect ? typeSelect.value : 'percentage';
    const discountValue = valueInput ? parseFloat(valueInput.value) : 0;
    const minOrderAmount = minOrderInput ? parseFloat(minOrderInput.value) || 0 : 0;
    const maxDiscount = maxDiscountInput && maxDiscountInput.value ? parseFloat(maxDiscountInput.value) : null;
    const expiresAt = expiresInput && expiresInput.value ? expiresInput.value : null;
    const maxUses = maxUsesInput && maxUsesInput.value ? parseInt(maxUsesInput.value) : null;
    const perUserLimit = perUserInput ? parseInt(perUserInput.value) || 1 : 1;
    
    if (!code) {
        alert('Введите код промокода');
        return;
    }
    if (!discountValue || discountValue <= 0) {
        alert('Введите корректное значение скидки');
        return;
    }
    if (discountType === 'percentage' && discountValue > 100) {
        alert('Процент скидки не может превышать 100%');
        return;
    }
    
    const promoData = {
        code, description, discountType, discountValue,
        minOrderAmount, maxDiscount, expiresAt, maxUses, perUserLimit
    };
    
    try {
        if (editingPromoId) {
            await updatePromoCode(editingPromoId, promoData);
            alert('✅ Промокод обновлён');
        } else {
            await addPromoCode(promoData);
            alert('✅ Промокод добавлен');
        }
        closePromoModal();
        await renderPromocodesTable();
    } catch(e) {
        alert('❌ Ошибка: ' + e.message);
    }
}

async function deletePromoCodeHandler(promoId) {
    if (!confirm('Удалить промокод?')) return;
    try {
        await deletePromoCode(promoId);
        alert('✅ Промокод удалён');
        await renderPromocodesTable();
    } catch(e) {
        alert('❌ Ошибка удаления');
    }
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text).replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ========== ЭКСПОРТ ФУНКЦИЙ В ГЛОБАЛЬНУЮ ОБЛАСТЬ ==========
window.showAdminSection = showAdminSection;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.saveEditedProduct = saveEditedProduct;
window.addProduct = addProduct;
window.deleteProductHandler = deleteProductHandler;
window.updateOrderStatusHandler = updateOrderStatusHandler;
window.deleteOrderHandler = deleteOrderHandler;
window.deleteUserHandler = deleteUserHandler;
window.applyProductsFilters = applyProductsFilters;
window.resetProductsFilters = resetProductsFilters;
window.openAddPromoModal = openAddPromoModal;
window.openEditPromoModal = openEditPromoModal;
window.closePromoModal = closePromoModal;
window.savePromoCode = savePromoCode;
window.deletePromoCodeHandler = deletePromoCodeHandler;
window.renderPromocodesTable = renderPromocodesTable;
window.updateSubcategoryOptions = updateSubcategoryOptions;
window.reindexProducts = reindexProducts;

// ========== ИНИЦИАЛИЗАЦИЯ ==========
document.addEventListener('DOMContentLoaded', function() {
    const productPetType = document.getElementById('productPetType');
    if (productPetType) {
        productPetType.addEventListener('change', function() {
            updateSubcategoryOptions(this.value, 'productSubcategory');
        });
    }
    
    const editProductPetType = document.getElementById('editProductPetType');
    if (editProductPetType) {
        editProductPetType.addEventListener('change', function() {
            updateSubcategoryOptions(this.value, 'editProductSubcategory');
        });
    }
    
    const productImage = document.getElementById('productImage');
    if (productImage) {
        productImage.addEventListener('input', function(e) {
            const preview = document.getElementById('imagePreview');
            if (preview) {
                const url = e.target.value;
                if (url) {
                    preview.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<span>🖼️</span>'">`;
                } else {
                    preview.innerHTML = '<span>🖼️</span>';
                }
            }
        });
    }
    
    const editProductImage = document.getElementById('editProductImage');
    if (editProductImage) {
        editProductImage.addEventListener('input', function(e) {
            const preview = document.getElementById('editImagePreview');
            if (preview) {
                const url = e.target.value;
                if (url) {
                    preview.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<span>🖼️</span>'">`;
                } else {
                    preview.innerHTML = '<span>🖼️</span>';
                }
            }
        });
    }
    
    const searchInput = document.getElementById('searchProductsInput');
    const sortSelect = document.getElementById('sortProductsSelect');
    const petTypeSelect = document.getElementById('filterPetTypeSelect');
    
    if (searchInput) {
        searchInput.addEventListener('input', applyProductsFilters);
    }
    if (sortSelect) {
        sortSelect.addEventListener('change', applyProductsFilters);
    }
    if (petTypeSelect) {
        petTypeSelect.addEventListener('change', applyProductsFilters);
    }
    
    if (window.location.pathname.indexOf('admin.html') !== -1) {
        checkAdminAccess().then(function(ok) {
            if (ok) {
                console.log('✅ Админ доступ разрешён');
                showAdminSection('dashboard');
            }
        });
    }
    // Инициализация счётчика ID при загрузке
document.addEventListener('DOMContentLoaded', async function() {
    // ... существующий код ...
    
    // В конце admin.js добавьте
(async function initArticleSystem() {
    await initArticleCounter();
    console.log('✅ Система артикулов активирована');
})();
});
});