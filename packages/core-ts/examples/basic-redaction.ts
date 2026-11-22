import { RedactionEngine } from '../src/index.js';

// 1. Initialize engine (zero custody, zero external dependencies)
const engine = new RedactionEngine({
  defaultMode: 'partial',
  onRedact: (event) => {
    console.log(`[Audit Event] Redacted ${event.category} (${event.ruleName}) [${event.cwe}]`);
  },
});

// 2. Add known secrets from environment if desired
engine.addExactMatches(['SUPER_SECRET_INTERNAL_TOKEN_XYZ']);

// 3. Redact debug log strings in partial preview mode
const rawLog = 'Connecting to Stripe sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890 with token SUPER_SECRET_INTERNAL_TOKEN_XYZ'; // tracecloak-ignore
const partialResult = engine.redact(rawLog);

console.log('--- Partial Mode ---');
console.log('Original:', rawLog);
console.log('Redacted:', partialResult.text);

// 4. Cycle to full shape-preserving mask mode (zero character overlap)
engine.setMode('full');
const fullResult = engine.redact('API Key: sk_live_51Hc29KJ8f3ks9fQ2'); // tracecloak-ignore

console.log('\n--- Full Mode ---');
console.log('Redacted:', fullResult.text);

