// js/data.js - для совместимости со старым кодом
function getProducts() { return window.getProducts ? window.getProducts() : []; }
function saveProducts(products) { if (window.saveProducts) window.saveProducts(products); }
function getUsers() { return JSON.parse(localStorage.getItem('petshop_users') || '[]'); }
function saveUsers(users) { localStorage.setItem('petshop_users', JSON.stringify(users)); }
function addReview(review) { if (window.addReview) return window.addReview(review); }
function getProductReviews(productId) { return window.getReviews ? window.getReviews(productId) : []; }
function deleteReview(reviewId) { if (window.deleteReview) window.deleteReview(reviewId); }