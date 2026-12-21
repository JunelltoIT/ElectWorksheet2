const NodeCache = require('node-cache');

const studentCache = new NodeCache({
    stdTTL: 60,
    checkperiod: 120
});

const getStudentCacheKey = (req) => {
    const page = req.query.page || '1';
    const limit = req.query.limit || '10';
    return `students:${page}:${limit}`;
};

const cacheStudents = (req, res, next) => {
    const cacheKey = getStudentCacheKey(req);
    const cachedData = studentCache.get(cacheKey);

    if (cachedData) {
        return res.status(200).json(cachedData);
    }

    const originalJson = res.json.bind(res);
    res.json = (data) => {
        if (res.statusCode === 200) {
            studentCache.set(cacheKey, data);
        }
        return originalJson(data);
    };

    next();
};

const clearStudentCache = (req, res, next) => {
    studentCache.keys().forEach((key) => {
        if (key.startsWith('students:')) {
            studentCache.del(key);
        }
    });
    next();
};

module.exports = {
    cacheStudents,
    clearStudentCache
};
