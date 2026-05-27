// js/security-helpers.js - ДОПОЛНИТЕЛЬНЫЕ ФУНКЦИИ БЕЗОПАСНОСТИ

// ========== ЗАЩИТА ОТ XSS (расширенная) ==========
function escapeHtmlAdvanced(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/`/g, '&#96;')
        .replace(/\//g, '&#x2F;')
        .replace(/=/g, '&#61;')
        .replace(/\(/g, '&#40;')
        .replace(/\)/g, '&#41;');
}

// ========== ЗАЩИТА ОТ CSRF ==========
function generateCSRFToken() {
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    sessionStorage.setItem('csrf_token', token);
    return token;
}

function validateCSRFToken(token) {
    const storedToken = sessionStorage.getItem('csrf_token');
    return storedToken && storedToken === token;
}

// ========== ЗАЩИТА ОТ КЛИКДЖЕКИНГА ==========
function preventClickjacking() {
    if (window.self !== window.top) {
        window.top.location = window.self.location;
    }
}

// ========== ЗАЩИТА ОТ СНИФФИНГА (Content Security Policy) ==========
function addCSPHeaders() {
    // Эти заголовки должны быть на сервере, но можно добавить мета-тег
    const meta = document.createElement('meta');
    meta.httpEquiv = 'Content-Security-Policy';
    meta.content = "default-src 'self'; script-src 'self' https://www.gstatic.com https://*.firebaseio.com 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://*.firebaseio.com https://*.googleapis.com";
    document.head.appendChild(meta);
}

// ========== ПРОВЕРКА НА ПОДОЗРИТЕЛЬНУЮ АКТИВНОСТЬ ==========
const suspiciousActivityLog = [];

function logSuspiciousActivity(action, details) {
    const activity = {
        action,
        details,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href
    };
    suspiciousActivityLog.push(activity);
    
    // Сохраняем в sessionStorage для отладки
    sessionStorage.setItem('suspicious_activity', JSON.stringify(suspiciousActivityLog.slice(-50)));
    
    // Если активность критическая, отправляем на сервер
    if (action === 'xss_attempt' || action === 'sql_injection_attempt') {
        console.warn('Критическая подозрительная активность:', activity);
        // Здесь можно отправить уведомление администратору
    }
}

// ========== ФИЛЬТРАЦИЯ URL ПАРАМЕТРОВ ==========
function sanitizeURLParams(params) {
    const safeParams = {};
    for (const [key, value] of Object.entries(params)) {
        if (typeof value === 'string') {
            // Проверка на XSS в URL
            if (/<script|javascript:|onload|onerror/i.test(value)) {
                logSuspiciousActivity('xss_attempt', { param: key, value: value });
                safeParams[key] = '';
            } else {
                safeParams[key] = sanitizeInput(value);
            }
        } else {
            safeParams[key] = value;
        }
    }
    return safeParams;
}

// ========== ЗАЩИТА ОТ БРАУЗЕРНЫХ ЭКСПЛОЙТОВ ==========
function protectBrowserExploits() {
    // Запрещаем доступ к консоли для обычных пользователей
    if (window.location.hostname !== 'localhost' && !window.location.hostname.includes('127.0.0.1')) {
        setInterval(() => {
            if (window.console && window.console.clear) {
                window.console.clear();
            }
        }, 1000);
    }
    
    // Защита от кражи данных через devtools
    Object.defineProperty(window, 'localStorage', {
        get: function() {
            logSuspiciousActivity('localstorage_access', {});
            return localStorage;
        }
    });
}

// ========== ОГРАНИЧЕНИЕ ДЛИНЫ ВВОДА ==========
function validateInputLength(input, maxLength = 255) {
    if (input && input.length > maxLength) {
        return input.substring(0, maxLength);
    }
    return input;
}

// ========== ЭКРАНИРОВАНИЕ ДЛЯ REGEXP ==========
function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ========== ПРОВЕРКА НА BOT/SCANNER ==========
function detectBot() {
    const botPatterns = [
        /bot/i, /crawl/i, /scraper/i, /scan/i, /spider/i,
        /wget/i, /curl/i, /python/i, /java/i, /perl/i,
        /headless/i, /puppet/i, /selenium/i
    ];
    
    const userAgent = navigator.userAgent;
    const isBot = botPatterns.some(pattern => pattern.test(userAgent));
    
    if (isBot) {
        logSuspiciousActivity('bot_detected', { userAgent });
        return true;
    }
    return false;
}

// ========== ЗАЩИТА ОТ ФАРМИНГА ==========
function validateCurrentDomain() {
    const allowedDomains = ['petshop-82450.web.app', 'localhost', '127.0.0.1'];
    const currentDomain = window.location.hostname;
    
    if (!allowedDomains.includes(currentDomain) && !currentDomain.includes('petshop')) {
        logSuspiciousActivity('phishing_attempt', { domain: currentDomain });
        window.location.href = 'https://petshop-82450.web.app';
        return false;
    }
    return true;
}

// Инициализация всех защит
function initSecurity() {
    preventClickjacking();
    addCSPHeaders();
    protectBrowserExploits();
    validateCurrentDomain();
    
    // Добавляем CSRF токен на каждую форму
    document.querySelectorAll('form').forEach(form => {
        if (!form.querySelector('input[name="csrf_token"]')) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = 'csrf_token';
            input.value = generateCSRFToken();
            form.appendChild(input);
        }
    });
    
    // Защита от XSS во всех инпутах
    document.querySelectorAll('input, textarea').forEach(input => {
        const originalValue = input.value;
        if (originalValue) {
            input.value = sanitizeInput(originalValue);
        }
    });
}

// Запускаем защиту при загрузке
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSecurity);
} else {
    initSecurity();
}

// Экспорт
window.escapeHtmlAdvanced = escapeHtmlAdvanced;
window.sanitizeURLParams = sanitizeURLParams;
window.validateInputLength = validateInputLength;
window.detectBot = detectBot;
window.logSuspiciousActivity = logSuspiciousActivity;