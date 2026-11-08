import { updateIgnoreContent, DEFAULT_SECRET_PATTERNS } from '../src/index.js';

// Existing content in a developer's .cursorignore or .copilotignore
const existingIgnoreFile = `
# Developer build outputs
dist/
coverage/
*.log
`;

// Sync with VibeShield managed patterns
const synchronized = updateIgnoreContent(existingIgnoreFile, DEFAULT_SECRET_PATTERNS);

console.log('--- Synchronized AI-Ignore File Content ---');
console.log(synchronized);

