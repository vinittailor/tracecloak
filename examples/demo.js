// Demo file for testing TraceCloak:
// 1. Inline diagnostics + Ctrl+. "Extract to .env"
// 2. Ctrl+Alt+C "Copy AI-Safe (Masked for Chat)"
// 3. Debug Console redaction (F5 -> Node.js)

const stripeKey = "sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890";
const githubToken = "ghp_EXAMPLEtokenNotReal0123456789abc8B4a";

const apiResponse = {
  pass: "mySecretPass99",
  otp: "482910",
  xyz_key: "keyss here",
};

console.log("Stripe:", stripeKey);
console.log("GitHub:", githubToken);
console.log("Auth payload:", JSON.stringify(apiResponse));
console.log("Login params: pass=mySecretPass99 otp=482910");
