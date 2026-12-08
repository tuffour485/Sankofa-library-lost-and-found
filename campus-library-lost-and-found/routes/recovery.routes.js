const { readDb, writeDb, nextId } = require('../database/db');
const { requireAuth } = require('../middleware/auth');
const { sendJson, readJsonBody } = require('./helpers');

async function handleRecoveryRoutes(req, res, pathname) {
  if (req.method === 'POST' && pathname === '/api/recovery') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const found_item_id = Number(body.found_item_id);
    const lost_item_id = body.lost_item_id ? Number(body.lost_item_id) : null;
    const proof_description = (body.proof_description || '').trim();
    const contact_info = (body.contact_info || user.phone || '').trim();

    if (!found_item_id || !proof_description || !contact_info) {
      return sendJson(res, 400, { error: 'Found item ID, ownership proof description, and contact info are required.' });
    }

    const db = readDb();
    const foundItem = db.Found_Items.find((i) => i.id === found_item_id);
    if (!foundItem || foundItem.status !== 'Approved') {
      return sendJson(res, 404, { error: 'Approved found item not found for recovery request.' });
    }

    const duplicate = db.Recovery_Requests.find(
      (r) => r.found_item_id === found_item_id && r.user_id === user.id && r.status === 'Pending'
    );
    if (duplicate) {
      return sendJson(res, 409, { error: 'You already have a pending recovery request for this item.' });
    }

    const now = new Date().toISOString();
    const request = {
      id: nextId(db, 'Recovery_Requests'),
      found_item_id,
      lost_item_id,
      user_id: user.id,
      proof_description,
      contact_info,
      status: 'Pending',
      admin_comment: '',
      verified_by: null,
      created_at: now,
      updated_at: now
    };

    db.Recovery_Requests.push(request);
    writeDb(db);
    return sendJson(res, 201, {
      message: 'Recovery request submitted. Library Staff will verify ownership.',
      recovery_request: request
    });
  }

  if (req.method === 'GET' && pathname === '/api/recovery/my') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const db = readDb();
    const requests = db.Recovery_Requests
      .filter((r) => r.user_id === user.id)
      .map((r) => {
        const found = db.Found_Items.find((f) => f.id === r.found_item_id);
        return {
          ...r,
          found_item_name: found ? found.item_name : 'Unknown Item',
          found_item_location: found ? found.location_found : '',
          found_item_category: found ? found.category : ''
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return sendJson(res, 200, { requests });
  }

  return false;
}

module.exports = { handleRecoveryRoutes };
