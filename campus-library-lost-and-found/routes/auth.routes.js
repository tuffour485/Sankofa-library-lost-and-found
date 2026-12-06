const { readDb, writeDb, nextId, hashPassword, verifyPassword } = require('../database/db');
const { getCurrentUser, setSessionCookie, clearSessionCookie } = require('../middleware/auth');
const { sendJson, readJsonBody } = require('./helpers');

async function handleAuthRoutes(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/auth/me') {
    const user = getCurrentUser(req);
    return sendJson(res, 200, { user: user || null });
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    clearSessionCookie(res);
    return sendJson(res, 200, { message: 'Logged out successfully' });
  }

  if (req.method === 'POST' && pathname === '/api/auth/register') {
    const body = await readJsonBody(req);
    const full_name = (body.full_name || '').trim();
    const student_id = (body.student_id || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const phone = (body.phone || '').trim();
    const password = body.password || '';

    if (!full_name || !student_id || !email || !phone || !password) {
      return sendJson(res, 400, { error: 'All registration fields are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid Gmail or email address.' });
    }
    if (password.length < 6) {
      return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
    }

    const db = readDb();
    const exists = db.Users.find(
      (u) => u.email.toLowerCase() === email || (u.student_id && u.student_id.toLowerCase() === student_id.toLowerCase())
    );
    if (exists) {
      return sendJson(res, 409, { error: 'A student with this Gmail/email or Student ID already exists.' });
    }

    const user = {
      id: nextId(db, 'Users'),
      full_name,
      student_id,
      email,
      phone,
      password_hash: hashPassword(password),
      role: 'STUDENT',
      created_at: new Date().toISOString()
    };
    db.Users.push(user);
    writeDb(db);
    setSessionCookie(res, user);

    return sendJson(res, 201, {
      message: 'Registration successful',
      user: {
        id: user.id,
        full_name: user.full_name,
        student_id: user.student_id,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const identifier = (body.identifier || body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!identifier || !password) {
      return sendJson(res, 400, { error: 'Gmail / email or Student ID and password are required.' });
    }

    const db = readDb();
    const user = db.Users.find(
      (u) =>
        u.role === 'STUDENT' &&
        (u.email.toLowerCase() === identifier || (u.student_id && u.student_id.toLowerCase() === identifier))
    );

    if (!user || !verifyPassword(password, user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid student credentials.' });
    }

    setSessionCookie(res, user);
    return sendJson(res, 200, {
      message: 'Login successful',
      user: {
        id: user.id,
        full_name: user.full_name,
        student_id: user.student_id,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/admin-login') {
    const body = await readJsonBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return sendJson(res, 400, { error: 'Administrator email and password are required.' });
    }

    const db = readDb();
    const admin = db.Users.find((u) => u.role === 'ADMINISTRATOR' && u.email.toLowerCase() === email);

    if (!admin || !verifyPassword(password, admin.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid administrator credentials.' });
    }

    setSessionCookie(res, admin);
    return sendJson(res, 200, {
      message: 'Administrator login successful',
      user: {
        id: admin.id,
        full_name: admin.full_name,
        student_id: admin.student_id,
        email: admin.email,
        phone: admin.phone,
        role: admin.role
      }
    });
  }

  return false;
}

module.exports = { handleAuthRoutes };
