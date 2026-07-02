const app = require('./app');
const prisma = require('./src/config/prisma');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    console.log('Connecting to PostgreSQL database with Prisma...');
    await prisma.$connect();
    console.log('Database connection has been established successfully.');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`API endpoints accessible at http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    console.error('Unable to start the server:', error);
    process.exit(1);
  }
}

startServer();
