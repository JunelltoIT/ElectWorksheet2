const express = require('express');
const router = express.Router();
const {
    createStudent, getStudents, getStudentById,
    updateStudent, deleteStudent,
    getStudentsByCourse, getStudentsByYear
} = require('../controllers/studentController');
const validateStudent = require('../middleware/validateStudent');
const adminMiddleware = require('../middleware/adminMiddleware');
const { cacheStudents, clearStudentCache } = require('../middleware/studentCache');

router.param('id', (req, res, next, id) => {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
        return res.status(400).json({ message: 'Invalid student ID' });
    }
    next();
});

router.param('year', (req, res, next, year) => {
    if (!/^[1-5]$/.test(year)) {
        return res.status(400).json({ message: 'Year must be a whole number from 1 to 5' });
    }
    next();
});

router.get('/', cacheStudents, getStudents);
router.post('/', validateStudent, clearStudentCache, createStudent);

// Fixed routes (bonus) must come BEFORE /:id
router.get('/course/:course', getStudentsByCourse);
router.get('/year/:year', getStudentsByYear);

router.get('/:id', getStudentById);
router.put('/:id', validateStudent, clearStudentCache, updateStudent);
router.delete('/:id', adminMiddleware, clearStudentCache, deleteStudent);

module.exports = router;