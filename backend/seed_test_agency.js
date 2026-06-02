const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const dotenv = require('dotenv');

dotenv.config();

const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'rentchain';

const generateUUID = (prefix = '') => {
  const id = uuidv4().replace(/-/g, '').slice(0, 12);
  return prefix ? `${prefix}_${id}` : id;
};

async function seed() {
  const client = new MongoClient(mongoUrl);
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    const db = client.db(dbName);

    // 1. Create Company
    const companyId = generateUUID('comp');
    const subdomain = 'test';
    
    await db.collection('companies').deleteOne({ subdomain });
    await db.collection('companies').insertOne({
      company_id: companyId,
      name: 'Test Agency (Demo)',
      subdomain: subdomain,
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    });
    console.log(`Company 'test' created: ${companyId}`);

    // 2. Create Users
    const users = [
      { email: 'admin@test.com', password: 'admin123', role: 'admin', name: 'Test Admin' },
      { email: 'agent@test.com', password: 'agent123', role: 'agent', name: 'Test Agent' },
      { email: 'tenant1@test.com', password: 'tenant123', role: 'tenant', name: 'Test Tenant 1' },
      { email: 'tenant2@test.com', password: 'tenant123', role: 'tenant', name: 'Test Tenant 2' }
    ];

    for (const u of users) {
      const userId = generateUUID('user');
      const passwordHash = await bcrypt.hash(u.password, 10);
      
      await db.collection('users').deleteOne({ email: u.email });
      await db.collection('users').insertOne({
        user_id: userId,
        company_id: companyId,
        email: u.email,
        password_hash: passwordHash,
        name: u.name,
        role: u.role,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      });
      console.log(`User created: ${u.email} (${u.role})`);
    }

    // 3. Create Properties (Hidden from public by setting verification_status to 'unverified')
    const propertyAId = generateUUID('prop');
    await db.collection('properties').insertOne({
      property_id: propertyAId,
      company_id: companyId,
      owner_id: 'user_agent_test',
      title: 'Hidden Test Plaza',
      location: 'Nairobi, Westlands',
      property_type: 'commercial',
      title_deed_number: 'TD-TEST-001',
      verification_status: 'unverified',
      status: 'available',
      rooms: [
        { room_number: 'A1', room_type: 'Office', status: 'vacant', price: 15000 },
        { room_number: 'A2', room_type: 'Shop', status: 'vacant', price: 25000 }
      ],
      created_at: new Date()
    });

    const propertyBId = generateUUID('prop');
    await db.collection('properties').insertOne({
      property_id: propertyBId,
      company_id: companyId,
      title: 'Secret Apartments',
      location: 'Mombasa, Nyali',
      property_type: 'residential',
      title_deed_number: 'TD-TEST-002',
      verification_status: 'unverified',
      status: 'available',
      rooms: [
        { room_number: '101', room_type: '2-Bedroom', status: 'vacant', price: 45000 },
        { room_number: '102', room_type: '3-Bedroom', status: 'vacant', price: 60000 }
      ],
      created_at: new Date()
    });

    console.log('Seeding completed successfully!');
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    await client.close();
  }
}

seed();
