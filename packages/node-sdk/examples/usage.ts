import { SecureLog } from '../src/index.js';

// 1. Structured logging (automatically redacts strings, objects, arrays, and errors)
SecureLog.print('Configuring Stripe API with live key:', {
  service: 'payments',
  secretKey: 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890', // vibeshield-ignore
  awsCredentials: {
    keyId: 'AKIAIOSFODNN7EXAMPLE', // vibeshield-ignore
  },
});

// 2. Convenience single-value masking
const rawApiKey = 'sk_live_51Hc29KJ8f3ks9fQ2'; // vibeshield-ignore
console.log('Partial Mask:', SecureLog.mask(rawApiKey, 'partial'));
console.log('Full Shape Mask:', SecureLog.mask(rawApiKey, 'full'));

// 3. Zero production footprint
// When NODE_ENV === 'production', SecureLog.print tree-shakes out or immediately no-ops
process.env.NODE_ENV = 'production';
SecureLog.print('This line will NOT execute in production:', 'sk_live_123456789012345678901234'); // vibeshield-ignore
