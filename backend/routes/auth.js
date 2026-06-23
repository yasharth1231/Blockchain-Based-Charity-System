import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from "../db.js";


const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, eth_address } = req.body;
    if (!name || !email || !password || !role || !eth_address) {
      return res.status(400).json({ error: 'Missing fields' });
    }
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (name, email, password_hash, role, eth_address) VALUES (?,?,?,?,?)',
      [name, email, hash, role, eth_address]
    );
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign(
      { id: user.id, role: user.role, eth_address: user.eth_address, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    return res.json({ token, role: user.role, name: user.name, eth_address: user.eth_address });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
