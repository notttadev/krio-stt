'use strict';

const https = require('https');
const { resolveContentType } = require('./contentType');

const DEFAULT_MODEL   = 'openai/whisper-large-v3';
const HF_API_HOSTNAME = 'router.huggingface.co';

/**
 * Send an audio buffer to the Hugging Face Inference API and return the transcript.
 *
 * Whisper large-v3 handles:
 *   - Krio (Sierra Leonean Creole)
 *   - Nigerian Pidgin
 *   - Standard English, French, Arabic, and 90+ other languages
 *   - Heavy accents and noisy environments
 *
 * @param {Buffer} audioBuffer
 * @param {object} [options]
 * @param {string} [options.contentType]    - MIME type (default: 'audio/ogg')
 * @param {string} [options.apiKey]         - HF API key (falls back to HUGGINGFACE_API_KEY env var)
 * @param {string} [options.model]          - HF model ID (default: openai/whisper-large-v3)
 * @param {number} [options.timeout]        - ms before aborting (default: 60 000)
 * @returns {Promise<string>}               - Transcribed text
 */
function transcribeBuffer(audioBuffer, options = {}) {
  const {
    contentType = 'audio/ogg',
    apiKey      = process.env.HUGGINGFACE_API_KEY,
    model       = DEFAULT_MODEL,
    timeout     = 60_000,
  } = options;

  if (!apiKey) {
    return Promise.reject(new Error(
      'No Hugging Face API key provided. ' +
      'Pass { apiKey } in options or set the HUGGINGFACE_API_KEY environment variable. ' +
      'Get a free key at https://huggingface.co/settings/tokens',
    ));
  }

  const resolvedType = resolveContentType(contentType);

  return new Promise((resolve, reject) => {
    const reqOptions = {
      hostname: HF_API_HOSTNAME,
      port:     443,
      path:     `/hf-inference/models/${model}`,
      method:   'POST',
      headers:  {
        Authorization:    `Bearer ${apiKey}`,
        'Content-Type':   resolvedType,
        'Content-Length': audioBuffer.length,
      },
    };

    const req = https.request(reqOptions, (res) => {
      const chunks = [];
      res.on('data',  (c) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString();
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return reject(new Error(`Hugging Face returned non-JSON: ${raw.slice(0, 200)}`));
        }

        // Model cold-start: { error: "...", estimated_time: N }
        if (parsed.error) {
          const wait = parsed.estimated_time ? ` (estimated wait: ${parsed.estimated_time}s)` : '';
          return reject(new Error(`Hugging Face API error: ${parsed.error}${wait}`));
        }

        resolve((parsed.text || '').trim());
      });
      res.on('error', reject);
    });

    req.setTimeout(timeout, () => {
      req.destroy();
      reject(new Error(`Hugging Face request timed out after ${timeout}ms`));
    });

    req.on('error', reject);
    req.write(audioBuffer);
    req.end();
  });
}

module.exports = { transcribeBuffer };
