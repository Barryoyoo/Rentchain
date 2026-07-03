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

    const userIds = {};
    for (const u of users) {
      const userId = generateUUID('user');
      userIds[u.email] = userId;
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

    // Clean existing properties, tenants, verifications, and accounts for test purposes
    await db.collection('properties').deleteMany({ title_deed_number: { $in: ['TD-TEST-001', 'TD-TEST-002'] } });
    await db.collection('tenants').deleteMany({ email: { $in: ['tenant1@test.com', 'tenant2@test.com'] } });
    await db.collection('tenant_accounts').deleteMany({ user_id: { $in: [userIds['tenant1@test.com'], userIds['tenant2@test.com']] } });

    // 3. Create Properties
    const propertyAId = generateUUID('prop');
    await db.collection('properties').insertOne({
      property_id: propertyAId,
      company_id: companyId,
      owner_id: userIds['agent@test.com'],
      title: 'Hidden Test Plaza',
      location: 'Nairobi, Westlands',
      property_type: 'commercial',
      title_deed_number: 'TD-TEST-001',
      verification_status: 'verified',
      status: 'available',
      rooms: [
        { room_number: 'A1', room_type: 'Office', status: 'occupied', tenant_id: `${propertyAId}_A1`, price: 15000 },
        { room_number: 'A2', room_type: 'Shop', status: 'vacant', price: 25000 }
      ],
      created_at: new Date()
    });

    const propertyBId = generateUUID('prop');
    await db.collection('properties').insertOne({
      property_id: propertyBId,
      company_id: companyId,
      owner_id: userIds['agent@test.com'],
      title: 'Secret Apartments',
      location: 'Mombasa, Nyali',
      property_type: 'residential',
      title_deed_number: 'TD-TEST-002',
      verification_status: 'verified',
      status: 'available',
      rooms: [
        { room_number: '101', room_type: '2-Bedroom', status: 'occupied', tenant_id: `${propertyBId}_101`, price: 45000 },
        { room_number: '102', room_type: '3-Bedroom', status: 'vacant', price: 60000 }
      ],
      created_at: new Date()
    });

    // 4. Create Tenants
    const tenant1Id = `${propertyAId}_A1`;
    const tenant2Id = `${propertyBId}_101`;

    await db.collection('tenants').insertOne({
      tenant_id: tenant1Id,
      company_id: companyId,
      property_id: propertyAId,
      room_number: 'A1',
      name: 'Test Tenant 1',
      email: 'tenant1@test.com',
      phone_number: '+254700000001',
      status: 'active',
      rent_amount: 15000,
      screening_score: 85,
      payment_history: [],
      created_at: new Date()
    });

    await db.collection('tenants').insertOne({
      tenant_id: tenant2Id,
      company_id: companyId,
      property_id: propertyBId,
      room_number: '101',
      name: 'Test Tenant 2',
      email: 'tenant2@test.com',
      phone_number: '+254700000002',
      status: 'active',
      rent_amount: 45000,
      screening_score: 90,
      payment_history: [],
      created_at: new Date()
    });

    // 5. Link Tenant Accounts
    await db.collection('tenant_accounts').insertOne({
      account_id: generateUUID('tact'),
      user_id: userIds['tenant1@test.com'],
      tenant_id: tenant1Id,
      property_id: propertyAId,
      unit_number: 'A1',
      registered_at: new Date()
    });

    await db.collection('tenant_accounts').insertOne({
      account_id: generateUUID('tact'),
      user_id: userIds['tenant2@test.com'],
      tenant_id: tenant2Id,
      property_id: propertyBId,
      unit_number: '101',
      registered_at: new Date()
    });

    console.log('Seeding completed successfully!');
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    await client.close();
  }
}

seed();
