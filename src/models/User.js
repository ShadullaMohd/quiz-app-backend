const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  password: {
    type: DataTypes.STRING,
    allowNull: true // Null if utilizing only valid firebase auth
  },
  phone: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: true
  },
  firebaseUid: {
    type: DataTypes.STRING,
    allowNull: true, // Made nullable for custom auth
    unique: true
  },
  otp: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  coins: {
    type: DataTypes.INTEGER,
    defaultValue: 100
  },
  wins: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  losses: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  timestamps: true,
});

module.exports = User;
