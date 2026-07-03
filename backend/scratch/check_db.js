const { MongoClient } = require('mongodb');
const mongoUrl = 'mongodb://127.0.0.1:27017';
const dbName = 'rentchain';

async function main() {
  const client = new MongoClient(mongoUrl);
  try {
    await client.connect();
    const db = client.db(dbName);
    console.log('--- COMPANIES ---');
    const companies = await db.collection('companies').find({}).toArray();
    console.log(companies);
    
    console.log('--- USERS ---');
    const users = await db.collection('users').find({}).toArray();
    console.log(users.map(u => ({ user_id: u.user_id, email: u.email, role: u.role, company_id: u.company_id, status: u.status })));

    console.log('--- TENANTS ---');
    const tenants = await db.collection('tenants').find({}).toArray();
    console.log(tenants.map(t => ({ tenant_id: t.tenant_id, email: t.email, name: t.name, phone_number: t.phone_number })));

    console.log('--- TENANT ACCOUNTS ---');
    const tenantAccounts = await db.collection('tenant_accounts').find({}).toArray();
    console.log(tenantAccounts);
  } catch (e) {
    console.error(e);
  } finally {
    await client.close();
  }
}
main();
