import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import User from './models/User.js';
import Category from './models/Category.js';
import connectDB from './config/db.js';

const seed = async () => {
  await connectDB();

  console.log('Seeding database...');

  await User.deleteMany({});
  await Category.deleteMany({});

  await User.create([
    {
      name: 'Admin User',
      email: 'admin@auction.com',
      password: 'Admin@123',
      role: 'admin',
      isVerified: true,
    },
    {
      name: 'John Seller',
      email: 'seller@auction.com',
      password: 'Seller@123',
      role: 'seller',
      isVerified: true,
      phone: '+1234567890',
    },
    {
      name: 'Jane Buyer',
      email: 'buyer@auction.com',
      password: 'Buyer@123',
      role: 'buyer',
      isVerified: true,
      phone: '+0987654321',
    },
  ]);

  await Category.create([
    { name: 'Electronics', description: 'Phones, laptops, gadgets' },
    { name: 'Art & Collectibles', description: 'Paintings, antiques, rare items' },
    { name: 'Vehicles', description: 'Cars, motorcycles, boats' },
    { name: 'Fashion', description: 'Clothing, accessories, watches' },
    { name: 'Home & Garden', description: 'Furniture, decor, appliances' },
    { name: 'Sports', description: 'Equipment, memorabilia, tickets' },
    { name: 'Jewelry', description: 'Rings, necklaces, precious stones' },
    { name: 'Books & Media', description: 'Books, vinyl, comics' },
  ]);

  console.log('Seed completed!');
  console.log('Admin: admin@auction.com / Admin@123');
  console.log('Seller: seller@auction.com / Seller@123');
  console.log('Buyer: buyer@auction.com / Buyer@123');

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
