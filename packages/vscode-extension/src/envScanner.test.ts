import { test, describe } from 'node:test';
import assert from 'node:assert';
import { parseSecretValuesFromContent } from './envScanner.js';

describe('Environment Secret Scanner Tests', () => {
  test('parses secrets from .env format', () => {
    const envContent = `
# Database configuration
DATABASE_URL="postgres://admin:secretPass@localhost:5432/db"
STRIPE_KEY=sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890
SHORT=12
    `;

    const secrets = parseSecretValuesFromContent(envContent, '.env');
    assert.ok(secrets.includes('postgres://admin:secretPass@localhost:5432/db'));
    assert.ok(secrets.includes('sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890'));
    assert.strictEqual(secrets.includes('12'), false); // filtered short
  });

  test('parses secrets from local.properties format', () => {
    const propertiesContent = `
sdk.dir=/Users/dev/Library/Android/sdk
flutter.sdk=/Users/dev/flutter
maps.api.key=AIzaSyD-EXAMPLE_KEY_12345
    `;

    const secrets = parseSecretValuesFromContent(propertiesContent, 'local.properties');
    assert.ok(secrets.includes('AIzaSyD-EXAMPLE_KEY_12345'));
  });

  test('parses secrets from google-services.json format', () => {
    const jsonContent = JSON.stringify({
      project_info: { project_id: 'my-project' },
      client: [
        {
          api_key: [
            { current_key: 'AIzaSyA_REAL_SECRET_KEY_1234' }
          ]
        }
      ]
    });

    const secrets = parseSecretValuesFromContent(jsonContent, 'google-services.json');
    assert.ok(secrets.includes('AIzaSyA_REAL_SECRET_KEY_1234'));
  });

  test('parses secrets from Info.plist format', () => {
    const plistContent = `
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>API_KEY</key>
    <string>plist_secret_token_12345678</string>
</dict>
</plist>
    `;

    const secrets = parseSecretValuesFromContent(plistContent, 'GoogleService-Info.plist');
    assert.ok(secrets.includes('plist_secret_token_12345678'));
  });
});

