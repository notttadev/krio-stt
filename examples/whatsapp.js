/**
 * Example: transcribe a WhatsApp voice note via Whapi
 *
 * Setup:
 *   HUGGINGFACE_API_KEY=hf_...
 *   WHAPI_TOKEN=your_whapi_token
 */

'use strict';

require('dotenv').config();
const { transcribeUrl } = require('../src');

// Whapi media URL — replace with a real one from your webhook payload
const AUDIO_URL = 'https://media.whapi.cloud/whatsapp/media/XXXXXXXX';

(async () => {
  try {
    const text = await transcribeUrl(AUDIO_URL, {
      auth: { bearer: process.env.WHAPI_TOKEN },
    });
    console.log('Transcript:', text);
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
