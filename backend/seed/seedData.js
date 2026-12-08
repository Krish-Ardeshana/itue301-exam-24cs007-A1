require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');

const seedHubs = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara North Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Rajkot Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false, // Required non-operational hub for validation testing
  },
];

const runSeed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Seed hubs if none exist, or refresh hubs
    const existingHubCount = await Hub.countDocuments();
    if (existingHubCount === 0) {
      await Hub.insertMany(seedHubs);
      console.log(`Seeded ${seedHubs.length} hubs (including 1 non-operational hub).`);
    } else {
      console.log(`Hubs already exist (${existingHubCount} found). Skipping hub seed.`);
    }

    // Seed one demo agent and one demo customer for easy viva demonstration
    const agentEmail = 'agent@swiftparcel.com';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      await Customer.create({
        name: 'SwiftParcel Agent',
        email: agentEmail,
        password: 'password123',
        role: 'agent',
        phone: '9876543210',
      });
      console.log('Seeded demo agent: agent@swiftparcel.com / password123');
    }

    const customerEmail = 'krish@swiftparcel.com';
    const existingCustomer = await Customer.findOne({ email: customerEmail });
    if (!existingCustomer) {
      await Customer.create({
        name: 'Krish Ardeshana',
        email: customerEmail,
        password: 'password123',
        role: 'customer',
        phone: '9876543211',
      });
      console.log('Seeded demo customer: krish@swiftparcel.com / password123');
    }

    await mongoose.disconnect();
    console.log('Seeding complete.');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

runSeed();
