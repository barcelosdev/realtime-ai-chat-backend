#!/usr/bin/env node

/**
 * Script to generate secure JWT secrets
 * Usage: node scripts/generate-secrets.js
 */

const crypto = require('crypto');

function generateSecret(length = 64) {
  return crypto.randomBytes(length).toString('hex');
}

console.log('Generated JWT Secrets:');
console.log('====================');
console.log(`JWT_SECRET="${generateSecret()}"`);
console.log(`JWT_REFRESH_SECRET="${generateSecret()}"`);
console.log('\nCopy these values to your .env file');

