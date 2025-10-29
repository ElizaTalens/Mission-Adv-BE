const sequelize = require('../config/db');
const defineCourse = require('./course');
const defineUser = require('./user');

const Course = defineCourse(sequelize);
const User = defineUser(sequelize);

const initDB = async () => {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
};

module.exports = {
  sequelize,
  initDB,
  Course,
  User,
};
