const express = require('express');
const {
    getBooks, createBook, getBookById, updateBook,
    updateBookByBodyId, deleteBook
} = require('../controllers/bookController');
const {
    validateCreateBook, validateUpdateBook, validateUpdateBookByBody
} = require('../middleware/validateBook');

const router = express.Router();

router.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        return res.status(400).json({ message: 'Book id must be a positive whole number.' });
    }
    req.params.id = Number(id);
    next();
});

router.get('/', getBooks);
router.post('/', validateCreateBook, createBook);
router.put('/', validateUpdateBookByBody, updateBookByBodyId);
router.get('/:id', getBookById);
router.put('/:id', validateUpdateBook, updateBook);
router.delete('/:id', deleteBook);

module.exports = router;
