// Challenge activity: role-based authorization.
// Must run AFTER authMiddleware so that req.user exists.
const adminMiddleware = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            message: 'Forbidden. Administrator access only.'
        });
    }
    next();
};

module.exports = adminMiddleware;