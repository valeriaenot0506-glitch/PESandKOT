// js/catalog.js - ПОЛНАЯ РАБОЧАЯ ВЕРСИЯ

let allProducts = [];

// ========== ЗАГРУЗКА ТОВАРОВ ==========
async function loadProducts() {
    console.log('🔄 Загрузка товаров...');
    
    const grid = document.getElementById('catalogGrid');
    if (!grid) {
        console.error('❌ catalogGrid не найден');
        return;
    }
    
    grid.innerHTML = '<div class="loading-spinner" style="text-align:center;padding:2rem;">⏳ Загрузка...</div>';
    
    try {
        const snapshot = await db.collection('products').get();
        allProducts = [];
        
        snapshot.forEach(doc => {
            const data = doc.data();
            allProducts.push({
                id: doc.id,
                name: data.name || 'Без названия',
                price: data.price || 0,
                stock: data.stock || 0,
                imageUrl: data.imageUrl || null,
                article: data.article || `PET-${String(allProducts.length + 1).padStart(6, '0')}`,
                petType: data.petType || 'other',
                brand: data.brand || '',
                oldPrice: data.oldPrice || null,
                description: data.description || '',
                subcategory: data.subcategory || 'other'
            });
        });
        
        console.log('✅ Загружено:', allProducts.length, 'товаров');
        
        if (allProducts.length === 0) {
            grid.innerHTML = '<div style="text-align:center;padding:3rem;">📦 Нет товаров</div>';
            return;
        }
        
        populateBrandFilter();
        applyFiltersFromUrl();
        
    } catch (error) {
        console.error('❌ Ошибка:', error);
        grid.innerHTML = `<div style="text-align:center;padding:3rem;color:#dc2626;">❌ Ошибка: ${error.message}</div>`;
    }
}

// ========== ЗАПОЛНЕНИЕ БРЕНДОВ ==========
function populateBrandFilter() {
    const brandSelect = document.getElementById('filterBrand');
    if (!brandSelect) return;
    
    const brands = [...new Set(allProducts.map(p => p.brand).filter(b => b && b.trim()))];
    brands.sort();
    
    brandSelect.innerHTML = '<option value="all">Все бренды</option>';
    brands.forEach(brand => {
        const option = document.createElement('option');
        option.value = brand;
        option.textContent = brand;
        brandSelect.appendChild(option);
    });
    console.log('✅ Бренды загружены:', brands.length);
}

// ========== ПАРАМЕТРЫ ИЗ URL ==========
function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const pet = params.get('pet');
    console.log('🔍 Параметр pet из URL:', pet);
    return { pet: pet };
}

function applyFiltersFromUrl() {
    const urlParams = getUrlParams();
    
    if (urlParams.pet && urlParams.pet !== 'all') {
        const petSelect = document.getElementById('filterPetType');
        if (petSelect) {
            petSelect.value = urlParams.pet;
            console.log('✅ Установлен фильтр питомца:', urlParams.pet);
            // Триггерим событие change для обновления подкатегорий
            petSelect.dispatchEvent(new Event('change'));
        }
    }
    
    applyFilters();
}

// ========== ФИЛЬТРАЦИЯ ==========
function applyFilters() {
    if (!allProducts.length) {
        console.log('⏳ Товары ещё не загружены');
        return;
    }
    
    let products = [...allProducts];
    
    const petType = document.getElementById('filterPetType')?.value || 'all';
    if (petType !== 'all') {
        products = products.filter(p => p.petType === petType);
        console.log(`🐾 Фильтр по питомцу: ${petType}, осталось: ${products.length}`);
    }
    
    const subcategory = document.getElementById('filterSubcategory')?.value || 'all';
    if (subcategory !== 'all') {
        products = products.filter(p => p.subcategory === subcategory);
    }
    
    const priceMin = parseInt(document.getElementById('priceMin')?.value) || 0;
    const priceMax = parseInt(document.getElementById('priceMax')?.value) || 100000;
    products = products.filter(p => p.price >= priceMin && p.price <= priceMax);
    
    const brand = document.getElementById('filterBrand')?.value || 'all';
    if (brand !== 'all') {
        products = products.filter(p => p.brand === brand);
    }
    
    const inStockOnly = document.getElementById('inStockOnly')?.checked || false;
    if (inStockOnly) {
        products = products.filter(p => p.stock > 0);
    }
    
    const search = document.getElementById('searchInput')?.value || '';
    if (search) {
        const s = search.toLowerCase();
        products = products.filter(p => 
            p.name.toLowerCase().includes(s) || 
            (p.brand && p.brand.toLowerCase().includes(s))
        );
    }
    
    const sort = document.getElementById('sortSelect')?.value || 'default';
    if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);
    else if (sort === 'name-asc') products.sort((a, b) => a.name.localeCompare(b.name));
    
    const countEl = document.getElementById('productsCount');
    if (countEl) countEl.innerHTML = `📦 Найдено товаров: ${products.length}`;
    
    renderCatalog(products);
}

