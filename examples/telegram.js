/**
 * Example: transcribe a Telegram voice message
 *
 * Telegram Bot API serves files at:
 *   https://api.telegram.org/file/bot<TOKEN>/<file_path>
 * No extra auth header is needed — the token is embedded in the URL.
 *
 * Setup:
 *   HUGGINGFACE_API_KEY=hf_...
 *   TELEGRAM_BOT_TOKEN=your_bot_token
 */

'use strict';

require('dotenv').config();
const { transcribeUrl } = require('../src');

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const FILE_PATH = 'voice/file_123.oga'; // from getFile API call

const AUDIO_URL = `https://api.telegram.org/file/bot${BOT_TOKEN}/${FILE_PATH}`;

(async () => {
  try {
    // No auth option needed — token is in the URL
    const text = await transcribeUrl(AUDIO_URL, {
      contentType: 'audio/ogg',
    });
    console.log('Transcript:', text);
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
