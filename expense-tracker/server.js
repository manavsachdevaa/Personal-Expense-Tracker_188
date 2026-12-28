'use strict';
// Entry point: node server.js   (or: npm start)
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 5)) {
  console.error(`\nThis project needs Node.js 22 or newer (you have ${process.versions.node}).`);
  console.error('Download the LTS version from https://nodejs.org and run again.\n');
  process.exit(1);
}
const { createServer } = require('./src/app');
const { PORT } = require('./src/config');

const server = createServer();
server.listen(PORT, () => {
  const { port } = server.address();
  console.log(`\n  Kharcha - Personal Expense Tracker`);
  console.log(`  Running at http://localhost:${port}\n`);
  console.log('  Press Ctrl+C to stop.\n');
});
process.on('SIGINT', () => process.exit(0));
