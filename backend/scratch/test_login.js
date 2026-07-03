const axios = require('axios');

async function testLogin() {
  try {
    const res = await axios.post('http://localhost:8080/api/auth/login', {
      email: 'barricadeke@gmail.com',
      password: '12345678',
      agency_name: 'Nyumbani'
    });
    console.log('Login Succeeded:', res.status, res.data);
  } catch (err) {
    console.error('Login Failed:', err.response?.status, err.response?.data || err.message);
  }
}

testLogin();
