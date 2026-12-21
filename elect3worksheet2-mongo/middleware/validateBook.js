const Joi = require('joi');

const bookFields = {
    title: Joi.string().trim().required(),
    author: Joi.string().trim().required(),
    category: Joi.string().trim().required(),
    publicationYear: Joi.number().integer().min(1000).required(),
    available: Joi.boolean()
};

const createSchema = Joi.object({
    id: Joi.number().integer().positive().required(),
    ...bookFields
});

const updateSchema = Joi.object({
    ...Object.fromEntries(
        Object.entries(bookFields).map(([field, schema]) => [field, schema.optional()])
    )
}).min(1);

const updateByBodySchema = updateSchema.keys({
    id: Joi.number().integer().positive().required()
});

const validateBook = (schema) => (req, res, next) => {
    const { error, value } = schema.validate(req.body || {}, {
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

module.exports = {
    validateCreateBook: validateBook(createSchema),
    validateUpdateBook: validateBook(updateSchema),
    validateUpdateBookByBody: validateBook(updateByBodySchema)
};
