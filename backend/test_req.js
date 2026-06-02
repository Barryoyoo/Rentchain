const axios = require('axios');
const http = require('http');

async function test() {
    try {
        const ax = axios.create({ baseURL: 'http://localhost:8080/api', headers: {'x-subdomain': 'test'} });
        const loginRes = await ax.post('/auth/login', {email: 'test.rentchain@email.com', password: 'test1234'});
        const cookie = loginRes.headers['set-cookie'] ? loginRes.headers['set-cookie'].join(';') : '';
        console.log("Logged in:", loginRes.data);
        
        ax.defaults.headers.Cookie = cookie;
        
        const propsRes = await ax.get('/properties').catch(e => ({error: true, message: e.message, status: e.response?.status, data: e.response?.data}));
        console.log("Props Status:", propsRes.error ? propsRes.status : 200, "Props Data:", propsRes.error ? propsRes.data : propsRes.data.length);
        
        const tenRes = await ax.get('/tenants').catch(e => ({error: true, message: e.message, status: e.response?.status, data: e.response?.data}));
        console.log("Tenants Status:", tenRes.error ? tenRes.status : 200, "Tenants Data:", tenRes.error ? tenRes.data : tenRes.data.length);

        const usersRes = await ax.get('/users').catch(e => ({error: true, message: e.message, status: e.response?.status, data: e.response?.data}));
        console.log("Users Status:", usersRes.error ? usersRes.status : 200, "Users Data:", usersRes.error ? usersRes.data : usersRes.data.length);

        const auditRes = await ax.get('/audit-logs').catch(e => ({error: true, message: e.message, status: e.response?.status, data: e.response?.data}));
        console.log("Audit Status:", auditRes.error ? auditRes.status : 200, "Audit Data:", auditRes.error ? auditRes.data : auditRes.data.length);
    } catch (e) {
        console.error("Test failed:", e.message, e.response?.data);
    }
}
test();
