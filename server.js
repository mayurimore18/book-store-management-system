/**
 * Express server: register, login, books list, place order.
 * Start with: npm install && npm start
 */
const path = require('path');
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow frontend (Live Server or file origin) to call the API
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

/**
 * POST /register
 * Body: { name, email, password }
 */
app.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), password]
    );
    res.status(201).json({
      message: 'Registration successful.',
      userId: result.insertId,
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already registered.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

/**
 * POST /login
 * Body: { email, password }
 */
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, password FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0 || rows[0].password !== password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = rows[0];
    res.json({
      message: 'Login successful.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

/**
 * GET /books
 * Returns all rows from books table as JSON
 */
app.get('/books', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, title, author, price FROM books ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch books.' });
  }
});

/**
 * POST /place-order
 * Body: { userId, items, totalPrice }
 * items: array of { id, title, author, price, quantity }
 */
app.post('/place-order', async (req, res) => {
  const { userId, items, totalPrice } = req.body;

  if (!userId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'userId and non-empty items are required.' });
  }

  const total = Number(totalPrice);
  if (Number.isNaN(total) || total < 0) {
    return res.status(400).json({ error: 'Invalid total price.' });
  }

  try {
    const bookDetails = JSON.stringify(items);
    const [result] = await pool.execute(
      'INSERT INTO orders (user_id, book_details, total_price) VALUES (?, ?, ?)',
      [userId, bookDetails, total]
    );

    res.status(201).json({
      message: 'Order placed successfully.',
      orderId: result.insertId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save order.' });
  }
});

// Serve frontend files (open http://localhost:3000 in the browser)
app.use(express.static(path.join(__dirname, '../frontend')));

app.listen(PORT, () => {
  console.log(`Book Store running at http://localhost:${PORT}`);
  console.log('Open that URL in your browser to use the app.');
});
