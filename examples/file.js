/**
 * Example: transcribe a local audio file
 *
 * Setup:
 *   HUGGINGFACE_API_KEY=hf_...
 */

'use strict';

require('dotenv').config();
const { transcribeFile } = require('../src');

const FILE_PATH = process.argv[2];

if (!FILE_PATH) {
  console.error('Usage: node examples/file.js <path-to-audio>');
  process.exit(1);
}

(async () => {
  try {
    console.log(`Transcribing: ${FILE_PATH}`);
    const text = await transcribeFile(FILE_PATH);
    console.log('\nTranscript:', text);
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
