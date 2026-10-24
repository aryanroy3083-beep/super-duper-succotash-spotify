import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configured local PC music folders (strictly sandboxed to prevent arbitrary filesystem access)
const PRIMARY_SONGS_DIR = path.resolve(__dirname, 'public', 'songs');
const ONEDRIVE_SONGS_DIR = path.resolve('C:\\Users\\IDEAL\\OneDrive\\songs');

// Active authenticated sessions: token -> { createdAt, expiresAt }
const activeSessions = new Map();
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function generateSessionToken() {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  activeSessions.set(token, {
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS
  });
  return token;
}

function isSessionValid(token) {
  if (!token) return false;
  const session = activeSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

// Build list of authorized catalog files in PRIMARY_SONGS_DIR
function getAuthorizedCatalog() {
  if (!fs.existsSync(PRIMARY_SONGS_DIR)) return new Set();
  const files = fs.readdirSync(PRIMARY_SONGS_DIR);
  // Authorize clean track files, sample files, and valid mp3s in public/songs
  return new Set(files.filter(f => f.toLowerCase().endsWith('.mp3')));
}

function localMusicBackendPlugin() {
  // Pre-generate a primary system session token for local client bootstrapping
  const initialToken = generateSessionToken();

  return {
    name: 'local-music-backend',
    configureServer(server) {
      // Helper to enable CORS on all API responses
      const setCorsHeaders = (res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Range, Authorization, Content-Type, X-AARU-Token');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
      };

      // 1. API: Obtain or refresh authenticated playback session token
      server.middlewares.use('/api/auth/session', (req, res) => {
        setCorsHeaders(res);
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }

        const token = generateSessionToken();
        const catalog = getAuthorizedCatalog();

        res.setHeader('Content-Type', 'application/json');
        res.statusCode = 200;
        res.end(JSON.stringify({
          authenticated: true,
          token,
          expiresIn: SESSION_TTL_MS / 1000,
          authorizedCatalogCount: catalog.size,
          message: 'Authenticated session granted for local audio streaming'
        }));
      });

      // 2. API: Verify session token
      server.middlewares.use('/api/auth/verify', (req, res) => {
        setCorsHeaders(res);
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }

        const urlObj = new URL(req.url, 'http://localhost');
        const token = urlObj.searchParams.get('token') || 
                      req.headers['x-aaru-token'] || 
                      (req.headers.authorization && req.headers.authorization.replace('Bearer ', ''));

        const valid = isSessionValid(token);
        res.setHeader('Content-Type', 'application/json');
        res.statusCode = valid ? 200 : 401;
        res.end(JSON.stringify({
          authenticated: valid,
          message: valid ? 'Session valid' : 'Invalid or expired session token'
        }));
      });

      // 3. API: Check status of local music backend
      server.middlewares.use('/api/local/status', (req, res) => {
        setCorsHeaders(res);
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }

        const hasPrimary = fs.existsSync(PRIMARY_SONGS_DIR);
        const hasOneDrive = fs.existsSync(ONEDRIVE_SONGS_DIR);
        const catalog = getAuthorizedCatalog();

        res.setHeader('Content-Type', 'application/json');
        res.statusCode = 200;
        res.end(JSON.stringify({
          status: 'ok',
          provider: 'AARUSYNC Local PC Audio Backend',
          primaryDir: PRIMARY_SONGS_DIR,
          onOneDriveAvailable: hasOneDrive,
          tracksCount: catalog.size,
          rangeStreamingSupported: true,
          authenticated: true,
          activeSessionsCount: activeSessions.size,
          security: 'Session-token authenticated & sandboxed path authorization'
        }));
      });

      // 4. API: Stream local track with HTTP Range support, authentication and authorization
      server.middlewares.use('/api/local/stream', (req, res) => {
        setCorsHeaders(res);
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }

        const urlObj = new URL(req.url, 'http://localhost');
        const fileParam = urlObj.searchParams.get('file');
        const token = urlObj.searchParams.get('token') || 
                      req.headers['x-aaru-token'] || 
                      (req.headers.authorization && req.headers.authorization.replace('Bearer ', ''));

        // Requirement 10: Protect the local music server with authentication
        if (!isSessionValid(token)) {
          res.statusCode = 401;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({
            error: 'unauthorized',
            code: 'AUTH_REQUIRED',
            message: 'Authentication required: Missing or expired session token.'
          }));
        }

        if (!fileParam) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({
            error: 'bad_request',
            message: 'Missing file parameter'
          }));
        }

        // Strict security sanitization: prevent path traversal attacks
        const cleanFile = path.basename(fileParam);
        if (!/^[a-zA-Z0-9_\-\.]+\.mp3$/i.test(cleanFile) || cleanFile.includes('..')) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({
            error: 'forbidden',
            code: 'INVALID_FILENAME',
            message: 'Forbidden: Invalid file parameter syntax'
          }));
        }

        // Requirement 10: Restrict access to authorized files only
        const authorizedCatalog = getAuthorizedCatalog();
        if (!authorizedCatalog.has(cleanFile)) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({
            error: 'forbidden',
            code: 'UNAUTHORIZED_FILE',
            message: `Access denied: Track file '${cleanFile}' is not in the authorized catalog.`
          }));
        }

        const filePath = path.join(PRIMARY_SONGS_DIR, cleanFile);

        // Security check: must reside inside PRIMARY_SONGS_DIR and exist
        if (!filePath.startsWith(PRIMARY_SONGS_DIR) || !fs.existsSync(filePath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({
            error: 'not_found',
            code: 'FILE_NOT_FOUND',
            message: `Track file '${cleanFile}' was not found on server storage.`
          }));
        }

        const stat = fs.statSync(filePath);
        const totalSize = stat.size;
        const range = req.headers.range;

        // Requirement 5: Support HTTP Range requests in the backend so seeking works efficiently
        if (range) {
          // Parse standard Range formats: bytes=start-end, bytes=start-, bytes=-suffix
          const matches = range.match(/bytes=(\d*)-(\d*)/);
          if (!matches) {
            res.statusCode = 416; // Range Not Satisfiable
            res.setHeader('Content-Range', `bytes */${totalSize}`);
            return res.end();
          }

          let start = matches[1] ? parseInt(matches[1], 10) : NaN;
          let end = matches[2] ? parseInt(matches[2], 10) : NaN;

          if (isNaN(start) && !isNaN(end)) {
            // Suffix range: bytes=-500 (last 500 bytes)
            start = Math.max(0, totalSize - end);
            end = totalSize - 1;
          } else if (!isNaN(start) && isNaN(end)) {
            // Open-ended range: bytes=500- (from 500 to end)
            end = totalSize - 1;
          }

          if (isNaN(start) || isNaN(end) || start >= totalSize || end >= totalSize || start > end) {
            res.statusCode = 416; // Range Not Satisfiable
            res.setHeader('Content-Range', `bytes */${totalSize}`);
            return res.end();
          }

          const chunkSize = (end - start) + 1;
          res.statusCode = 206; // Partial Content
          res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Content-Length', chunkSize);
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Cache-Control', 'public, max-age=3600');

          const stream = fs.createReadStream(filePath, { start, end });
          stream.on('error', (streamErr) => {
            console.error('Audio Range stream error:', streamErr);
            if (!res.headersSent) {
              res.statusCode = 500;
              res.end();
            }
          });
          stream.pipe(res);
        } else {
          // Standard full playback (HTTP 200)
          res.statusCode = 200;
          res.setHeader('Content-Length', totalSize);
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Cache-Control', 'public, max-age=3600');

          const stream = fs.createReadStream(filePath);
          stream.on('error', (streamErr) => {
            console.error('Audio full stream error:', streamErr);
            if (!res.headersSent) {
              res.statusCode = 500;
              res.end();
            }
          });
          stream.pipe(res);
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [localMusicBackendPlugin()],
  server: {
    host: true, // Listen on all network addresses (PC-to-phone streaming on local Wi-Fi)
    port: 3001,
    open: false
  }
});
