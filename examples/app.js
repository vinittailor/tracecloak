// Sample application to verify TraceCloak in Antigravity IDE
// Notice the red squiggly line under the hardcoded Stripe key below (CWE-798 diagnostic):

const stripeSecretKey = "sk_live_51OzTestApiKey000000000000009fQ2";
const githubToken = "ghp_1234567890abcdefghijklmnopqrstuvwx";

console.log("Connecting to Stripe with key:", stripeSecretKey);
console.log("Connecting to GitHub with token:", githubToken);

// Try this:
// 1. Hover over stripeSecretKey to see the TraceCloak diagnostic.
// 2. Press Ctrl+. on the key to use Quick-Fix "Extract secret to .env".
// 3. Look at the bottom status bar: click '🛡️ TraceCloak' to cycle modes.
// 4. Run this file in debug mode (F5) to see the Debug Console mask the keys in real time!

