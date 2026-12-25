import { SecureLog } from '../src/index.js';

// 1. Structured logging (automatically redacts strings, objects, arrays, and errors)
SecureLog.print('Configuring Stripe API with live key:', {
  service: 'payments',
  secretKey: 'sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890', // tracecloak-ignore
  awsCredentials: {
    keyId: 'AKIAIOSFODNN7EXAMPLE', // tracecloak-ignore
  },
});

// 2. Convenience single-value masking
const rawApiKey = 'sk_live_EXAMPLEkey1239fQ2'; // tracecloak-ignore
console.log('Partial Mask:', SecureLog.mask(rawApiKey, 'partial'));
console.log('Full Shape Mask:', SecureLog.mask(rawApiKey, 'full'));

// 3. Zero production footprint
// When NODE_ENV === 'production', SecureLog.print tree-shakes out or immediately no-ops
process.env.NODE_ENV = 'production';
SecureLog.print('This line will NOT execute in production:', 'sk_live_EXAMPLE89012345678901234'); // tracecloak-ignore
