const path = require('path');
const { Sequelize } = require('sequelize');

const storagePath =
  process.env.DB_PATH || path.resolve(__dirname, '..', 'database.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: storagePath,
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
});

module.exports = sequelize;
