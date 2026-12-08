const { readDb, writeDb, nextId } = require('../database/db');
const { getCurrentUser, requireAdmin } = require('../middleware/auth');
const { sendJson, readJsonBody, saveBase64Image } = require('./helpers');

async function handleFoundRoutes(req, res, pathname, queryParams) {
  // Public / Student browsing: ONLY Approved found items are visible publicly
  if (req.method === 'GET' && pathname === '/api/found') {
    const db = readDb();
    const q = (queryParams.get('q') || '').trim().toLowerCase();
    const category = (queryParams.get('category') || '').trim().toLowerCase();
    const location = (queryParams.get('location') || '').trim().toLowerCase();

    let items = db.Found_Items.filter((item) => item.status === 'Approved');

    if (q) {
      items = items.filter(
        (i) =>
          i.item_name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.location_found.toLowerCase().includes(q)
      );
    }
    if (category && category !== 'all') {
      items = items.filter((i) => i.category.toLowerCase() === category);
    }
    if (location && location !== 'all') {
      items = items.filter((i) => i.location_found.toLowerCase() === location);
    }

    items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return sendJson(res, 200, { items });
  }

  const match = pathname.match(/^\/api\/found\/(\d+)$/);
  if (req.method === 'GET' && match) {
    const id = Number(match[1]);
    const db = readDb();
    const item = db.Found_Items.find((i) => i.id === id);
    if (!item) return sendJson(res, 404, { error: 'Found item not found.' });

    const user = getCurrentUser(req);
    const isAdmin = user && user.role === 'ADMINISTRATOR';
    if (!isAdmin && item.status !== 'Approved') {
      return sendJson(res, 403, { error: 'This found item is not publicly visible.' });
    }
    return sendJson(res, 200, { item });
  }

  // Library Administrator reports a found item inside the library
  if (req.method === 'POST' && pathname === '/api/found') {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const body = await readJsonBody(req);
    const item_name = (body.item_name || '').trim();
    const category = (body.category || '').trim();
    const description = (body.description || '').trim();
    const date_found = (body.date_found || '').trim();
    const location_found = (body.location_found || '').trim();
    const initialStatus = body.publish_immediately === false ? 'Pending' : 'Approved';

    if (!item_name || !category || !description || !date_found || !location_found) {
      return sendJson(res, 400, { error: 'Please complete all required found-item fields.' });
    }

    const image_path = body.image_data ? saveBase64Image(body.image_data) : '';
    const now = new Date().toISOString();
    const db = readDb();

    const item = {
      id: nextId(db, 'Found_Items'),
      reported_by: admin.id,
      item_name,
      category,
      description,
      date_found,
      location_found,
      image_path,
      status: initialStatus,
      admin_comment: initialStatus === 'Approved' ? 'Logged and approved by Library Staff.' : '',
      created_at: now,
      updated_at: now
    };

    db.Found_Items.push(item);
    writeDb(db);
    return sendJson(res, 201, { message: 'Found item recorded successfully.', item });
  }

  return false;
}

module.exports = { handleFoundRoutes };