function resetFilters() {
    document.getElementById('filterPetType').value = 'all';
    document.getElementById('priceMin').value = 0;
    document.getElementById('priceMax').value = 10000;
    document.getElementById('filterBrand').value = 'all';
    document.getElementById('inStockOnly').checked = false;
    document.getElementById('searchInput').value = '';
    document.getElementById('sortSelect').value = 'default';
    document.getElementById('subcategoryFilterSection').style.display = 'none';
    document.getElementById('filterSubcategory').value = 'all';
    applyFilters();
}

// ========== ОТОБРАЖЕНИЕ КАТАЛОГА ==========
function renderCatalog(products) {
    const grid = document.getElementById('catalogGrid');
    if (!grid) return;
    
    if (!products.length) {
        grid.innerHTML = '<div style="text-align:center;padding:3rem;">❌ Товаров не найдено</div>';
        return;
    }
    
    // Принудительно устанавливаем класс для сетки
    grid.className = 'products-grid';
    grid.innerHTML = '';
    
    for (const p of products) {
        const discount = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
        const imgHtml = p.imageUrl 
            ? `<img src="${p.imageUrl}" style="width:100%;height:100%;object-fit:cover;" onerror="this.src='images/paw.png'">`
            : `<img src="images/paw.png" style="width:80px;height:80px;object-fit:contain;">`;
        
        const card = document.createElement('div');
        card.className = 'product-card';
        card.setAttribute('data-id', p.id);
        card.innerHTML = `
            ${p.oldPrice ? `<div class="product-badge" style="position:absolute;top:12px;left:12px;background:#ef4444;color:white;font-size:0.7rem;font-weight:700;padding:4px 12px;border-radius:30px;">-${discount}%</div>` : ''}
            <div class="product-img">${imgHtml}</div>
            <div class="product-info">
                <div class="product-title">${escapeHtml(p.name)}</div>
                <div style="font-size:0.7rem; color:#64748b; margin:0.2rem 0;">${p.article}</div>
                ${p.brand ? `<div style="font-size:0.7rem; color:#64748b;">${escapeHtml(p.brand)}</div>` : ''}
                <div class="product-price-wrapper">
                    <span class="product-current-price">${p.price.toLocaleString()} ₽</span>
                    ${p.oldPrice ? `<span class="product-old-price">${p.oldPrice.toLocaleString()} ₽</span>` : ''}
                </div>
                <div class="product-stock ${p.stock > 0 ? 'stock-in' : 'stock-out'}">
                    ${p.stock > 0 ? `✅ В наличии (${p.stock} шт.)` : '❌ Нет в наличии'}
                </div>
                <button class="add-to-cart" data-id="${p.id}" data-name="${escapeHtml(p.name)}" data-price="${p.price}" data-image="${p.imageUrl || ''}">
                    <img src="images/cart.png" class="icon-btn" style="width:14px;height:14px;"> В корзину
                </button>
            </div>
        `;
        grid.appendChild(card);
    }
    
    // Обработчики кнопок "В корзину"
    document.querySelectorAll('.add-to-cart').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            await window.addToCart(btn.dataset.id, 1, {
                name: btn.dataset.name,
                price: parseInt(btn.dataset.price),
                imageUrl: btn.dataset.image
            });
        });
    });
    
    // Обработчики карточек (открытие модалки)
    document.querySelectorAll('.product-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.add-to-cart')) {
                openModal(card.dataset.id);
            }
        });
    });
    
    console.log('✅ Отображено товаров:', products.length);
}

