const express = require('express');
const mongoose = require('mongoose');
const Joi = require('joi');

const app = express();
app.use(express.json());

// --- 1. ПІДКЛЮЧЕННЯ ДО БД ---
mongoose.connect('mongodb+srv://testUser:testPass123@cluster0.mongodb.net/errorDemo')
    .then(() => console.log('✅ Connected to DB'))
    .catch(err => console.error('❌ DB Connection Error:', err));

// --- 2. МОДЕЛЬ ---
const Product = mongoose.model('Product', new mongoose.Schema({
    name: String,
    price: Number
}));

// --- 3. ASYNC WRAPPER (Щоб не писати try-catch всюди) ---
const catchAsync = (fn) => {
    return (req, res, next) => {
        fn(req, res, next).catch(next); // Всі помилки летять у Global Handler
    };
};

// --- 4. РОУТ З ВАЛІДАЦІЄЮ ТА ОБРОБКОЮ ПОМИЛОК ---
app.post('/api/products', catchAsync(async (req, res, next) => {
    // Валідація
    const schema = Joi.object({
        name: Joi.string().min(3).required(),
        price: Joi.number().positive().required()
    });

    const { error } = schema.validate(req.body);
    
    if (error) {
        // Створюємо власну помилку
        const err = new Error(error.details[0].message);
        err.statusCode = 400;
        return next(err); 
    }

    const product = new Product(req.body);
    await product.save();

    res.status(201).send(product);
}));

// --- 5. ОБРОБКА НЕСНУЮЧИХ РОУТІВ (404) ---
app.all('*', (req, res, next) => {
    const err = new Error(`Не вдалося знайти ${req.originalUrl} на цьому сервері!`);
    err.statusCode = 404;
    next(err);
});

// --- 6. GLOBAL ERROR HANDLING MIDDLEWARE ---
// Важливо: має бути 4 аргументи (err, req, res, next)
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';

    console.error('💥 Error Log:', err.message);

    res.status(statusCode).json({
        status: status,
        message: err.message,
        // stack: err.stack // Показувати тільки під час розробки
    });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));