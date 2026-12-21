const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    studentId: {
        type: String, required: true, unique: true, trim: true,
        match: [/^\d{4}-\d{5}$/, 'studentId must use the format YYYY-NNNNN.']
    },
    name: {
        type: String, required: true, trim: true
    },
    email: {
        type: String, required: true, unique: true,
        lowercase: true, trim: true
    },
    course: {
        type: String, required: true, trim: true
    },
    section: {
        type: String, required: true, trim: true
    },
    contactNumber: {
        type: String, required: true, trim: true,
        match: [/^09\d{9}$/, 'contactNumber must be 11 digits starting with 09.']
    },
    year: {
        type: Number, required: true, min: 1, max: 5,
        validate: {
            validator: Number.isInteger,
            message: 'Year must be a whole number.'
        }
    }
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
