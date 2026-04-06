'use strict';

/**
 * krio-stt
 *
 * Speech-to-text for Krio and other African languages.
 * Powered by OpenAI Whisper large-v3 via Hugging Face Inference API.
 *
 * Usage:
 *   const { transcribeUrl, transcribeBuffer, transcribeFile } = require('krio-stt');
 *
 *   // From a remote URL (WhatsApp, Telegram, S3, etc.)
 *   const text = await transcribeUrl('https://...', { auth: { bearer: 'TOKEN' } });
 *
 *   // From a raw Buffer you already have
 *   const text = await transcribeBuffer(buffer, { contentType: 'audio/ogg' });
 *
 *   // From a local file path
 *   const text = await transcribeFile('/tmp/voice.ogg');
 */

const { downloadAudio, readLocalFile } = require('./download');
const { transcribeBuffer: _transcribeBuffer } = require('./transcribe');
const { resolveContentType } = require('./contentType');

/**
 * Transcribe audio from a remote URL.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {*}      [options.auth]        - auth for downloading the file
 *                                         { bearer: 'TOKEN' } | { basic: { user, pass } } |
 *                                         { header: { key, value } } | raw string
 * @param {string} [options.contentType] - override MIME type (auto-detected from response if omitted)
 * @param {string} [options.apiKey]      - Hugging Face API key (or set HUGGINGFACE_API_KEY)
 * @param {string} [options.model]       - Whisper model ID (default: openai/whisper-large-v3)
 * @param {number} [options.timeout]     - request timeout in ms (default: 60 000)
 * @returns {Promise<string>}
 */
async function transcribeUrl(url, options = {}) {
  const { buffer, contentType: detectedType } = await downloadAudio(url, options);
  const ct = options.contentType || detectedType;
  return _transcribeBuffer(buffer, { ...options, contentType: ct });
}

/**
 * Transcribe audio from a Buffer.
 *
 * @param {Buffer} buffer
 * @param {object} [options]
 * @param {string} [options.contentType] - MIME type (default: 'audio/ogg')
 * @param {string} [options.apiKey]      - Hugging Face API key (or set HUGGINGFACE_API_KEY)
 * @param {string} [options.model]       - Whisper model ID (default: openai/whisper-large-v3)
 * @param {number} [options.timeout]     - request timeout in ms (default: 60 000)
 * @returns {Promise<string>}
 */
async function transcribeBuffer(buffer, options = {}) {
  return _transcribeBuffer(buffer, options);
}

/**
 * Transcribe audio from a local file path.
 *
 * @param {string} filePath
 * @param {object} [options]
 * @param {string} [options.apiKey]  - Hugging Face API key (or set HUGGINGFACE_API_KEY)
 * @param {string} [options.model]   - Whisper model ID (default: openai/whisper-large-v3)
 * @param {number} [options.timeout] - request timeout in ms (default: 60 000)
 * @returns {Promise<string>}
 */
async function transcribeFile(filePath, options = {}) {
  const { buffer, contentType } = await readLocalFile(filePath);
  return _transcribeBuffer(buffer, { contentType, ...options });
}

module.exports = {
  transcribeUrl,
  transcribeBuffer,
  transcribeFile,
  resolveContentType, // exposed for convenience
};
