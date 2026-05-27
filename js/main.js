// js/main.js
async function renderPopularProducts() {
    const grid = document.getElementById('popularGrid');
    if (!grid) return;
    const products = await getProducts();
    const popular = products.filter(p => p.isPopular).slice(0, 4);
    let html = '';
    for (const p of popular) {
        const imageHtml = p.imageUrl ? `<img src="${p.imageUrl}" style="width:140px;height:140px;object-fit:contain;">` : `<img src="images/paw.png" style="width:140px;height:140px;object-fit:contain;">`;
        html += `<div class="product-card" onclick="window.location.href='catalog.html'"><div class="product-img">${imageHtml}</div>
                <div class="product-info"><div class="product-title">${p.name}</div><div class="product-price">${p.price.toLocaleString()} ₽</div>
                <button class="add-to-cart" onclick="event.stopPropagation(); addToCart('${p.id}', 1, { name: '${p.name}', price: ${p.price}, imageUrl: '${p.imageUrl || ''}' })">В корзину</button></div></div>`;
    }
    grid.innerHTML = html;
}

function initAnimations() {
    document.querySelectorAll('.category-card').forEach(card => {
        const img = card.querySelector('img[data-static][data-gif]');
        if (!img) return;
        const staticSrc = img.getAttribute('data-static');
        const gifSrc = img.getAttribute('data-gif');
        card.addEventListener('mouseenter', () => img.src = gifSrc);
        card.addEventListener('mouseleave', () => img.src = staticSrc);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    await renderPopularProducts();
    updateCartCount();
    updateAuthUI();
    initAnimations();
    document.getElementById('searchBtn')?.addEventListener('click', () => { const val = document.getElementById('searchInput').value; if (val) window.location.href = `catalog.html?search=${encodeURIComponent(val)}`; });
});