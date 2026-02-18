/**
 * @file seedAdmin.js
 * @description Seed the Super Admin user into MongoDB and set wallet from Hardhat account #0.
 *
 * Usage: cd backend && node scripts/seedAdmin.js
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const mongoose = require('mongoose');
const User = require('../models/User');
const Property = require('../models/Property');
const env = require('../config/env');
const blockchainService = require('../services/blockchainService');

async function seed() {
  await mongoose.connect(env.MONGO_URI);
  console.log('Connected to MongoDB');

  blockchainService.init();

  // ---- Super Admin ----
  let admin = await User.findOne({ email: env.SUPER_ADMIN_EMAIL });
  if (!admin) {
    admin = await User.create({
      email: env.SUPER_ADMIN_EMAIL,
      password: env.SUPER_ADMIN_PASSWORD,
      name: env.SUPER_ADMIN_NAME,
      role: 'superadmin',
      walletAddress: '', // will be set below
      walletIndex: 0,
    });
    console.log('Super Admin created:', admin.email);
  } else {
    console.log('Super Admin already exists:', admin.email);
  }

  // Set wallet from Hardhat account #0 (deployer = admin)
  try {
    const signer = await blockchainService.getSignerByIndex(0);
    const address = signer.address || (await signer.getAddress());
    admin.walletAddress = address;
    admin.walletIndex = 0;
    await admin.save();
    console.log('Super Admin wallet:', address);
  } catch (err) {
    console.warn('Could not set wallet (is Hardhat node running?):', err.message);
  }

  // ---- Demo Registrar ----
  let registrar = await User.findOne({ email: 'registrar@gov.in' });
  if (!registrar) {
    try {
      const walletIndex = 1;
      const signer = await blockchainService.getSignerByIndex(walletIndex);
      const walletAddress = signer.address || (await signer.getAddress());

      registrar = await User.create({
        email: 'registrar@gov.in',
        password: 'Registrar@123',
        name: 'Demo Registrar',
        role: 'registrar',
        walletAddress,
        walletIndex,
      });

      // Grant on-chain role
      await blockchainService.addRegistrar(walletAddress);
      console.log('Demo Registrar created & granted on-chain role:', registrar.email);
    } catch (err) {
      console.warn('Could not create demo registrar:', err.message);
    }
  } else {
    console.log('Demo Registrar already exists:', registrar.email);
  }

  // ---- Demo Citizen ----
  let citizen = await User.findOne({ email: 'citizen@example.com' });
  if (!citizen) {
    try {
      const walletIndex = 2;
      const signer = await blockchainService.getSignerByIndex(walletIndex);
      const walletAddress = signer.address || (await signer.getAddress());

      citizen = await User.create({
        email: 'citizen@example.com',
        password: 'Citizen@123',
        name: 'Demo Citizen',
        role: 'citizen',
        walletAddress,
        walletIndex,
      });
      console.log('Demo Citizen created:', citizen.email);
    } catch (err) {
      console.warn('Could not create demo citizen:', err.message);
    }
  } else {
    console.log('Demo Citizen already exists:', citizen.email);
  }

  // Set next wallet index past reserved
  blockchainService.setNextWalletIndex(3);

  // ---- Sample Properties (100 demo parcels) ----
  const existingCount = await Property.countDocuments();
  if (existingCount === 0 && registrar && citizen) {
    console.log('Seeding 100 demo properties...');
    const states = ['Maharashtra', 'Karnataka', 'Tamil Nadu', 'Delhi', 'Gujarat'];
    const districts = ['Pune', 'Mumbai', 'Bangalore', 'Chennai', 'Ahmedabad'];
    const locations = ['Sector 1', 'Sector 2', 'Block A', 'Block B', 'Main Road'];

    for (let i = 1; i <= 100; i++) {
      const parcelId = `DEMO-${String(i).padStart(5, '0')}`;
      const stateIdx = (i - 1) % states.length;
      const docHash = require('crypto').createHash('sha256').update(parcelId).digest('hex');

      try {
        // Create on-chain (only first 10 to keep seed fast)
        let txHash = '';
        let blockNumber = 0;
        if (i <= 10) {
          const result = await blockchainService.createProperty(
            parcelId,
            citizen.walletAddress,
            docHash,
            registrar.walletIndex
          );
          txHash = result.txHash;
          blockNumber = result.blockNumber;
        }

        await Property.create({
          parcelId,
          ownerEmail: citizen.email,
          ownerWallet: citizen.walletAddress,
          area: `${100 + i * 10} sq.m`,
          location: locations[i % locations.length],
          district: districts[stateIdx],
          state: states[stateIdx],
          docHash,
          txHash,
          blockNumber,
          createdBy: registrar.email,
        });
      } catch (err) {
        // Skip duplicates
        if (!err.message.includes('duplicate')) {
          console.warn(`Failed to seed ${parcelId}:`, err.message);
        }
      }
    }
    console.log('Seeded 100 demo properties');
  }

  console.log('\n✅ Seed complete!');
  console.log('Credentials:');
  console.log(`  Super Admin: ${env.SUPER_ADMIN_EMAIL} / ${env.SUPER_ADMIN_PASSWORD}`);
  console.log('  Registrar:   registrar@gov.in / Registrar@123');
  console.log('  Citizen:     citizen@example.com / Citizen@123\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
