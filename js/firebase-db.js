// js/firebase-db.js - ПОЛНАЯ ВЕРСИЯ С АРТИКУЛАМИ (SKU)

// ========== КЭШИРОВАНИЕ ==========
let cachedProducts = null;
let cacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 минут

// ========== ГЕНЕРАЦИЯ АРТИКУЛОВ ==========
// Формат: PET-XXXXXX (например, PET-000001, PET-000002)

function generateArticleNumber(id) {
    const paddedId = String(id).padStart(6, '0');
    return `PET-${paddedId}`;
}

function parseArticleNumber(article) {
    if (!article || !article.startsWith('PET-')) return null;
    const numPart = article.substring(4);
    const num = parseInt(numPart, 10);
    return isNaN(num) ? null : num;
}

// Счётчик для генерации артикулов
let articleCounter = null;

async function initArticleCounter() {
    try {
        const counterDoc = await db.collection('counters').doc('articles').get();
        
        if (!counterDoc.exists) {
            const products = await getProducts();
            let maxArticleNum = 0;
            
            for (const product of products) {
                if (product.article) {
                    const num = parseArticleNumber(product.article);
                    if (num && num > maxArticleNum) {
                        maxArticleNum = num;
                    }
                }
            }
            
            const startValue = maxArticleNum + 1;
            await db.collection('counters').doc('articles').set({
                currentValue: startValue,
                updatedAt: new Date().toISOString()
            });
            articleCounter = startValue;
            console.log(`✅ Счётчик артикулов инициализирован значением: ${startValue}`);
        } else {
            articleCounter = counterDoc.data().currentValue;
            console.log(`✅ Текущий счётчик артикулов: ${articleCounter}`);
        }
        
        return articleCounter;
    } catch (error) {
        console.error('Ошибка инициализации счётчика артикулов:', error);
        await db.collection('counters').doc('articles').set({
            currentValue: 1,
            updatedAt: new Date().toISOString()
        });
        articleCounter = 1;
        return 1;
    }
}

async function getNextArticleNumber() {
    if (articleCounter === null) {
        await initArticleCounter();
    }
    
    try {
        const counterRef = db.collection('counters').doc('articles');
        
        const result = await db.runTransaction(async (transaction) => {
            const counterDoc = await transaction.get(counterRef);
            
            let currentValue = 1;
            if (counterDoc.exists) {
                currentValue = counterDoc.data().currentValue;
            }
            
            const newValue = currentValue + 1;
            transaction.update(counterRef, {
                currentValue: newValue,
                updatedAt: new Date().toISOString()
            });
            
            return currentValue;
        });
        
        articleCounter = result + 1;
        return generateArticleNumber(result);
    } catch (error) {
        console.error('Ошибка получения следующего артикула:', error);
        const products = await getProducts();
        let maxNum = 0;
        for (const product of products) {
            if (product.article) {
                const num = parseArticleNumber(product.article);
                if (num && num > maxNum) maxNum = num;
            }
        }
        return generateArticleNumber(maxNum + 1);
    }
}

async function syncArticleCounter() {
    try {
        const products = await getProducts();
        let maxNum = 0;
        for (const product of products) {
            if (product.article) {
                const num = parseArticleNumber(product.article);
                if (num && num > maxNum) maxNum = num;
            }
        }
        
        const newCounterValue = maxNum + 1;
        await db.collection('counters').doc('articles').set({
            currentValue: newCounterValue,
            updatedAt: new Date().toISOString(),
            synced: true
        });
        
        articleCounter = newCounterValue;
        console.log(`✅ Счётчик артикулов синхронизирован: ${newCounterValue}`);
        return { success: true, counter: newCounterValue };
    } catch (error) {
        console.error('Ошибка синхронизации счётчика:', error);
        return { success: false, error: error.message };
    }
}

