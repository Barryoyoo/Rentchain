// generate_cert.js
// Generates a self‑signed TLS certificate and key using the 'selfsigned' library.
// Run once (or as needed) to create certs in the backend/certs directory.
// Usage: node generate_cert.js

const fs = require('fs');
const path = require('path');
const selfsigned = require('selfsigned');

// Certificate attributes (you can customise as needed)
const attrs = [{ name: 'commonName', value: 'localhost' }];
const opts = {
  keySize: 2048, // RSA key size
  days: 365, // Validity
  algorithm: 'sha256',
  extensions: [{ name: 'basicConstraints', cA: true }]
};

const pems = selfsigned.generate(attrs, opts);

const certDir = path.join(__dirname, 'certs');
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir);
}

fs.writeFileSync(path.join(certDir, 'cert.pem'), pems.cert);
fs.writeFileSync(path.join(certDir, 'key.pem'), pems.private);

console.log('Self‑signed certificate and key written to', certDir);
