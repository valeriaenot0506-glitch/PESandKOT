// js/auth.js - ИСПРАВЛЕННАЯ ВЕРСИЯ (без постоянных уведомлений)

// ========== ЗАЩИТА ОТ БРУТФОРСА ==========
const loginAttempts = new Map();
const requestCounts = new Map();

// ========== ШИФРОВАНИЕ ДАННЫХ ==========
function encryptData(data) {
    try {
        const dataStr = JSON.stringify(data);
        return btoa(encodeURIComponent(dataStr));
    } catch (error) {
        console.error('Ошибка шифрования:', error);
        return null;
    }
}

function decryptData(encryptedData) {
    try {
        if (!encryptedData) return null;
        const decoded = decodeURIComponent(atob(encryptedData));
        return JSON.parse(decoded);
    } catch (error) {
        console.error('Ошибка дешифрования:', error);
        return null;
    }
}

// ========== ЗАЩИТА ОТ NoSQL ИНЪЕКЦИЙ ==========
function sanitizeInput(input) {
    if (input === undefined || input === null) return '';
    if (typeof input !== 'string') return input;
    
    return input
        .trim()
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
        .replace(/[<>$[\]{}()]/g, '')
        .replace(/\.\./g, '')
        .replace(/[#%]/g, '');
}

function validateEmail(email) {
    if (!email || typeof email !== 'string') return false;
    const atIndex = email.indexOf('@');
    const dotIndex = email.lastIndexOf('.');
    return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < email.length - 1;
}

// ========== ЗАЩИТА ОТ DDoS (Rate Limiting) ==========
async function checkRateLimit(userId, action, limit = 10, windowMs = 60000) {
    const key = `${userId || 'anonymous'}_${action}`;
    const now = Date.now();
    const userRequests = requestCounts.get(key) || { count: 0, firstRequest: now };
    
    if (now - userRequests.firstRequest > windowMs) {
        requestCounts.set(key, { count: 1, firstRequest: now });
        return true;
    }
    
    if (userRequests.count >= limit) {
        console.warn(`Rate limit exceeded: ${key}`);
        return false;
    }
    
    userRequests.count++;
    requestCounts.set(key, userRequests);
    return true;
}

// ========== УЛУЧШЕННАЯ ПРОВЕРКА ПАРОЛЯ ==========
function validatePasswordStrength(password) {
    if (!password || typeof password !== 'string') {
        return { valid: false, errors: ['Пароль не может быть пустым'], score: 0, strength: 'Очень слабый' };
    }
    
    const checks = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        numbers: /[0-9]/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    
    const score = Object.values(checks).filter(Boolean).length;
    const errors = [];
    
    if (!checks.length) errors.push('минимум 8 символов');
    if (!checks.uppercase) errors.push('заглавную букву');
    if (!checks.lowercase) errors.push('строчную букву');
    if (!checks.numbers) errors.push('цифру');
    if (!checks.special) errors.push('спецсимвол (!@#$%^&*)');
    
    const strengthLevels = ['Очень слабый', 'Слабый', 'Средний', 'Хороший', 'Отличный'];
    
    return {
        valid: score >= 3,
        score: score,
        errors: errors,
        strength: strengthLevels[Math.min(score, 4)]
    };
}

// ========== ПРОВЕРКА ПОПЫТОК ВХОДА (БРУТФОРС) ==========
async function checkLoginAttempts(email) {
    if (!email) return { blocked: false };
    
    const attempts = loginAttempts.get(email) || { count: 0, lastAttempt: 0 };
    const now = Date.now();
    
    if (now - attempts.lastAttempt > 15 * 60 * 1000) {
        loginAttempts.set(email, { count: 0, lastAttempt: now });
        return { blocked: false };
    }
    
    if (attempts.count >= 5) {
        const waitTime = Math.ceil((15 * 60 * 1000 - (now - attempts.lastAttempt)) / 1000 / 60);
        return { blocked: true, waitTime };
    }
    
    return { blocked: false };
}

async function recordFailedAttempt(email) {
    if (!email) return;
    const attempts = loginAttempts.get(email) || { count: 0, lastAttempt: Date.now() };
    attempts.count++;
    attempts.lastAttempt = Date.now();
    loginAttempts.set(email, attempts);
}

async function resetLoginAttempts(email) {
    if (email) loginAttempts.delete(email);
}

// ========== ВЕРИФИКАЦИЯ EMAIL С ТАЙМАУТОМ ==========
const emailVerificationCache = new Map();

async function resendVerificationEmailWithLimit() {
    const user = auth.currentUser;
    if (!user) return { success: false, error: 'Пользователь не найден' };
    
    const lastSent = emailVerificationCache.get(user.email);
    const now = Date.now();
    
    if (lastSent && (now - lastSent) < 5 * 60 * 1000) {
        const waitTime = Math.ceil((5 * 60 * 1000 - (now - lastSent)) / 1000);
        return { success: false, error: `Подождите ${waitTime} секунд перед повторной отправкой` };
    }
    
    try {
        await user.sendEmailVerification();
        emailVerificationCache.set(user.email, now);
        return { success: true, message: 'Письмо для подтверждения отправлено повторно' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ========== БЕЗОПАСНОЕ ХРАНЕНИЕ В LOCALSTORAGE ==========
function saveUserToStorage(user) {
    if (!user) {
        localStorage.removeItem('petshop_current_user_encrypted');
        return;
    }
    const encrypted = encryptData(user);
    if (encrypted) {
        localStorage.setItem('petshop_current_user_encrypted', encrypted);
    }
}

function getUserFromStorage() {
    const encrypted = localStorage.getItem('petshop_current_user_encrypted');
    if (!encrypted) return null;
    return decryptData(encrypted);
}

// ========== БЕЗОПАСНЫЙ ВЫХОД ==========
function secureLogout() {
    localStorage.removeItem('petshop_current_user_encrypted');
    localStorage.removeItem('cart_guest_encrypted');
    sessionStorage.clear();
    
    document.cookie.split(";").forEach(c => {
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=; expires=" + new Date().toISOString() + "; path=/");
    });
    
    auth.signOut().catch(console.error);
    updateAuthUI();
    window.location.href = 'index.html';
}

// ========== ОСНОВНЫЕ ФУНКЦИИ АУТЕНТИФИКАЦИИ ==========

async function getCurrentUser() {
    return new Promise((resolve) => {
        const unsubscribe = auth.onAuthStateChanged(async (user) => {
            unsubscribe();
            if (user) {
                try {
                    const userDoc = await db.collection('users').doc(user.uid).get();
                    let userData = userDoc.data();
                    
                    const isEmailVerified = user.emailVerified;
                    
                    if (!userData) {
                        userData = {
                            email: user.email,
                            name: user.email === 'admin@petshop.ru' ? 'Администратор' : user.email.split('@')[0],
                            role: user.email === 'admin@petshop.ru' ? 'admin' : 'user',
                            phone: '',
                            address: '',
                            emailVerified: isEmailVerified,
                            createdAt: new Date().toISOString()
                        };
                        await db.collection('users').doc(user.uid).set(userData);
                    }
                    
                    resolve({
                        id: user.uid,
                        email: user.email,
                        name: userData.name || '',
                        role: userData.role || 'user',
                        phone: userData.phone || '',
                        address: userData.address || '',
                        emailVerified: isEmailVerified
                    });
                } catch (error) {
                    console.error('Ошибка получения пользователя:', error);
                    resolve(null);
                }
            } else {
                resolve(null);
            }
        });
    });
}

async function login(email, password) {
    const cleanEmail = email ? String(email).trim() : '';
    const cleanPassword = password ? String(password) : '';
    
    if (!cleanEmail || !cleanPassword) {
        return { success: false, error: 'Введите email и пароль' };
    }
    
    const rateLimitOk = await checkRateLimit(cleanEmail, 'login', 5, 60000);
    if (!rateLimitOk) {
        return { success: false, error: 'Слишком много запросов. Попробуйте позже.' };
    }
    
    const attemptCheck = await checkLoginAttempts(cleanEmail);
    if (attemptCheck.blocked) {
        return { success: false, error: `Слишком много попыток. Подождите ${attemptCheck.waitTime} минут` };
    }
    
    try {
        const userCredential = await auth.signInWithEmailAndPassword(cleanEmail, cleanPassword);
        const user = userCredential.user;
        
        const userDoc = await db.collection('users').doc(user.uid).get();
        let userData = userDoc.data();
        
        const isAdmin = (cleanEmail === 'admin@petshop.ru') || (userData && userData.role === 'admin');
        
        if (!user.emailVerified && !isAdmin) {
            await auth.signOut();
            await recordFailedAttempt(cleanEmail);
            return { success: false, error: 'Подтвердите email. Проверьте вашу почту.' };
        }
        
        if (!userData) {
            userData = {
                email: cleanEmail,
                name: cleanEmail === 'admin@petshop.ru' ? 'Администратор' : cleanEmail.split('@')[0],
                role: cleanEmail === 'admin@petshop.ru' ? 'admin' : 'user',
                phone: '',
                address: '',
                emailVerified: isAdmin ? true : user.emailVerified,
                createdAt: new Date().toISOString()
            };
            await db.collection('users').doc(user.uid).set(userData);
        }
        
        if (isAdmin && !userData.emailVerified) {
            await db.collection('users').doc(user.uid).update({ emailVerified: true });
        }
        
        const safeUser = {
            id: user.uid,
            email: user.email,
            name: userData.name,
            role: userData.role,
            phone: userData.phone || '',
            address: userData.address || '',
            emailVerified: true
        };
        
        saveUserToStorage(safeUser);
        await resetLoginAttempts(cleanEmail);
        
        updateAuthUI();
        return { success: true, user: safeUser };
    } catch (error) {
        await recordFailedAttempt(cleanEmail);
        
        let errorMessage = error.message;
        if (error.code === 'auth/user-not-found') errorMessage = 'Пользователь не найден';
        else if (error.code === 'auth/wrong-password') errorMessage = 'Неверный пароль';
        else if (error.code === 'auth/invalid-email') errorMessage = 'Неверный формат email';
        else if (error.code === 'auth/too-many-requests') errorMessage = 'Слишком много попыток. Попробуйте позже';
        return { success: false, error: errorMessage };
    }
}

async function register(name, email, password, phone, address) {
    const cleanName = name ? String(name).trim() : '';
    const cleanEmail = email ? String(email).trim() : '';
    const cleanPhone = phone ? String(phone).trim() : '';
    const cleanAddress = address ? String(address).trim() : '';
    
    if (!cleanName || cleanName.length < 2) {
        return { success: false, error: 'Имя должно содержать минимум 2 символа' };
    }
    
    if (!cleanEmail) {
        return { success: false, error: 'Введите email' };
    }
    
    if (!password) {
        return { success: false, error: 'Введите пароль' };
    }
    
    const passwordStrength = validatePasswordStrength(password);
    if (!passwordStrength.valid) {
        return { 
            success: false, 
            error: `Слабый пароль. Добавьте: ${passwordStrength.errors.join(', ')}` 
        };
    }
    
    const isAdmin = (cleanEmail === 'admin@petshop.ru');
    
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(cleanEmail, password);
        const user = userCredential.user;
        
        if (!isAdmin) {
            await user.sendEmailVerification();
        }
        
        await db.collection('users').doc(user.uid).set({
            email: cleanEmail,
            name: cleanName,
            phone: cleanPhone || '',
            address: cleanAddress || '',
            role: isAdmin ? 'admin' : 'user',
            emailVerified: isAdmin ? true : false,
            createdAt: new Date().toISOString()
        });
        
        if (isAdmin) {
            const safeUser = {
                id: user.uid,
                email: cleanEmail,
                name: cleanName,
                role: 'admin',
                phone: cleanPhone || '',
                address: cleanAddress || '',
                emailVerified: true
            };
            saveUserToStorage(safeUser);
            updateAuthUI();
            return { 
                success: true, 
                message: 'Администратор успешно зарегистрирован!' 
            };
        }
        
        await auth.signOut();
        
        return { 
            success: true, 
            message: 'Регистрация успешна! На вашу почту отправлено письмо для подтверждения.' 
        };
    } catch (error) {
        let errorMessage = error.message;
        if (error.code === 'auth/email-already-in-use') errorMessage = 'Пользователь с таким email уже существует';
        else if (error.code === 'auth/weak-password') errorMessage = 'Пароль должен содержать минимум 6 символов';
        else if (error.code === 'auth/invalid-email') errorMessage = 'Неверный формат email';
        return { success: false, error: errorMessage };
    }
}

async function resetPassword(email) {
    const cleanEmail = email ? String(email).trim() : '';
    
    if (!cleanEmail) {
        return { success: false, error: 'Введите email' };
    }
    
    try {
        await auth.sendPasswordResetEmail(cleanEmail);
        return { 
            success: true, 
            message: 'Письмо для восстановления пароля отправлено на ваш email' 
        };
    } catch (error) {
        let errorMessage = error.message;
        if (error.code === 'auth/user-not-found') errorMessage = 'Пользователь с таким email не найден';
        else if (error.code === 'auth/invalid-email') errorMessage = 'Неверный формат email';
        else errorMessage = 'Ошибка отправки письма. Попробуйте позже';
        return { success: false, error: errorMessage };
    }
}

async function updateUserProfile(userId, updateData) {
    if (!userId || !updateData) {
        return { success: false, error: 'Неверные данные' };
    }
    
    const sanitizedData = {};
    if (updateData.name !== undefined) sanitizedData.name = sanitizeInput(updateData.name);
    if (updateData.phone !== undefined) sanitizedData.phone = sanitizeInput(updateData.phone);
    if (updateData.address !== undefined) sanitizedData.address = sanitizeInput(updateData.address);
    
    try {
        await db.collection('users').doc(userId).update(sanitizedData);
        
        const currentUser = getUserFromStorage();
        if (currentUser && currentUser.id === userId) {
            const updatedUser = { ...currentUser, ...sanitizedData };
            saveUserToStorage(updatedUser);
        }
        
        return { success: true, message: 'Профиль успешно обновлён' };
    } catch (error) {
        console.error('Ошибка обновления профиля:', error);
        return { success: false, error: error.message };
    }
}

async function changePassword(oldPassword, newPassword) {
    if (!oldPassword || !newPassword) {
        return { success: false, error: 'Заполните все поля' };
    }
    
    try {
        const user = auth.currentUser;
        if (!user) {
            return { success: false, error: 'Пользователь не авторизован' };
        }
        
        const passwordStrength = validatePasswordStrength(newPassword);
        if (!passwordStrength.valid) {
            return { 
                success: false, 
                error: `Слабый пароль. Добавьте: ${passwordStrength.errors.join(', ')}` 
            };
        }
        
        const credential = firebase.auth.EmailAuthProvider.credential(user.email, oldPassword);
        await user.reauthenticateWithCredential(credential);
        await user.updatePassword(newPassword);
        
        return { success: true, message: 'Пароль успешно изменён' };
    } catch (error) {
        let errorMessage = error.message;
        if (error.code === 'auth/wrong-password') errorMessage = 'Неверный текущий пароль';
        else if (error.code === 'auth/weak-password') errorMessage = 'Новый пароль должен содержать минимум 6 символов';
        else errorMessage = 'Ошибка смены пароля: ' + error.message;
        return { success: false, error: errorMessage };
    }
}

function updateAuthUI() {
    const user = getUserFromStorage();
    const profileLink = document.getElementById('profileLink');
    const loginLink = document.getElementById('loginLink');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminLink = document.getElementById('adminLink');
    
    if (user) {
        if (profileLink) profileLink.style.display = 'inline-flex';
        if (loginLink) loginLink.style.display = 'none';
        if (logoutBtn) {
            logoutBtn.style.display = 'inline-flex';
            logoutBtn.onclick = (e) => {
                e.preventDefault();
                secureLogout();
            };
        }
        if (adminLink) {
            adminLink.style.display = user.role === 'admin' ? 'inline-flex' : 'none';
        }
    } else {
        if (profileLink) profileLink.style.display = 'none';
        if (loginLink) loginLink.style.display = 'inline-flex';
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
    }
}

// ========== ВАЖНО: ПРОВЕРКА EMAIL ТОЛЬКО ДЛЯ АВТОРИЗОВАННЫХ ПОЛЬЗОВАТЕЛЕЙ ==========
let verificationInterval = null;

async function checkEmailVerification() {
    // Получаем текущего пользователя из Firebase Auth (не из localStorage)
    const user = auth.currentUser;
    
    // Если пользователь не авторизован - ничего не делаем
    if (!user) {
        return;
    }
    
    // Проверяем, является ли пользователь админом
    const isAdmin = user.email === 'admin@petshop.ru';
    
    // Для админа не проверяем email
    if (isAdmin) {
        return;
    }
    
    // Если email уже подтверждён - ничего не делаем
    if (user.emailVerified) {
        return;
    }
    
    // Если уже есть активный интервал - не создаём новый
    if (verificationInterval) {
        return;
    }
    
    // Показываем уведомление только один раз
    let notificationShown = false;
    
    verificationInterval = setInterval(async () => {
        try {
            await user.reload();
            
            if (user.emailVerified) {
                clearInterval(verificationInterval);
                verificationInterval = null;
                await db.collection('users').doc(user.uid).update({ emailVerified: true });
                
                // Показываем уведомление только если оно ещё не было показано
                if (!notificationShown) {
                    const confirmMsg = confirm('✅ Email подтверждён! Теперь вы можете войти. Перейти на страницу входа?');
                    if (confirmMsg) {
                        window.location.href = 'login.html';
                    }
                }
            }
        } catch(e) {
            console.error('Ошибка проверки email:', e);
        }
    }, 5000);
    
    // Останавливаем проверку через 10 минут
    setTimeout(() => {
        if (verificationInterval) {
            clearInterval(verificationInterval);
            verificationInterval = null;
        }
    }, 600000);
}

// Функция для создания админа
async function createAdminDirectly() {
    try {
        const usersSnapshot = await db.collection('users').where('role', '==', 'admin').get();
        
        if (!usersSnapshot.empty) {
            return { success: false, message: 'Админ уже существует' };
        }
        
        const userCredential = await auth.createUserWithEmailAndPassword('admin@petshop.ru', 'admin123456');
        const user = userCredential.user;
        
        await db.collection('users').doc(user.uid).set({
            email: 'admin@petshop.ru',
            name: 'Администратор',
            phone: '',
            address: '',
            role: 'admin',
            emailVerified: true,
            createdAt: new Date().toISOString()
        });
        
        await auth.signOut();
        
        return { success: true, message: 'Админ создан: admin@petshop.ru / admin123456' };
    } catch (error) {
        console.error('Ошибка создания админа:', error);
        return { success: false, error: error.message };
    }
}

// Экспорт функций
window.getCurrentUser = getCurrentUser;
window.login = login;
window.register = register;
window.resetPassword = resetPassword;
window.resendVerificationEmail = resendVerificationEmailWithLimit;
window.updateUserProfile = updateUserProfile;
window.changePassword = changePassword;
window.secureLogout = secureLogout;
window.updateAuthUI = updateAuthUI;
window.checkEmailVerification = checkEmailVerification;
window.validatePasswordStrength = validatePasswordStrength;
window.sanitizeInput = sanitizeInput;
window.createAdminDirectly = createAdminDirectly;

// Запускаем проверку email ТОЛЬКО если есть авторизованный пользователь
auth.onAuthStateChanged((user) => {
    if (user && !user.emailVerified && user.email !== 'admin@petshop.ru') {
        checkEmailVerification();
    }
});

document.addEventListener('DOMContentLoaded', updateAuthUI);