import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

dotenv.config();

async function seedAdmin() {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;
  const name = process.env.ADMIN_SEED_NAME || 'FoodLoop Administrator';

  if (!email || !password) {
    console.error(
      'Missing ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD in environment variables.'
    );
    process.exit(1);
  }

  await connectDatabase(env.mongoUri);

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`Admin account already exists for ${existing.email} (role: ${existing.role}).`);
    await disconnectDatabase();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'admin',
    organizationName: 'FoodLoop Platform Administration',
    city: 'Hyderabad',
    isActive: true,
  });

  console.log(`Created administrator account: ${admin.email}`);
  await disconnectDatabase();
}

seedAdmin().catch(async (err) => {
  console.error('Admin seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
