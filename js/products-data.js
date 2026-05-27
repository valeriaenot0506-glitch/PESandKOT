// products-data.js
const DEFAULT_PRODUCTS = [
    { id: 1, name: "Корм Acana для кошек", price: 2450, oldPrice: 2900, stock: 15, petType: "cat", brand: "Acana", image: "🐱", imageUrl: null, description: "Полнорационный сухой корм для кошек. Беззерновой.", isPopular: true, isActive: true, createdAt: "2024-01-01" },
    { id: 2, name: "Корм Royal Canin для собак", price: 3200, oldPrice: null, stock: 8, petType: "dog", brand: "Royal Canin", image: "🐶", imageUrl: null, description: "Для собак мелких пород.", isPopular: true, isActive: true, createdAt: "2024-01-01" },
    { id: 3, name: "Наполнитель древесный", price: 450, oldPrice: null, stock: 30, petType: "cat", brand: "Clean Paws", image: "🪵", imageUrl: null, description: "Экологичный наполнитель 10л.", isPopular: false, isActive: true, createdAt: "2024-01-01" },
    { id: 4, name: "Игрушка-мышка", price: 180, oldPrice: 250, stock: 50, petType: "cat", brand: "Trixie", image: "🐭", imageUrl: null, description: "Мягкая игрушка с кошачьей мятой.", isPopular: true, isActive: true, createdAt: "2024-01-01" },
    { id: 5, name: "Когтеточка-домик", price: 1890, oldPrice: null, stock: 5, petType: "cat", brand: "Zigzag", image: "🏠", imageUrl: null, description: "Когтеточка с домиком, 45 см.", isPopular: false, isActive: true, createdAt: "2024-01-01" },
    { id: 6, name: "Корм Little One для грызунов", price: 380, oldPrice: null, stock: 20, petType: "rodent", brand: "Little One", image: "🐹", imageUrl: null, description: "Зерновая смесь для хомяков.", isPopular: false, isActive: true, createdAt: "2024-01-01" },
    { id: 7, name: "Шлейка для собак", price: 650, oldPrice: 890, stock: 12, petType: "dog", brand: "PetMaster", image: "🦮", imageUrl: null, description: "Нейлоновая шлейка, размер M.", isPopular: true, isActive: true, createdAt: "2024-01-01" },
    { id: 8, name: "Клетка для птиц", price: 3450, oldPrice: null, stock: 3, petType: "bird", brand: "Ferplast", image: "🐦", imageUrl: null, description: "Просторная клетка для попугаев.", isPopular: false, isActive: true, createdAt: "2024-01-01" },
    { id: 9, name: "Фильтр для аквариума", price: 1250, oldPrice: 1500, stock: 7, petType: "fish", brand: "Aquael", image: "🐟", imageUrl: null, description: "Внутренний фильтр 300л/ч.", isPopular: false, isActive: true, createdAt: "2024-01-01" },
    { id: 10, name: "Сухой корм Hill's для кошек", price: 2890, oldPrice: null, stock: 10, petType: "cat", brand: "Hill's", image: "🐱", imageUrl: null, description: "Для стерилизованных кошек.", isPopular: true, isActive: true, createdAt: "2024-01-01" }
];

if (!localStorage.getItem('products')) {
    localStorage.setItem('products', JSON.stringify(DEFAULT_PRODUCTS));
}

function getProducts() {
    const products = localStorage.getItem('products');
    return products ? JSON.parse(products) : [...DEFAULT_PRODUCTS];
}

function saveProducts(products) {
    localStorage.setItem('products', JSON.stringify(products));
}