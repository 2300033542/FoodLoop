import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Donation } from '../models/Donation.js';
import { DonationRequest } from '../models/DonationRequest.js';
import { Delivery } from '../models/Delivery.js';
import { Notification } from '../models/Notification.js';

dotenv.config();

async function seedDemo() {
  if (env.isProduction) {
    console.error('Demo seeding is disabled in production.');
    process.exit(1);
  }

  await connectDatabase(env.mongoUri);

  const demoPassword = process.env.DEMO_SEED_PASSWORD || 'FoodLoopDemo123!';
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const demoUsers = [
    {
      name: 'Green Hearth Kitchen (Sample)',
      email: 'donor@foodloop.demo',
      role: 'donor',
      organizationName: 'Green Hearth Kitchen',
      phone: '+91-90000-11111',
      address: '14 Jubilee Hills Road, Hyderabad',
      city: 'Hyderabad',
    },
    {
      name: 'Hope Harvest NGO (Sample)',
      email: 'ngo@foodloop.demo',
      role: 'ngo',
      organizationName: 'Hope Harvest Foundation',
      phone: '+91-90000-22222',
      address: '88 Banjara Hills Lane, Hyderabad',
      city: 'Hyderabad',
    },
    {
      name: 'Arjun Verma (Sample Volunteer)',
      email: 'volunteer@foodloop.demo',
      role: 'volunteer',
      organizationName: 'Community Riders',
      phone: '+91-90000-33333',
      address: '22 Madhapur Main Rd, Hyderabad',
      city: 'Hyderabad',
    },
  ];

  const userMap = {};
  for (const u of demoUsers) {
    let doc = await User.findOne({ email: u.email });
    if (!doc) {
      doc = await User.create({ ...u, passwordHash });
    }
    userMap[u.role] = doc;
  }

  const existingDonations = await Donation.countDocuments();
  if (existingDonations === 0) {
    const now = Date.now();
    const hours = (h) => new Date(now + h * 60 * 60 * 1000);

    const sampleDonations = await Donation.create([
      {
        donor: userMap.donor._id,
        foodName: '[Sample] Vegetable Biryani Trays',
        category: 'cooked_meals',
        description: 'Freshly prepared surplus buffet trays from lunch service, sealed in food-grade containers.',
        quantity: 25,
        quantityUnit: 'portions',
        preparationTime: hours(-1),
        collectionDeadline: hours(6),
        pickupArea: 'Jubilee Hills, Hyderabad',
        pickupAddress: '14 Jubilee Hills Road, Service Gate B, Hyderabad',
        pickupInstructions: 'Ask for Kitchen Manager at Service Gate B.',
        coordinates: { lat: 17.4326, lng: 78.4071 },
        storageInfo: 'hot_hold',
        allergenStatus: 'known',
        allergens: ['Tree Nuts (Cashew)', 'Dairy (Ghee)'],
        contactName: 'Ramesh Rao',
        contactPhone: '+91-90000-11111',
        safetyDeclarationAccepted: true,
        status: 'Available',
      },
      {
        donor: userMap.donor._id,
        foodName: '[Sample] Whole Wheat Bakery Loaves',
        category: 'bakery',
        description: 'Unsold morning-baked whole wheat bread loaves packed in clean paper sleeves.',
        quantity: 18,
        quantityUnit: 'packs',
        preparationTime: hours(-3),
        collectionDeadline: hours(10),
        pickupArea: 'Banjara Hills, Hyderabad',
        pickupAddress: '45 Road No. 12, Banjara Hills, Hyderabad',
        pickupInstructions: 'Collect from bakery counter.',
        coordinates: { lat: 17.4156, lng: 78.4347 },
        storageInfo: 'room_temp',
        allergenStatus: 'known',
        allergens: ['Gluten', 'Wheat'],
        contactName: 'Ramesh Rao',
        contactPhone: '+91-90000-11111',
        safetyDeclarationAccepted: true,
        status: 'Available',
      },
      {
        donor: userMap.donor._id,
        foodName: '[Sample] Fresh Seasonal Vegetables Crate',
        category: 'fresh_produce',
        description: 'Surplus tomatoes, carrots, and spinach stored in a chilled pantry.',
        quantity: 12,
        quantityUnit: 'kg',
        preparationTime: hours(-5),
        collectionDeadline: hours(18),
        pickupArea: 'Madhapur, Hyderabad',
        pickupAddress: '90 HiTech City Road, Madhapur, Hyderabad',
        pickupInstructions: 'Bring crates if available.',
        coordinates: { lat: 17.4486, lng: 78.3908 },
        storageInfo: 'refrigerated',
        allergenStatus: 'none_declared',
        allergens: [],
        contactName: 'Ramesh Rao',
        contactPhone: '+91-90000-11111',
        safetyDeclarationAccepted: true,
        status: 'Completed',
        reservedForNgo: userMap.ngo._id,
        assignedVolunteer: userMap.volunteer._id,
      },
    ]);

    const completedDonation = sampleDonations[2];
    const completedReq = await DonationRequest.create({
      donation: completedDonation._id,
      ngo: userMap.ngo._id,
      requestedQuantity: 12,
      message: 'Sample completed request for community kitchen.',
      status: 'Approved',
      reviewedBy: userMap.donor._id,
      reviewedAt: hours(-4),
    });

    completedDonation.approvedRequest = completedReq._id;
    await completedDonation.save();

    await Delivery.create({
      donation: completedDonation._id,
      request: completedReq._id,
      donor: userMap.donor._id,
      ngo: userMap.ngo._id,
      volunteer: userMap.volunteer._id,
      status: 'Completed',
      assignedAt: hours(-3.5),
      collectedAt: hours(-3),
      deliveredAt: hours(-2),
      completedAt: hours(-1.5),
      notes: 'Sample completed delivery.',
    });

    await Notification.create({
      recipient: userMap.ngo._id,
      type: 'DELIVERY_COMPLETED',
      title: 'Sample completed delivery',
      message: 'Your sample vegetable crate delivery was marked Completed.',
      relatedDonation: completedDonation._id,
    });
  }

  console.log('Sample demo users and listings seeded successfully.');
  console.log('Demo accounts: donor@foodloop.demo / ngo@foodloop.demo / volunteer@foodloop.demo');
  await disconnectDatabase();
}

seedDemo().catch(async (err) => {
  console.error('Demo seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