// ========== ПРОДУКТЫ ==========
async function getProducts(forceRefresh = false) {
    if (!forceRefresh && cachedProducts && cacheTimestamp && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
        console.log('📦 Из кэша:', cachedProducts.length, 'товаров');
        return cachedProducts;
    }
    
    try {
        console.log('🔄 Загрузка из Firestore...');
        const snapshot = await db.collection('products').get();
        const products = [];
        
        snapshot.forEach(doc => {
            const data = doc.data();
            products.push({
                id: doc.id,
                article: data.article || null,
                subcategory: data.subcategory || 'other',
                ...data
            });
        });
        
        // Сортируем по артикулу
        products.sort((a, b) => {
            if (!a.article) return 1;
            if (!b.article) return -1;
            const numA = parseArticleNumber(a.article) || 0;
            const numB = parseArticleNumber(b.article) || 0;
            return numA - numB;
        });
        
        cachedProducts = products;
        cacheTimestamp = Date.now();
        
        console.log('✅ Загружено:', products.length, 'товаров');
        return products;
    } catch (error) {
        console.error('❌ Ошибка getProducts:', error);
        if (cachedProducts) return cachedProducts;
        return [];
    }
}

async function refreshProductsCache() {
    cachedProducts = null;
    cacheTimestamp = null;
    return await getProducts(true);
}

async function getProductByArticle(article) {
    try {
        const snapshot = await db.collection('products').where('article', '==', article).get();
        if (!snapshot.empty) {
            const doc = snapshot.docs[0];
            return { id: doc.id, ...doc.data() };
        }
        return null;
    } catch (error) {
        console.error('❌ Ошибка getProductByArticle:', error);
        return null;
    }
}

async function addProductToDB(product) {
    try {
        const docRef = await db.collection('products').add(product);
        cachedProducts = null;
        console.log('✅ Товар добавлен, ID документа:', docRef.id, 'Артикул:', product.article);
        return { id: docRef.id, ...product };
    } catch (error) {
        console.error('❌ Ошибка addProductToDB:', error);
        throw error;
    }
}

async function updateProduct(productId, data) {
    try {
        await db.collection('products').doc(productId).update(data);
        cachedProducts = null;
        console.log('✅ Товар обновлён:', productId);
    } catch (error) {
        console.error('❌ Ошибка updateProduct:', error);
        throw error;
    }
}

async function deleteProductFromDB(productId) {
    try {
        await db.collection('products').doc(productId).delete();
        cachedProducts = null;
        console.log('✅ Товар удалён из БД:', productId);
    } catch (error) {
        console.error('❌ Ошибка deleteProductFromDB:', error);
        throw error;
    }
}

// ========== ОТЗЫВЫ ==========
async function getReviews(productId) {
    try {
        const snapshot = await db.collection('reviews').where('productId', '==', productId).orderBy('createdAt', 'desc').get();
        const reviews = [];
        snapshot.forEach(doc => reviews.push({ id: doc.id, ...doc.data() }));
        return reviews;
    } catch (error) {
        console.error('❌ Ошибка getReviews:', error);
        return [];
    }
}

async function addReviewToDB(review) {
    try {
        if (!review.userId) {
            throw new Error('Только авторизованные пользователи могут оставлять отзывы');
        }
        const docRef = await db.collection('reviews').add({ ...review, createdAt: new Date().toISOString() });
        console.log('✅ Отзыв добавлен');
        return { id: docRef.id, ...review };
    } catch (error) {
        console.error('❌ Ошибка addReviewToDB:', error);
        throw error;
    }
}

async function deleteReviewFromDB(reviewId) {
    try {
        await db.collection('reviews').doc(reviewId).delete();
        console.log('✅ Отзыв удалён');
    } catch (error) {
        console.error('❌ Ошибка deleteReviewFromDB:', error);
        throw error;
    }
}

// ========== КОРЗИНА ==========
async function getCart(userId) {
    try {
        const doc = await db.collection('carts').doc(String(userId)).get();
        return doc.exists ? doc.data().items || [] : [];
    } catch (error) {
        console.error('❌ Ошибка getCart:', error);
        return [];
    }
}

async function saveCartToDB(userId, items) {
    try {
        await db.collection('carts').doc(String(userId)).set({ userId: String(userId), items, updatedAt: new Date().toISOString() });
        console.log('✅ Корзина сохранена');
    } catch (error) {
        console.error('❌ Ошибка saveCartToDB:', error);
        throw error;
    }
}

// ========== ЗАКАЗЫ ==========
async function getOrders(userId) {
    try {
        const snapshot = await db.collection('orders').where('userId', '==', String(userId)).orderBy('createdAt', 'desc').get();
        const orders = [];
        snapshot.forEach(doc => orders.push({ id: doc.id, ...doc.data() }));
        return orders;
    } catch (error) {
        console.error('❌ Ошибка getOrders:', error);
        return [];
    }
}

