const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'rentchain';

const generateUUID = (prefix = '') => {
  const id = uuidv4().replace(/-/g, '').slice(0, 12);
  return prefix ? `${prefix}_${id}` : id;
};

const COMPANY = {
  name: 'Nyumbani',
  subdomain: 'nyumbani',
};

const USERS = {
  admin: {
    name: 'Peter Nguku',
    email: 'bodoro2017@gmail.com',
    password: '12345678',
    role: 'admin',
  },
  agent: {
    name: 'Barrack Oyoo',
    email: 'barrackoyoo0@gmail.com',
    password: '12345678',
    role: 'agent',
  },
  tenant: {
    name: 'James Gichuru',
    email: 'barricadeke@gmail.com',
    password: '12345678',
    role: 'tenant',
  },
};

const PROPERTY = {
  title: 'Pazuri',
  title_deed_number: 'TD-NYUM-PAZURI-001',
  location: 'Nairobi, Kenya',
  property_type: 'residential',
  description: 'Pazuri residential property managed by Nyumbani.',
  price: 25000,
  room_number: '1',
  room_type: '2-Bedroom',
  rent_amount: 25000,
};

async function seed() {
  const client = new MongoClient(mongoUrl);

  try {
    await client.connect();
    console.log('Connected to MongoDB');
    const db = client.db(dbName);

    const emails = Object.values(USERS).map((u) => u.email.toLowerCase());

    const existingUsers = await db.collection('users').find({ email: { $in: emails } }).toArray();
    if (existingUsers.length > 0) {
      const companyIds = [...new Set(existingUsers.map((u) => u.company_id).filter(Boolean))];
      if (companyIds.length > 0) {
        await db.collection('properties').deleteMany({ company_id: { $in: companyIds } });
        await db.collection('tenants').deleteMany({ company_id: { $in: companyIds } });
        await db.collection('tenant_accounts').deleteMany({});
        await db.collection('verifications').deleteMany({});
        await db.collection('companies').deleteMany({ company_id: { $in: companyIds } });
      }
      await db.collection('users').deleteMany({ email: { $in: emails } });
      await db.collection('companies').deleteOne({ subdomain: COMPANY.subdomain });
      console.log('Removed previous Nyumbani seed data');
    }

    const companyId = generateUUID('comp');
    const adminId = generateUUID('user');
    const agentId = generateUUID('user');
    const tenantUserId = generateUUID('user');
    const propertyId = generateUUID('prop');
    const roomNumber = PROPERTY.room_number;
    const tenantId = `${propertyId}_${roomNumber}`;

    const hash = async (password) => bcrypt.hash(password, 10);

    await db.collection('companies').insertOne({
      company_id: companyId,
      owner_id: adminId,
      name: COMPANY.name,
      subdomain: COMPANY.subdomain,
      status: 'active',
      setup_fee_paid: true,
      branding: {
        primary_color: '#1C3F35',
        secondary_color: '#f8f9fa',
        logo_url: null,
      },
      mpesa_credentials: null,
      created_at: new Date(),
      updated_at: new Date(),
    });
    console.log(`Company created: ${COMPANY.name} (${COMPANY.subdomain})`);

    await db.collection('users').insertMany([
      {
        user_id: adminId,
        company_id: companyId,
        email: USERS.admin.email.toLowerCase(),
        password_hash: await hash(USERS.admin.password),
        name: USERS.admin.name,
        phone_number: null,
        role: USERS.admin.role,
        status: 'active',
        has_2fa: false,
        totp_secret: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        user_id: agentId,
        company_id: companyId,
        email: USERS.agent.email.toLowerCase(),
        password_hash: await hash(USERS.agent.password),
        name: USERS.agent.name,
        phone_number: null,
        role: USERS.agent.role,
        status: 'active',
        has_2fa: false,
        totp_secret: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        user_id: tenantUserId,
        company_id: companyId,
        email: USERS.tenant.email.toLowerCase(),
        password_hash: await hash(USERS.tenant.password),
        name: USERS.tenant.name,
        phone_number: null,
        role: USERS.tenant.role,
        status: 'active',
        has_2fa: false,
        totp_secret: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
    console.log('Users created: admin, agent, tenant');

    await db.collection('properties').insertOne({
      property_id: propertyId,
      company_id: companyId,
      owner_id: agentId,
      owner_name: USERS.agent.name,
      title: PROPERTY.title,
      title_deed_number: PROPERTY.title_deed_number,
      location: PROPERTY.location,
      property_type: PROPERTY.property_type,
      description: PROPERTY.description,
      price: PROPERTY.price,
      listing_type: 'rent',
      verification_status: 'verified',
      status: 'occupied',
      amenities: ['security', 'parking', 'water_tank'],
      images: [],
      rooms: [
        {
          room_number: roomNumber,
          room_name: 'Unit 1',
          room_type: PROPERTY.room_type,
          floor: 0,
          status: 'occupied',
          tenant_id: tenantId,
          price: PROPERTY.rent_amount,
          bedrooms: '2',
          bathrooms: 1,
        },
      ],
      water_billing_mode: 'fixed',
      water_meter_rate: 0,
      default_charges: {
        water: 500,
        garbage: 200,
      },
      billing_frequency: '1',
      billing_date: 1,
      paybill_number: '',
      account_number: roomNumber,
      agent_name: USERS.agent.name,
      agent_email: USERS.agent.email.toLowerCase(),
      agent_phone: null,
      created_at: new Date(),
      updated_at: new Date(),
    });
    console.log(`Property created: ${PROPERTY.title}`);

    await db.collection('verifications').insertOne({
      verification_id: generateUUID('ver'),
      property_id: propertyId,
      company_id: companyId,
      title_deed_number: PROPERTY.title_deed_number,
      verification_status: 'verified',
      verified_by: adminId,
      verified_at: new Date(),
      created_at: new Date(),
    });

    await db.collection('tenants').insertOne({
      tenant_id: tenantId,
      company_id: companyId,
      property_id: propertyId,
      room_number: roomNumber,
      name: USERS.tenant.name,
      email: USERS.tenant.email.toLowerCase(),
      phone_number: null,
      status: 'active',
      rent_amount: PROPERTY.rent_amount,
      lease_start_date: new Date().toISOString().slice(0, 10),
      lease_end_date: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().slice(0, 10),
      occupation: '',
      employer: '',
      screening_score: 85,
      payment_history: [],
      created_at: new Date(),
    });
    console.log(`Tenant created: ${USERS.tenant.name}`);

    await db.collection('tenant_accounts').insertOne({
      account_id: generateUUID('tact'),
      user_id: tenantUserId,
      tenant_id: tenantId,
      property_id: propertyId,
      unit_number: roomNumber,
      registered_at: new Date(),
    });
    console.log('Tenant account linked');

    console.log('\n--- NYUMBANI SEED COMPLETE ---');
    console.log(`Company: ${COMPANY.name} (subdomain: ${COMPANY.subdomain})`);
    console.log(`Admin: ${USERS.admin.email} / ${USERS.admin.password}`);
    console.log(`Agent: ${USERS.agent.email} / ${USERS.agent.password}`);
    console.log(`Tenant: ${USERS.tenant.email} / ${USERS.tenant.password}`);
    console.log(`Property: ${PROPERTY.title} | Unit ${roomNumber}`);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await client.close();
    process.exit();
  }
}

seed();
