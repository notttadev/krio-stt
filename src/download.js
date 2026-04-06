'use strict';

const https = require('https');
const http  = require('http');
const fs    = require('fs');

const MAX_REDIRECTS  = 5;
const MAX_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB — Whisper hard limit

/**
 * Build request headers from an auth option.
 *
 * auth can be:
 *   - a string          → treated as a raw Authorization header value
 *   - { bearer: token } → "Bearer <token>"
 *   - { basic: { user, pass } } → "Basic <base64>"
 *   - { header: { key, value } } → arbitrary header
 *   - null / undefined  → no auth
 *
 * @param {*} auth
 * @returns {Record<string, string>}
 */
function buildAuthHeaders(auth) {
  if (!auth) return {};

  if (typeof auth === 'string') {
    return { Authorization: auth };
  }
  if (auth.bearer) {
    return { Authorization: `Bearer ${auth.bearer}` };
  }
  if (auth.basic) {
    const encoded = Buffer.from(`${auth.basic.user}:${auth.basic.pass}`).toString('base64');
    return { Authorization: `Basic ${encoded}` };
  }
  if (auth.header) {
    return { [auth.header.key]: auth.header.value };
  }

  return {};
}

/**
 * Download a remote audio file into a Buffer.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {*}      [options.auth]       - auth config (see buildAuthHeaders)
 * @param {number} [options.timeout]    - ms before aborting (default 30 000)
 * @param {number} [options.redirects]  - internal redirect counter
 * @returns {Promise<{ buffer: Buffer, contentType: string }>}
 */
function downloadAudio(url, options = {}, _redirects = 0) {
  if (_redirects > MAX_REDIRECTS) {
    return Promise.reject(new Error('Too many redirects while downloading audio'));
  }

  const { auth, timeout = 30_000 } = options;

  return new Promise((resolve, reject) => {
    const parsed   = new URL(url);
    const protocol = parsed.protocol === 'https:' ? https : http;

    const reqOptions = {
      hostname: parsed.hostname,
      port:     parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path:     parsed.pathname + parsed.search,
      headers:  { Accept: '*/*', ...buildAuthHeaders(auth) },
    };

    const req = protocol.get(reqOptions, (res) => {
      // Follow redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return downloadAudio(res.headers.location, options, _redirects + 1)
          .then(resolve)
          .catch(reject);
      }

      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`Audio download failed: HTTP ${res.statusCode} from ${url}`));
      }

      const contentType = res.headers['content-type'] || '';
      const chunks      = [];
      let   totalBytes  = 0;

      res.on('data', (chunk) => {
        totalBytes += chunk.length;
        if (totalBytes > MAX_SIZE_BYTES) {
          req.destroy();
          return reject(new Error(`Audio file exceeds 25 MB limit (Whisper maximum)`));
        }
        chunks.push(chunk);
      });

      res.on('end',   () => resolve({ buffer: Buffer.concat(chunks), contentType }));
      res.on('error', reject);
    });

    req.setTimeout(timeout, () => {
      req.destroy();
      reject(new Error(`Audio download timed out after ${timeout}ms`));
    });

    req.on('error', reject);
  });
}

/**
 * Read a local file into a Buffer.
 *
 * @param {string} filePath
 * @returns {Promise<{ buffer: Buffer, contentType: string }>}
 */
async function readLocalFile(filePath) {
  const buffer = await fs.promises.readFile(filePath);
  // Infer a basic content-type from extension
  const ext = filePath.split('.').pop().toLowerCase();
  const extMap = {
    ogg: 'audio/ogg', oga: 'audio/ogg',
    mp3: 'audio/mpeg', mpeg: 'audio/mpeg',
    wav: 'audio/wav',
    flac: 'audio/flac',
    mp4: 'audio/mp4', m4a: 'audio/mp4',
    webm: 'audio/webm',
    aac: 'audio/aac',
    '3gp': 'audio/3gpp', '3gpp': 'audio/3gpp',
  };
  return { buffer, contentType: extMap[ext] || 'audio/ogg' };
}

module.exports = { downloadAudio, readLocalFile, buildAuthHeaders };