async function getAllOrdersFromDB() {
    try {
        const snapshot = await db.collection('orders').orderBy('createdAt', 'desc').get();
        const orders = [];
        snapshot.forEach(doc => orders.push({ id: doc.id, ...doc.data() }));
        return orders;
    } catch (error) {
        console.error('❌ Ошибка getAllOrdersFromDB:', error);
        return [];
    }
}

async function createOrderInDB(orderData) {
    try {
        const docRef = await db.collection('orders').add({ ...orderData, createdAt: new Date().toISOString(), status: 'new' });
        console.log('✅ Заказ создан');
        return { id: docRef.id, ...orderData };
    } catch (error) {
        console.error('❌ Ошибка createOrderInDB:', error);
        throw error;
    }
}

async function updateOrderStatusInDB(orderId, status) {
    try {
        await db.collection('orders').doc(orderId).update({ status });
        console.log('✅ Статус заказа обновлён');
    } catch (error) {
        console.error('❌ Ошибка updateOrderStatusInDB:', error);
        throw error;
    }
}

async function deleteOrderFromDB(orderId) {
    try {
        await db.collection('orders').doc(orderId).delete();
        console.log('✅ Заказ удалён');
    } catch (error) {
        console.error('❌ Ошибка deleteOrderFromDB:', error);
        throw error;
    }
}

// ========== ПОЛЬЗОВАТЕЛИ ==========
async function getUsersFromDB() {
    try {
        const snapshot = await db.collection('users').get();
        const users = [];
        snapshot.forEach(doc => users.push({ id: doc.id, ...doc.data() }));
        return users;
    } catch (error) {
        console.error('❌ Ошибка getUsersFromDB:', error);
        return [];
    }
}

async function getUserByIdFromDB(userId) {
    try {
        const doc = await db.collection('users').doc(userId).get();
        return doc.exists ? { id: doc.id, ...doc.data() } : null;
    } catch (error) {
        console.error('❌ Ошибка getUserByIdFromDB:', error);
        return null;
    }
}

async function updateUserInDB(userId, data) {
    try {
        await db.collection('users').doc(userId).update(data);
        console.log('✅ Пользователь обновлён');
    } catch (error) {
        console.error('❌ Ошибка updateUserInDB:', error);
        throw error;
    }
}

async function deleteUserFromDB(userId) {
    try {
        await db.collection('users').doc(userId).delete();
        console.log('✅ Пользователь удалён');
    } catch (error) {
        console.error('❌ Ошибка deleteUserFromDB:', error);
        throw error;
    }
}

// ========== ПРОМОКОДЫ ==========
async function getAllPromoCodes() {
    try {
        const snapshot = await db.collection('promocodes').get();
        const promocodes = [];
        snapshot.forEach(doc => promocodes.push({ id: doc.id, ...doc.data() }));
        return promocodes;
    } catch (error) {
        console.error('❌ Ошибка getAllPromoCodes:', error);
        return [];
    }
}

async function getPromoCodeByCode(code) {
    try {
        const snapshot = await db.collection('promocodes').where('code', '==', code.toUpperCase()).get();
        if (!snapshot.empty) {
            const doc = snapshot.docs[0];
            const data = doc.data();
            const now = new Date();
            const expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
            
            if (expiresAt && expiresAt < now) {
                return { valid: false, message: 'Срок действия промокода истёк', promo: null };
            }
            if (data.maxUses && data.usedCount >= data.maxUses) {
                return { valid: false, message: 'Лимит использований исчерпан', promo: null };
            }
            if (!data.isActive) {
                return { valid: false, message: 'Промокод неактивен', promo: null };
            }
            
            return { valid: true, message: 'Промокод действителен', promo: data };
        }
        return { valid: false, message: 'Промокод не найден', promo: null };
    } catch (error) {
        console.error('❌ Ошибка getPromoCodeByCode:', error);
        return { valid: false, message: 'Ошибка проверки промокода', promo: null };
    }
}