// ========== ПОДКАТЕГОРИИ ==========
function setupSubcategoryFilter() {
    const petSelect = document.getElementById('filterPetType');
    const subcatSection = document.getElementById('subcategoryFilterSection');
    const subcatSelect = document.getElementById('filterSubcategory');
    
    if (!petSelect) return;
    
    petSelect.addEventListener('change', function() {
        const pet = this.value;
        
        if (pet !== 'all' && window.CATEGORIES_CONFIG && window.CATEGORIES_CONFIG[pet]) {
            subcatSection.style.display = 'block';
            const subcats = window.getSubcategories(pet);
            subcatSelect.innerHTML = '<option value="all">Все категории</option>';
            subcats.forEach(sub => {
                const option = document.createElement('option');
                option.value = sub.id;
                option.textContent = sub.name;
                subcatSelect.appendChild(option);
            });
        } else {
            subcatSection.style.display = 'none';
            subcatSelect.value = 'all';
        }
        applyFilters();
    });
}

// ========== МОДАЛЬНОЕ ОКНО ==========
async function openModal(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) {
        alert('Товар не найден');
        return;
    }
    
    const modal = document.getElementById('productModal');
    document.getElementById('modalName').innerHTML = product.name;
    document.getElementById('modalBrand').innerHTML = product.brand || 'ПЁСиКОТ';
    document.getElementById('modalPrice').innerHTML = `${product.price.toLocaleString()} ₽`;
    document.getElementById('modalOldPrice').innerHTML = product.oldPrice ? `${product.oldPrice.toLocaleString()} ₽` : '';
    document.getElementById('modalOldPrice').style.display = product.oldPrice ? 'inline' : 'none';
    document.getElementById('modalStock').innerHTML = product.stock > 0 ? `✅ В наличии (${product.stock} шт.)` : '❌ Нет в наличии';
    document.getElementById('modalDescription').innerHTML = product.description || 'Описание отсутствует';
    document.getElementById('modalPetType').innerHTML = { cat: 'Кошки', dog: 'Собаки', rodent: 'Грызуны', bird: 'Птицы', fish: 'Рыбы' }[product.petType] || product.petType;
    document.getElementById('modalBrandValue').innerHTML = product.brand || 'ПЁСиКОТ';
    document.getElementById('modalSku').innerHTML = product.article;
    
    const modalImage = document.getElementById('modalImage');
    if (product.imageUrl) {
        modalImage.innerHTML = `<div style="background:#f1f5f9;border-radius:20px;padding:20px;display:flex;align-items:center;justify-content:center;min-height:400px;"><img src="${product.imageUrl}" style="width:100%;max-width:450px;max-height:380px;object-fit:contain;border-radius:16px;" onerror="this.src='images/paw.png'"></div>`;
    } else {
        modalImage.innerHTML = `<div style="background:#f1f5f9;border-radius:20px;padding:80px;display:flex;align-items:center;justify-content:center;min-height:400px;"><img src="images/paw.png" style="width:120px;height:120px;opacity:0.4;"></div>`;
    }
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('productModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text).replace(/[&<>]/g, m => m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;');
}

// ========== ЭКСПОРТ ==========
window.applyFilters = applyFilters;
window.resetFilters = resetFilters;
window.openModal = openModal;
window.closeModal = closeModal;

// ========== ЗАПУСК ==========
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM загружен, инициализация...');
    loadProducts();
    setupSubcategoryFilter();
    
    document.getElementById('searchBtn')?.addEventListener('click', () => applyFilters());
    document.getElementById('searchInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') applyFilters();
    });
    document.getElementById('sortSelect')?.addEventListener('change', () => applyFilters());
    
    const modal = document.getElementById('productModal');
    modal?.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
});

updateCartCount();