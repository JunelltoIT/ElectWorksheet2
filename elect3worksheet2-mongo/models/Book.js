const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
    id: {
        type: Number, required: true, unique: true, min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: 'Book id must be a positive whole number.'
        }
    },
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    publicationYear: {
        type: Number, required: true, min: 1000,
        validate: {
            validator: Number.isInteger,
            message: 'Publication year must be a whole number.'
        }
    },
    available: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Book', bookSchema);
