const Book = require('../models/Book');

const handleError = (res, error) => {
    if (error.code === 11000) {
        return res.status(409).json({ message: 'A book with this id already exists.' });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: error.message });
    }
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
};

const getBooks = async (req, res) => {
    try {
        const books = await Book.find().sort({ id: 1 }).lean();
        return res.status(200).json(books);
    } catch (error) {
        return handleError(res, error);
    }
};

const createBook = async (req, res) => {
    try {
        const book = await Book.create(req.body);
        return res.status(201).json(book);
    } catch (error) {
        return handleError(res, error);
    }
};

const getBookById = async (req, res) => {
    try {
        const book = await Book.findOne({ id: req.params.id }).lean();
        if (!book) {
            return res.status(404).json({ message: 'Book not found' });
        }
        return res.status(200).json(book);
    } catch (error) {
        return handleError(res, error);
    }
};

const updateBook = async (req, res) => {
    try {
        const book = await Book.findOneAndUpdate(
            { id: req.params.id },
            { $set: req.body },
            { new: true, runValidators: true }
        ).lean();
        if (!book) {
            return res.status(404).json({ message: 'Book not found' });
        }
        return res.status(200).json(book);
    } catch (error) {
        return handleError(res, error);
    }
};

const updateBookByBodyId = async (req, res) => {
    const { id, ...updates } = req.body;
    req.params.id = id;
    req.body = updates;
    return updateBook(req, res);
};

const deleteBook = async (req, res) => {
    try {
        const book = await Book.findOneAndDelete({ id: req.params.id });
        if (!book) {
            return res.status(404).json({ message: 'Book not found' });
        }
        return res.status(200).json({ message: 'Book deleted successfully' });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    getBooks, createBook, getBookById, updateBook,
    updateBookByBodyId, deleteBook
};
