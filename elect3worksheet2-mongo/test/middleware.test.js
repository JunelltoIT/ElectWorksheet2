const assert = require('node:assert/strict');
const test = require('node:test');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const validateStudent = require('../middleware/validateStudent');
const { cacheStudents, clearStudentCache } = require('../middleware/studentCache');
const connectDB = require('../config/db');
const Student = require('../models/Student');
const authRoutes = require('../routes/authRoutes');
const { app } = require('../app');

const validStudent = {
    studentId: '2026-00001',
    name: '  Juan Dela Cruz  ',
    email: ' JUAN@example.com ',
    course: 'BSIT',
    section: 'BSIT-3A',
    contactNumber: '09123456789',
    year: 1
};

const response = () => ({
    statusCode: 200,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(data) {
        this.body = data;
        return this;
    }
});

test('Joi validation normalizes valid student data', () => {
    const req = { body: validStudent };
    const res = response();
    let continued = false;

    validateStudent(req, res, () => {
        continued = true;
    });

    assert.equal(continued, true);
    assert.equal(req.body.name, 'Juan Dela Cruz');
    assert.equal(req.body.email, 'juan@example.com');
});

test('Joi validation rejects invalid student data', () => {
    const req = { body: { ...validStudent, contactNumber: '123' } };
    const res = response();
    let continued = false;

    validateStudent(req, res, () => {
        continued = true;
    });

    assert.equal(continued, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Validation failed');
});

test('Mongoose accepts valid student fields and rejects invalid challenge formats', async () => {
    await new Student(validStudent).validate();

    await assert.rejects(
        new Student({ ...validStudent, studentId: 'invalid' }).validate(),
        (error) => error.name === 'ValidationError'
    );
    await assert.rejects(
        new Student({ ...validStudent, contactNumber: '12345' }).validate(),
        (error) => error.name === 'ValidationError'
    );
});

test('JWT middleware rejects missing and invalid tokens', () => {
    const missingResponse = response();
    authMiddleware({ headers: {} }, missingResponse, () => assert.fail('Unexpected authorization'));
    assert.equal(missingResponse.statusCode, 401);

    const invalidResponse = response();
    authMiddleware(
        { headers: { authorization: 'Bearer invalid-token' } },
        invalidResponse,
        () => assert.fail('Unexpected authorization')
    );
    assert.equal(invalidResponse.statusCode, 401);
});

test('JWT middleware accepts a correctly signed token', () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test-secret-for-middleware-checks';
    try {
        const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        let continued = false;

        authMiddleware(req, response(), () => {
            continued = true;
        });

        assert.equal(continued, true);
        assert.equal(req.user.role, 'admin');
    } finally {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousSecret;
        }
    }
});

test('admin middleware rejects non-admin roles', () => {
    const res = response();
    adminMiddleware({ user: { role: 'student' } }, res, () => assert.fail('Unexpected authorization'));
    assert.equal(res.statusCode, 403);
});

test('demo token route is disabled in production', () => {
    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
        const demoTokenRoute = authRoutes.stack.find(
            (layer) => layer.route && layer.route.path === '/demo-token'
        ).route.stack[0].handle;
        const res = response();

        demoTokenRoute({ body: {} }, res);

        assert.equal(res.statusCode, 404);
        assert.equal(res.body.message, 'Route not available.');
    } finally {
        if (previousEnvironment === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = previousEnvironment;
        }
    }
});

test('health endpoint responds with Helmet headers without a database connection', async () => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
        const address = server.address();
        const res = await fetch(`http://127.0.0.1:${address.port}/health`);
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.equal(body.status, 'OK');
        assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    } finally {
        const closed = once(server, 'close');
        server.close();
        await closed;
    }
});

test('database startup clearly rejects an empty or placeholder URI', async () => {
    const previousUri = process.env.MONGO_URI;
    process.env.MONGO_URI = 'mongodb+srv://DB_USER:DB_PASSWORD@cluster.example.mongodb.net/student_management';
    try {
        await assert.rejects(connectDB(), /Replace the sample DB_USER and DB_PASSWORD/);
    } finally {
        if (previousUri === undefined) {
            delete process.env.MONGO_URI;
        } else {
            process.env.MONGO_URI = previousUri;
        }
    }
});

test('student list cache serves repeat reads and clears after writes', () => {
    clearStudentCache({}, response(), () => {});

    const firstResponse = response();
    let firstRequestContinued = false;
    cacheStudents({ query: { page: '1', limit: '10' } }, firstResponse, () => {
        firstRequestContinued = true;
    });
    assert.equal(firstRequestContinued, true);
    firstResponse.json({ students: [{ studentId: '2026-00001' }] });

    const cachedResponse = response();
    let cachedRequestContinued = false;
    cacheStudents({ query: { page: '1', limit: '10' } }, cachedResponse, () => {
        cachedRequestContinued = true;
    });
    assert.equal(cachedRequestContinued, false);
    assert.deepEqual(cachedResponse.body, { students: [{ studentId: '2026-00001' }] });

    clearStudentCache({}, response(), () => {});
    let invalidatedRequestContinued = false;
    cacheStudents({ query: { page: '1', limit: '10' } }, response(), () => {
        invalidatedRequestContinued = true;
    });
    assert.equal(invalidatedRequestContinued, true);
});
