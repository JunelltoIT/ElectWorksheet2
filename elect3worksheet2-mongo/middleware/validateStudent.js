const Joi = require('joi');

const studentSchema = Joi.object({
    studentId: Joi.string().trim().pattern(/^\d{4}-\d{5}$/).required()
        .messages({ 'string.pattern.base': '"studentId" must use the format YYYY-NNNNN' }),
    name: Joi.string().trim().required(),
    email: Joi.string().trim().lowercase().email().required(),
    course: Joi.string().trim().required(),
    section: Joi.string().trim().required(),
    contactNumber: Joi.string().trim().pattern(/^09\d{9}$/).required()
        .messages({ 'string.pattern.base': '"contactNumber" must be 11 digits starting with 09' }),
    year: Joi.number().integer().min(1).max(5).required()
});

const validateStudent = (req, res, next) => {
    const { error, value } = studentSchema.validate(req.body || {}, {
        abortEarly: false,
        allowUnknown: false
    });

    if (error) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: error.details.map(detail => detail.message)
        });
    }

    req.body = value;
    next();
};

module.exports = validateStudent;
