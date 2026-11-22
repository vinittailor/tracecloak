import { scanTextForSecrets } from '../src/index.js';

// Sample source code containing a hardcoded credential (CWE-798)
const sampleCode = `
import axios from 'axios';

// Sensitive payment credentials (sample for audit demonstration)
const STRIPE_SECRET = 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890'; // tracecloak-ignore

export async function createCharge() {
  return axios.post('https://api.stripe.com/v1/charges', {}, {
    headers: { Authorization: \`Bearer \${STRIPE_SECRET}\` }
  });
}
`;

// Run static audit scan
const diagnostics = scanTextForSecrets(sampleCode, 'src/api/payment.ts');

console.log('--- TraceCloak Static Audit Scan ---');
console.log(`Found ${diagnostics.length} hardcoded secret(s):`);

for (const d of diagnostics) {
  console.log(`- [${d.cwe}] ${d.ruleName}`);
  console.log(`  Confidence:       ${d.confidence}`);
  console.log(`  Severity:         ${d.severity}`);
  console.log(`  Line:             ${d.line + 1}:${d.character + 1}`);
  console.log(`  Preview (Masked): ${d.preview}`);
  console.log(`  Suggested .env:   ${d.suggestedEnvKey}`);
}

