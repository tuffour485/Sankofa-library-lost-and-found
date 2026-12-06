const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const { readDb } = require('./database/db');
const { handleAuthRoutes } = require('./routes/auth.routes');
const { handleLostRoutes } = require('./routes/lost.routes');
const { handleFoundRoutes } = require('./routes/found.routes');
const { handleRecoveryRoutes } = require('./routes/recovery.routes');
const { handleAdminRoutes } = require('./routes/admin.routes');
const { sendJson } = require('./routes/helpers');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return false;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function createAppServer() {
  // Ensure database file exists on startup
  readDb();

  return http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(parsedUrl.pathname);

      // API Routes
      if (pathname.startsWith('/api/')) {
        if (await handleAuthRoutes(req, res, pathname)) return;
        if (await handleLostRoutes(req, res, pathname)) return;
        if (await handleFoundRoutes(req, res, pathname, parsedUrl.searchParams)) return;
        if (await handleRecoveryRoutes(req, res, pathname)) return;
        if (await handleAdminRoutes(req, res, pathname)) return;
        return sendJson(res, 404, { error: 'API endpoint not found.' });
      }

      // Uploaded Images
      if (pathname.startsWith('/uploads/')) {
        const safeName = path.basename(pathname);
        const uploadPath = path.join(UPLOADS_DIR, safeName);
        if (serveStaticFile(res, uploadPath)) return;
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Image not found');
        return;
      }

      // Static HTML / CSS / JS Pages (11 pages in public/)
      const cleanPath = pathname === '/' ? '/index.html' : pathname;
      const resolvedPath = path.normalize(path.join(PUBLIC_DIR, cleanPath));
      if (!resolvedPath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      if (serveStaticFile(res, resolvedPath)) return;

      // Support extensionless page URLs like /found-items -> /found-items.html
      if (!path.extname(resolvedPath) && serveStaticFile(res, `${resolvedPath}.html`)) {
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>404 - Page Not Found</h1><p><a href="/index.html">Return to Library Home</a></p>');
    } catch (err) {
      console.error('Server error:', err);
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  });
}

if (require.main === module) {
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`Campus Library Lost & Found System running at http://localhost:${PORT}`);
  });
}

module.exports = { createAppServer };