async function usePromoCode(code, userId) {
    try {
        const snapshot = await db.collection('promocodes').where('code', '==', code.toUpperCase()).get();
        if (snapshot.empty) return false;
        
        const doc = snapshot.docs[0];
        const data = doc.data();
        
        const now = new Date();
        const expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
        if (expiresAt && expiresAt < now) return false;
        if (data.maxUses && data.usedCount >= data.maxUses) return false;
        
        if (data.perUserLimit && data.usedBy && data.usedBy[userId] >= data.perUserLimit) {
            return false;
        }
        
        const updateData = { usedCount: (data.usedCount || 0) + 1 };
        if (data.perUserLimit) {
            updateData[`usedBy.${userId}`] = (data.usedBy?.[userId] || 0) + 1;
        }
        
        await db.collection('promocodes').doc(doc.id).update(updateData);
        return true;
    } catch (error) {
        console.error('❌ Ошибка usePromoCode:', error);
        return false;
    }
}

async function addPromoCode(promoData) {
    try {
        const existing = await db.collection('promocodes').where('code', '==', promoData.code.toUpperCase()).get();
        if (!existing.empty) {
            throw new Error('Промокод с таким названием уже существует');
        }
        
        const newPromo = {
            code: promoData.code.toUpperCase(),
            discountType: promoData.discountType,
            discountValue: promoData.discountValue,
            minOrderAmount: promoData.minOrderAmount || 0,
            maxDiscount: promoData.maxDiscount || null,
            expiresAt: promoData.expiresAt || null,
            maxUses: promoData.maxUses || null,
            perUserLimit: promoData.perUserLimit || 1,
            usedCount: 0,
            usedBy: {},
            isActive: true,
            createdAt: new Date().toISOString(),
            description: promoData.description || ''
        };
        
        const docRef = await db.collection('promocodes').add(newPromo);
        return { id: docRef.id, ...newPromo };
    } catch (error) {
        console.error('❌ Ошибка addPromoCode:', error);
        throw error;
    }
}

async function updatePromoCode(promoId, updateData) {
    try {
        await db.collection('promocodes').doc(promoId).update(updateData);
        return true;
    } catch (error) {
        console.error('❌ Ошибка updatePromoCode:', error);
        throw error;
    }
}

async function deletePromoCode(promoId) {
    try {
        await db.collection('promocodes').doc(promoId).delete();
        return true;
    } catch (error) {
        console.error('❌ Ошибка deletePromoCode:', error);
        throw error;
    }
}

// ========== СТАТИСТИКА ==========
async function getStatsFromDB() {
    try {
        const products = await getProducts();
        const orders = await getAllOrdersFromDB();
        const users = await getUsersFromDB();
        const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
        return {
            productsCount: products.length,
            ordersCount: orders.length,
            usersCount: users.length,
            totalRevenue: totalRevenue
        };
    } catch (error) {
        console.error('❌ Ошибка getStatsFromDB:', error);
        return { productsCount: 0, ordersCount: 0, usersCount: 0, totalRevenue: 0 };
    }
}

// ========== ЭКСПОРТ ==========
window.getProducts = getProducts;
window.refreshProductsCache = refreshProductsCache;
window.generateArticleNumber = generateArticleNumber;
window.parseArticleNumber = parseArticleNumber;
window.initArticleCounter = initArticleCounter;
window.getNextArticleNumber = getNextArticleNumber;
window.syncArticleCounter = syncArticleCounter;
window.getProductByArticle = getProductByArticle;
window.addProductToDB = addProductToDB;
window.updateProduct = updateProduct;
window.deleteProductFromDB = deleteProductFromDB;
window.getReviews = getReviews;
window.addReviewToDB = addReviewToDB;
window.deleteReviewFromDB = deleteReviewFromDB;
window.getCart = getCart;
window.saveCartToDB = saveCartToDB;
window.getOrders = getOrders;
window.getAllOrdersFromDB = getAllOrdersFromDB;
window.createOrderInDB = createOrderInDB;
window.updateOrderStatusInDB = updateOrderStatusInDB;
window.deleteOrderFromDB = deleteOrderFromDB;
window.getUsersFromDB = getUsersFromDB;
window.getUserByIdFromDB = getUserByIdFromDB;
window.updateUserInDB = updateUserInDB;
window.deleteUserFromDB = deleteUserFromDB;
window.getStatsFromDB = getStatsFromDB;
window.getAllPromoCodes = getAllPromoCodes;
window.getPromoCodeByCode = getPromoCodeByCode;
window.usePromoCode = usePromoCode;
window.addPromoCode = addPromoCode;
window.updatePromoCode = updatePromoCode;
window.deletePromoCode = deletePromoCode;

console.log('✅ firebase-db.js загружен (версия с артикулами)');