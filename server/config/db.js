const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let mongodInstance = null;

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    // 1. Attempt connection if an external MongoDB URI is provided
    if (mongoUri && process.env.USE_MEMORY_DB !== 'true') {
      try {
        const conn = await mongoose.connect(mongoUri, {
          serverSelectionTimeoutMS: 15000
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn;
      } catch (err) {
        console.error(`Could not connect to external MongoDB: ${err.message}`);
        if (process.env.NODE_ENV === 'production') {
          throw err;
        }
        console.log('Falling back to local persistent database engine...');
      }
    }

    // 2. Persistent local database engine on disk (development / local fallback)
    let MongoMemoryServer;
    try {
      ({ MongoMemoryServer } = require('mongodb-memory-server'));
    } catch {
      throw new Error(
        'MONGO_URI is required in production (or install devDependencies for local fallback).'
      );
    }
    const dbPath = path.join(__dirname, '..', 'data', 'db');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }

    mongodInstance = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger'
      }
    });

    const uri = mongodInstance.getUri();
    const conn = await mongoose.connect(uri);
    console.log(`Connected to Local Persistent Database: ${uri}`);
    return conn;
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    if (mongodInstance) {
      await mongodInstance.stop();
    }
  } catch (error) {
    console.error('Error disconnecting MongoDB:', error);
  }
};

module.exports = {
  connectDB,
  disconnectDB
};
