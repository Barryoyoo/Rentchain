const bcrypt = require('bcryptjs');

async function test() {
  const plain = '3973@Admin';
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(plain, salt);
  console.log('Plain:', plain);
  console.log('Hash:', hash);
  const isMatch = await bcrypt.compare(plain, hash);
  console.log('Match:', isMatch);
  
  // Test with another salt
  const salt2 = await bcrypt.genSalt(10);
  const hash2 = await bcrypt.hash(plain, salt2);
  const isMatch2 = await bcrypt.compare(plain, hash2);
  console.log('Match with salt2:', isMatch2);
}

test().catch(console.error);
