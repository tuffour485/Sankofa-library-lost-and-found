const { readDb, writeDb, assertValidStatus } = require('../database/db');
const { requireAdmin } = require('../middleware/auth');
const { sendJson, readJsonBody } = require('./helpers');

async function handleAdminRoutes(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/admin/stats') {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const db = readDb();
    const stats = {
      total_students: db.Users.filter((u) => u.role === 'STUDENT').length,
      total_lost_reports: db.Lost_Items.length,
      pending_lost_reports: db.Lost_Items.filter((i) => i.status === 'Pending').length,
      approved_lost_reports: db.Lost_Items.filter((i) => i.status === 'Approved').length,
      total_found_items: db.Found_Items.length,
      approved_found_items: db.Found_Items.filter((i) => i.status === 'Approved').length,
      pending_recovery_requests: db.Recovery_Requests.filter((r) => r.status === 'Pending').length,
      recovered_items:
        db.Found_Items.filter((i) => i.status === 'Recovered').length +
        db.Lost_Items.filter((i) => i.status === 'Recovered').length
    };
    return sendJson(res, 200, { stats });
  }

  if (req.method === 'GET' && pathname === '/api/admin/reports') {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const db = readDb();
    const lost_items = [...db.Lost_Items].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const found_items = [...db.Found_Items].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return sendJson(res, 200, { lost_items, found_items });
  }

  const lostMatch = pathname.match(/^\/api\/admin\/lost\/(\d+)\/status$/);
  if (req.method === 'PUT' && lostMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const id = Number(lostMatch[1]);
    const body = await readJsonBody(req);
    const status = (body.status || '').trim();
    const admin_comment = (body.admin_comment || '').trim();

    try {
      assertValidStatus(status);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    if (status === 'Rejected' && !admin_comment) {
      return sendJson(res, 400, { error: 'Please provide a comment explaining why the report is rejected.' });
    }

    const db = readDb();
    const item = db.Lost_Items.find((i) => i.id === id);
    if (!item) return sendJson(res, 404, { error: 'Lost-item report not found.' });

    item.status = status;
    item.admin_comment = admin_comment;
    item.reviewed_by = admin.id;
    item.updated_at = new Date().toISOString();
    writeDb(db);

    return sendJson(res, 200, { message: `Lost-item report updated to ${status}.`, item });
  }

  const foundMatch = pathname.match(/^\/api\/admin\/found\/(\d+)\/status$/);
  if (req.method === 'PUT' && foundMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const id = Number(foundMatch[1]);
    const body = await readJsonBody(req);
    const status = (body.status || '').trim();
    const admin_comment = (body.admin_comment || '').trim();

    try {
      assertValidStatus(status);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const db = readDb();
    const item = db.Found_Items.find((i) => i.id === id);
    if (!item) return sendJson(res, 404, { error: 'Found item not found.' });

    item.status = status;
    if (admin_comment) item.admin_comment = admin_comment;
    item.updated_at = new Date().toISOString();
    writeDb(db);

    return sendJson(res, 200, { message: `Found item updated to ${status}.`, item });
  }

  if (req.method === 'GET' && pathname === '/api/admin/recovery') {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const db = readDb();
    const requests = db.Recovery_Requests.map((r) => {
      const student = db.Users.find((u) => u.id === r.user_id);
      const found = db.Found_Items.find((f) => f.id === r.found_item_id);
      return {
        ...r,
        student_name: student ? student.full_name : 'Unknown Student',
        student_id: student ? student.student_id : '',
        student_email: student ? student.email : '',
        found_item_name: found ? found.item_name : 'Unknown Item',
        found_item_location: found ? found.location_found : '',
        found_item_status: found ? found.status : ''
      };
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return sendJson(res, 200, { requests });
  }

  const recMatch = pathname.match(/^\/api\/admin\/recovery\/(\d+)\/verify$/);
  if (req.method === 'PUT' && recMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const id = Number(recMatch[1]);
    const body = await readJsonBody(req);
    const status = (body.status || '').trim();
    const admin_comment = (body.admin_comment || '').trim();

    try {
      assertValidStatus(status);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    if (status === 'Rejected' && !admin_comment) {
      return sendJson(res, 400, { error: 'Please add a comment when rejecting a recovery request.' });
    }

    const db = readDb();
    const reqItem = db.Recovery_Requests.find((r) => r.id === id);
    if (!reqItem) return sendJson(res, 404, { error: 'Recovery request not found.' });

    const now = new Date().toISOString();
    reqItem.status = status;
    reqItem.admin_comment = admin_comment;
    reqItem.verified_by = admin.id;
    reqItem.updated_at = now;

    // Sync Found_Items and optional Lost_Items when Matched or Recovered
    if (status === 'Matched' || status === 'Recovered') {
      const found = db.Found_Items.find((f) => f.id === reqItem.found_item_id);
      if (found) {
        found.status = status;
        found.admin_comment = admin_comment || `Item marked ${status} after ownership verification.`;
        found.updated_at = now;
      }
      if (reqItem.lost_item_id) {
        const lost = db.Lost_Items.find((l) => l.id === reqItem.lost_item_id);
        if (lost) {
          lost.status = status;
          lost.admin_comment = admin_comment || `Linked to recovery request #${reqItem.id}.`;
          lost.updated_at = now;
        }
      }
    }

    writeDb(db);
    return sendJson(res, 200, { message: `Recovery request updated to ${status}.`, recovery_request: reqItem });
  }

  return false;
}

module.exports = { handleAdminRoutes };
