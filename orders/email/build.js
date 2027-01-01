// Compiles card.mjml into ../layout.js, which the script uses. Run after changing the design:
//   node orders/email/build.js
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const html = execSync(`npx --yes mjml@4 "${path.join(__dirname, 'card.mjml')}" -s --config.minify true`, { encoding: 'utf8' })
  .replace(/<!--\s*FILE:[\s\S]*?-->\s*/, '').trim();
fs.writeFileSync(path.join(__dirname, '..', 'layout.js'), `// Made by email/build.js from email/card.mjml. Do not edit by hand.
const LAYOUT = ${JSON.stringify(html)};

if (typeof module !== 'undefined') module.exports = { LAYOUT };
`);
