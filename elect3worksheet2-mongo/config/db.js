const mongoose = require('mongoose');

const connectDB = async () => {
    const mongoUri = process.env.MONGO_URI;
    let parsedUri;

    try {
        parsedUri = new URL(mongoUri);
    } catch {
        throw new Error('MONGO_URI is missing or is not a valid MongoDB connection string. Check .env.');
    }

    const validScheme = parsedUri.protocol === 'mongodb:' || parsedUri.protocol === 'mongodb+srv:';
    const hasCredentials = Boolean(parsedUri.username && parsedUri.password);
    const hasDatabase = parsedUri.pathname.length > 1;
    const hasTemplateValues = /<|>|YOUR_ATLAS|replace_with|your_mongodb/i.test(mongoUri);
    const hasMalformedEncoding = /%(?![0-9a-f]{2})/i.test(mongoUri);

    if (hasMalformedEncoding) {
        throw new Error('MONGO_URI contains invalid percent-encoding. URL-encode special characters in the database username or password.');
    }

    const hasSampleCredentials = /^DB_USER$/i.test(decodeURIComponent(parsedUri.username)) ||
        /^DB_PASSWORD$/i.test(decodeURIComponent(parsedUri.password));

    if (hasSampleCredentials) {
        throw new Error('Replace the sample DB_USER and DB_PASSWORD in MONGO_URI with your MongoDB Atlas Database Access credentials.');
    }

    if (!validScheme || !parsedUri.hostname || !hasCredentials || !hasDatabase ||
        hasTemplateValues || hasMalformedEncoding) {
        throw new Error('MONGO_URI must contain a valid MongoDB URI, hostname, database, and encoded credentials. Check .env without sharing it.');
    }

    try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    } catch (error) {
        if (/tls|ssl/i.test(error.message)) {
            throw new Error('MongoDB TLS connection failed. Check the Atlas cluster, exact hostname, IP access list, and local network.');
        }
        if (error.code === 18 || /authentication failed/i.test(error.message)) {
            throw new Error('MongoDB authentication failed. Check the database username and password, and URL-encode password special characters.');
        }
        throw error;
    }

    console.log('MongoDB Atlas connected successfully!');
    console.log('Database:', mongoose.connection.name);
};

module.exports = connectDB;