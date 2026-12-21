const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

// LABORATORY ONLY: no real login or password check.
router.post('/demo-token', (req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_TOKEN !== 'true') {
        return res.status(404).json({ message: 'Route not available.' });
    }
    // Optional body { "role": "student" } lets you test the challenge
    // activity with a non-admin token. Default role is admin.
    const requestedRole = req.body && req.body.role;
    const role = requestedRole === 'student' ? 'student' : 'admin';

    const demoUser = {
        id: 1,
        name: role === 'admin' ? 'Demo Student Administrator' : 'Demo Student',
        role
    };

    const token = jwt.sign(demoUser, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

    res.json({
        message: 'Demo token generated successfully.',
        token
    });
});

module.exports = router;