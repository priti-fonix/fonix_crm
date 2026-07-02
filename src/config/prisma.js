const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
require('dotenv').config();

// Create a database connection pool using 'pg'
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Wrap the pool with the PrismaPg driver adapter
const adapter = new PrismaPg(pool);

// Initialize the Prisma Client instance with the driver adapter
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
