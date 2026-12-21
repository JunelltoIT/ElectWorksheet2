const assert = require('node:assert/strict');
const test = require('node:test');
const { once } = require('node:events');
const Book = require('../models/Book');
const { app } = require('../app');
const {
    validateCreateBook, validateUpdateBook, validateUpdateBookByBody
} = require('../middleware/validateBook');

const validBook = {
    id: 101,
    title: '  Learning REST APIs  ',
    author: 'Elect3Worksheet2',
    category: 'Technology',
    publicationYear: 2026,
    available: true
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

test('book create validation normalizes input and rejects invalid fields', () => {
    const req = { body: validBook };
    const res = response();
    let continued = false;

    validateCreateBook(req, res, () => {
        continued = true;
    });

    assert.equal(continued, true);
    assert.equal(req.body.title, 'Learning REST APIs');

    const invalidResponse = response();
    validateCreateBook(
        { body: { ...validBook, title: '', publicationYear: 0 } },
        invalidResponse,
        () => assert.fail('Unexpected validation success')
    );
    assert.equal(invalidResponse.statusCode, 400);
});

test('book updates accept partial fields and reject empty or unknown fields', () => {
    const req = { body: { available: false } };
    let continued = false;

    validateUpdateBook(req, response(), () => {
        continued = true;
    });
    assert.equal(continued, true);

    const emptyResponse = response();
    validateUpdateBook({ body: {} }, emptyResponse, () => {
        assert.fail('Unexpected validation success');
    });
    assert.equal(emptyResponse.statusCode, 400);

    const unknownResponse = response();
    validateUpdateBook({ body: { unknown: true } }, unknownResponse, () => {
        assert.fail('Unexpected validation success');
    });
    assert.equal(unknownResponse.statusCode, 400);
});

test('legacy body-ID update requires an ID', () => {
    const res = response();
    validateUpdateBookByBody({ body: { title: 'Renamed' } }, res, () => {
        assert.fail('Unexpected validation success');
    });
    assert.equal(res.statusCode, 400);
});

test('book model validates positive whole-number IDs and defaults availability', async () => {
    const book = new Book({ ...validBook, available: undefined });
    await book.validate();
    assert.equal(book.title, 'Learning REST APIs');
    assert.equal(book.available, true);

    await assert.rejects(
        new Book({ ...validBook, id: -1 }).validate(),
        (error) => error.name === 'ValidationError'
    );
    await assert.rejects(
        new Book({ ...validBook, publicationYear: 2026.5 }).validate(),
        (error) => error.name === 'ValidationError'
    );
});

test('books API rejects invalid request data and IDs before database access', async () => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
        const address = server.address();
        const invalidBook = await fetch(`http://127.0.0.1:${address.port}/books`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...validBook, title: '' })
        });
        const invalidBookBody = await invalidBook.json();

        assert.equal(invalidBook.status, 400);
        assert.equal(invalidBookBody.message, 'Validation failed');

        const invalidId = await fetch(`http://127.0.0.1:${address.port}/books/101xyz`);
        assert.equal(invalidId.status, 400);
    } finally {
        const closed = once(server, 'close');
        server.close();
        await closed;
    }
});
