import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Application configuration
 */
export const config = {
  // API Configuration
  api: {
    key: process.env.GOOGLE_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-1.5-pro',
  },

  // Paths
  paths: {
    root: join(__dirname, '../..'),
    assets: join(__dirname, '../../assets'),
    output: process.env.OUTPUT_DIR || join(__dirname, '../../output'),
  },

  // Processing options
  processing: {
    cleanupFiles: process.env.CLEANUP_FILES === 'true',
    maxRetries: 3,
    retryDelay: 2000, // ms
    fileCheckInterval: 2000, // ms
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },

  // Gemini configuration
  gemini: {
    generationConfig: {
      responseMimeType: 'text/plain',
      temperature: 0.4,
      maxOutputTokens: 16384,
    },
  },
};

/**
 * Validate required configuration
 */
export function validateConfig() {
  if (!config.api.key) {
    throw new Error(
      'GOOGLE_API_KEY is required. Please set it in your .env file.\n' +
      'Get your API key from: https://aistudio.google.com/'
    );
  }

  return true;
}

export default config;
