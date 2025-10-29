const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { sendWelcomeEmail } = require('../services/mailService');

const JWT_SECRET = process.env.JWT_SECRET || 'development-secret';
const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

const createToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    }
  );

exports.register = async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  const existingUser = await User.scope('withPassword').findOne({ where: { email } });
  if (existingUser) {
    return res.status(409).json({ message: 'Email is already registered.' });
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const newUser = await User.create({
    name,
    email,
    password: hashedPassword,
    role: role || 'student',
  });

  await sendWelcomeEmail(newUser.email, newUser.name);

  const token = createToken(newUser);
  const userResponse = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    role: newUser.role,
  };

  return res.status(201).json({ user: userResponse, token });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.scope('withPassword').findOne({ where: { email } });
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const token = createToken(user);
  const userResponse = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  return res.json({ user: userResponse, token });
};

exports.getProfile = async (req, res) => {
  const { user } = req;

  if (!user) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }

  const foundUser = await User.findByPk(user.id);
  if (!foundUser) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.json(foundUser);
};

exports.verifyEmail = async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({ message: 'Token is required.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return res.status(400).json({ message: 'Invalid or expired token.' });
  }

  const { id, email } = payload;

  const user = await User.findByPk(id);

  if (!user || user.email !== email) {
    return res.status(404).json({ message: 'User not found.' });
  }

  if (user.isEmailVerified) {
    return res.json({ message: 'Email is already verified.' });
  }

  user.isEmailVerified = true;
  user.emailVerifiedAt = new Date();
  await user.save();

  return res.json({ message: 'Email verified successfully.' });
};
