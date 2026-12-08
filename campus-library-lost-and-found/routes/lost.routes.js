const { readDb, writeDb, nextId } = require('../database/db');
const { requireAuth } = require('../middleware/auth');
const { sendJson, readJsonBody, saveBase64Image } = require('./helpers');

async function handleLostRoutes(req, res, pathname) {
  if (req.method === 'POST' && pathname === '/api/lost') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const student_name = (body.student_name || user.full_name || '').trim();
    const student_id = (body.student_id || user.student_id || '').trim();
    const item_name = (body.item_name || '').trim();
    const category = (body.category || '').trim();
    const description = (body.description || '').trim();
    const date_lost = (body.date_lost || '').trim();
    const library_location = (body.library_location || '').trim();
    const contact_info = (body.contact_info || user.phone || '').trim();

    if (!student_name || !student_id || !item_name || !category || !description || !date_lost || !library_location || !contact_info) {
      return sendJson(res, 400, { error: 'Please complete all required lost-item complaint fields.' });
    }

    const image_path = body.image_data ? saveBase64Image(body.image_data) : '';
    const now = new Date().toISOString();
    const db = readDb();

    // Always defaults to Pending; never auto-approved
    const report = {
      id: nextId(db, 'Lost_Items'),
      user_id: user.id,
      student_name,
      student_id,
      item_name,
      category,
      description,
      date_lost,
      library_location,
      contact_info,
      image_path,
      status: 'Pending',
      admin_comment: '',
      reviewed_by: null,
      created_at: now,
      updated_at: now
    };

    db.Lost_Items.push(report);
    writeDb(db);
    return sendJson(res, 201, { message: 'Lost-item complaint submitted with Pending status.', item: report });
  }

  if (req.method === 'GET' && pathname === '/api/lost/my') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const db = readDb();
    const items = db.Lost_Items.filter((item) => item.user_id === user.id).sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
    return sendJson(res, 200, { items });
  }

  const match = pathname.match(/^\/api\/lost\/(\d+)$/);
  if (req.method === 'GET' && match) {
    const user = requireAuth(req, res);
    if (!user) return true;
    const id = Number(match[1]);
    const db = readDb();
    const item = db.Lost_Items.find((i) => i.id === id);
    if (!item) return sendJson(res, 404, { error: 'Lost-item report not found.' });
    if (user.role !== 'ADMINISTRATOR' && item.user_id !== user.id) {
      return sendJson(res, 403, { error: 'You can only view your own lost-item reports.' });
    }
    return sendJson(res, 200, { item });
  }

  return false;
}

module.exports = { handleLostRoutes };
