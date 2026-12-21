require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const app = express();
const logRequests = require('./middleware/logger');
const authenticateUser = require('./middleware/auth');
const checkRole = require('./middleware/role');
const errorHandler = require('./middleware/errorHandler');
const connectDB = require('./config/db');
const Student = require('./models/Student');
const Book = require('./models/Book');
const studentRoutes = require('./routes/studentRoutes');
const bookRoutes = require('./routes/bookRoutes');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const authMiddleware = require('./middleware/authMiddleware');
const authRoutes = require('./routes/authRoutes');
const compression = require('compression');
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests. Please try again later.' }
});
const starterBooks = [
    {
        id: 4,
        title: 'Advanced Node.js Development',
        author: 'Litodane Lonez',
        category: 'Technology',
        publicationYear: 2026,
        available: true
    },
    {
        id: 5,
        title: 'Learning HTTP Methods',
        author: 'Litodane Lonez',
        category: 'Coding',
        publicationYear: 2026,
        available: true
    },
    {
        id: 6,
        title: 'Complete Library Guide',
        author: 'Wilmar flores',
        category: 'Reference',
        publicationYear: 2026,
        available: false
    }
];
const authors = [
    {
        id: 1,
        name: 'Elect3Worksheet2',
        nationality: 'Filipino',
        genre: 'Technology',
        email: 'elect3worksheet2@example.com'
    },
    {
        id: 2,
        name: 'Litodane Lonez',
        nationality: 'Filipino',
        genre: 'Coding',
        email: 'litodane.lonez@example.com'
    },
    {
        id: 3,
        name: 'Wilmar flores',
        nationality: 'Filipino',
        genre: 'Reference',
        email: 'wilmar.flores@example.com'
    }
];

app.use(helmet());
app.use(compression());
app.use(express.json());

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(logRequests);

const port = Number(process.env.PORT) || 3443;

app.get('/test-error', (req, res, next) => {
    next(new Error('Test Error'));
});

app.get('/', async (req, res, next) => {
    try {
        const books = await Book.find().sort({ id: 1 }).lean();
        res.render('layout', {
            title: 'Library Dashboard',
            contentTemplate: 'index',
            contentData: { books, authors }
        });
    } catch (error) {
        next(error);
    }
});

app.get('/dashboard', async (req, res, next) => {
    try {
        const books = await Book.find().sort({ id: 1 }).lean();
        res.render('layout', {
            title: 'Library Dashboard',
            contentTemplate: 'dashboard',
            contentData: { books, authors }
        });
    } catch (error) {
        next(error);
    }
});

app.get('/about', (req, res) => {
    res.send('About Elect3Worksheet2 Library');
});

app.get('/authors', authenticateUser, checkRole, (req, res) => {
    res.json(authors);
});

app.get('/authors/:id', authenticateUser, checkRole, (req, res) => {
    const authorId = parseInt(req.params.id);
    const author = authors.find(author => author.id === authorId);

    if (author) {
        res.json(author);
    } else {
        res.status(404).json({ message: 'Author not found' });
    }
});

app.get('/contact', (req, res) => {
    res.send('elect3worksheet2@example.com');
});

app.get('/test-db', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
        database: mongoose.connection.name || null, connected
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Student Management API is running.' });
});

// /students/view MUST be above the /students router mount
app.get('/students/view', async (req, res, next) => {
    // Student records are only shown on a local computer, not on the deployed site
    if (process.env.NODE_ENV === 'production') {
        return res.status(404).json({ message: 'Not found' });
    }
    try {
        const students = await Student.find().lean();
        res.render('layout', {
            title: 'Students',
            contentTemplate: 'student',
            contentData: { students }
        });
    } catch (error) {
        next(error);
    }
});

app.use('/auth', authRoutes);
app.use('/books', apiLimiter, bookRoutes);
app.use('/students', apiLimiter, authMiddleware, studentRoutes);

app.use((req, res) => {
    res.status(404).json({ message: 'Not found' });
});

app.use(errorHandler);

const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is missing. Set it in .env.');
        }
        await connectDB();
        await Student.init(); // wait for the unique indexes
        await Book.init();
        if (await Book.countDocuments() === 0) {
            await Book.insertMany(starterBooks);
        }
        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    } catch (error) {
        console.error('Startup failed:', error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };