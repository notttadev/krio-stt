'use strict';

/**
 * Map a MIME content-type string to one the HF Inference API accepts.
 *
 * WhatsApp voice notes  → audio/ogg
 * Telegram voice notes  → audio/ogg (opus)
 * Browser MediaRecorder → audio/webm
 */
const MIME_MAP = [
  ['ogg',          'audio/ogg'],
  ['flac',         'audio/flac'],
  ['mp4',          'audio/mp4'],
  ['mpeg',         'audio/mpeg'],
  ['mp3',          'audio/mpeg'],
  ['webm',         'audio/webm'],
  ['wav',          'audio/wav'],
  ['x-wav',        'audio/wav'],
  ['aac',          'audio/aac'],
  ['m4a',          'audio/mp4'],
  ['3gpp',         'audio/3gpp'],
];

/**
 * @param {string} [contentType]
 * @returns {string}
 */
function resolveContentType(contentType = '') {
  const lower = contentType.toLowerCase();
  for (const [fragment, mapped] of MIME_MAP) {
    if (lower.includes(fragment)) return mapped;
  }
  return 'audio/ogg'; // safe default — most common on WhatsApp / Telegram
}

module.exports = { resolveContentType };
