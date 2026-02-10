const { Sequelize } = require('sequelize');
require('dotenv').config();

// Use DATABASE_URL or individual params. 
// For now, we'll assume a connection string for simplicity like Mongo.
const sequelize = new Sequelize(process.env.DATABASE_URL || 'postgres://user:pass@localhost:5432/quizapp', {
  dialect: 'postgres',
  logging: false, // Set to console.log to see SQL queries
  dialectOptions: {
    ssl: process.env.DB_SSL === 'true' ? {
      require: true,
      rejectUnauthorized: false
    } : false
  }
});

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL Connected via Sequelize');
    
    // Sync models (Safe for dev, use migrations for prod)
    await sequelize.sync({ alter: true }); 
    console.log('Database Synced');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };
