// Checks for TraceCloak 0.1.5. Every secret below is fake.
//
// PART 1: Debug Console
// Press F5, choose Node.js, and compare the Debug Console with the "expect" comments.
// (Mode: Partial, the default. Running it in the Terminal shows everything unmasked.)

console.log("--- 1. Should be masked (new in 0.1.5) ---");
// expect: GET https://admin:exam****Pass@example.com/x
console.log("GET https://admin:examplePass@example.com/x");
// expect: GET https://example.com/callback?code=EXAM****2345
console.log("GET https://example.com/callback?code=EXAMPLEcode12345");
// expect: session=ab****yz
console.log("session=abc123xyz");
// expect: key sk_t****2345
console.log("key sk_test_EXAMPLE12345");
// expect: ----****Line
console.log("-----BEGIN PRIVATE KEY-----\nEXAMPLEcutOffKeyWithNoEndLine");

console.log("--- 2. Should be masked (worked before too) ---");
// expect: key sk_live_****7890
console.log("key sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890");

console.log("--- 3. Should stay readable (false alarm fixed) ---");
// expect: the same text, nothing hidden
console.log("see docs/TraceCloak-Agent-Build-Brief.md");
// expect: the same text, nothing hidden
console.log("class User_Profile_Card_Widget_Theme");

console.log("--- 4. Masked even though it is harmless (known side effect) ---");
// expect: session: st****ed
console.log("session: started");

// PART 2: File checking switch
// 1. The key below should have a red underline (so should two keys in Part 1).
const stripeKey = "sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890";
// 2. Open the TraceCloak sidebar and click the eye button.
//    The underline and the whole list should disappear, with no error message.
// 3. Press F5 again. Part 1 should still be masked while file checking is off.
// 4. Click the eye button again. The underline and the list should come back.
// 5. Put the cursor on the key, press Ctrl+. and choose
//    "TraceCloak: Turn off file checking". It should do the same as step 2.
