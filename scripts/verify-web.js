const fs = require('fs');
const path = require('path');

const webDir = path.resolve(__dirname, '..', 'web');
const indexPath = path.join(webDir, 'index.html');
const configPath = path.join(webDir, 'config.js');

if (!fs.existsSync(webDir)) {
  console.error('Missing web/ directory.');
  process.exit(1);
}

if (!fs.existsSync(indexPath)) {
  console.error('Missing web/index.html.');
  process.exit(1);
}

if (!fs.existsSync(configPath)) {
  console.error('Missing web/config.js.');
  process.exit(1);
}

console.log('Web assets verified.');
