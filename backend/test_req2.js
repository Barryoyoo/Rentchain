const axios = require('axios');

async function test() {
    try {
        const ax = axios.create({ baseURL: 'http://localhost:8080/api', headers: {'x-subdomain': 'test'} });
        const loginRes = await ax.post('/auth/login', {email: 'test.rentchain@email.com', password: 'test1234'});
        const cookie = loginRes.headers['set-cookie'] ? loginRes.headers['set-cookie'].join(';') : '';
        ax.defaults.headers.Cookie = cookie;
        
        const endpoints = [
            '/analytics/dashboard',
            '/settings/agency',
            '/notifications',
            '/transactions',
            '/auth/me'
        ];
        
        for (const ep of endpoints) {
            const res = await ax.get(ep).catch(e => ({error: true, message: e.message, status: e.response?.status, data: e.response?.data}));
            console.log(ep, res.error ? 'FAILED: ' + res.status : 'OK');
            if(res.error) console.log(res.data);
        }
    } catch (e) {
        console.error("Test failed:", e.message);
    }
}
test();
