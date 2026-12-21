const Student = require('../models/Student');

const handleError = (res, error) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: 'A unique field value already exists.'
        });
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
};

const createStudent = async (req, res) => {
    try {
        const student = await Student.create(req.body);
        return res.status(201).json({
            message: 'Student created successfully', student
        });
    } catch (error) {
        return handleError(res, error);
    }
};

const getStudents = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
        const skip = (page - 1) * limit;
        const [students, totalRecords] = await Promise.all([
            Student.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
            Student.countDocuments()
        ]);

        return res.status(200).json({
            page,
            limit,
            totalRecords,
            count: students.length,
            students
        });
    } catch (error) {
        return handleError(res, error);
    }
};

const getStudentById = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        return res.status(200).json(student);
    } catch (error) {
        return handleError(res, error);
    }
};

const updateStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        return res.status(200).json({
            message: 'Student updated successfully', student
        });
    } catch (error) {
        return handleError(res, error);
    }
};

const deleteStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        return res.status(200).json({
            message: 'Student deleted successfully'
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Bonus A
const getStudentsByCourse = async (req, res) => {
    try {
        const students = await Student.find({ course: req.params.course });
        return res.status(200).json({ count: students.length, students });
    } catch (error) {
        return handleError(res, error);
    }
};

// Bonus B
const getStudentsByYear = async (req, res) => {
    try {
        const students = await Student.find({ year: Number(req.params.year) });
        return res.status(200).json({ count: students.length, students });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createStudent, getStudents, getStudentById,
    updateStudent, deleteStudent,
    getStudentsByCourse, getStudentsByYear
};
