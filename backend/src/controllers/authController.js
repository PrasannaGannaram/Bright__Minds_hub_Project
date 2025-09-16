import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const register = async (req, res) => {
  try {
    const { name, grade, school, email, password, confirmPassword } = req.body;
    if (!name || !grade || !school) {
      return res.status(400).json({ message: 'Name, grade, and school are required.' });
    }
    // Email is optional, but check uniqueness if provided
    if (email) {
      const existing = await User.findOne({ where: { email } });
      if (existing) return res.status(400).json({ message: 'Email already registered.' });
    }
    // Password and confirmPassword are required
    if (!password || !confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password are required.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password do not match.' });
    }
    // Password strength validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ full_name: name, grade, school, email, password: hashedPassword });
    const token = jwt.sign({ id: user.id, name: user.full_name, grade: user.grade, school: user.school, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, name: user.full_name, grade, school, email } });
  } catch (err) {
    let errorMsg = 'Registration failed';
    if (err.name === 'SequelizeUniqueConstraintError') {
      errorMsg = 'A user with this email already exists.';
    } else if (err.name === 'SequelizeValidationError') {
      errorMsg = err.errors.map(e => e.message).join(', ');
    } else if (err.message) {
      errorMsg = err.message;
    }
    res.status(500).json({ message: errorMsg });
  }
};

export const login = async (req, res) => {
  try {
    const { email, name, grade, school, password, confirmPassword } = req.body;
    // Identify user by email (if provided) or by name+grade+school
    let user;
    if (email) {
      user = await User.findOne({ where: { email } });
      if (!user) return res.status(400).json({ message: 'Invalid credentials.' });
      // For email login, only password is required
      if (!password) {
        return res.status(400).json({ message: 'Password is required.' });
      }
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ message: 'Invalid credentials.' });
      const token = jwt.sign({ id: user.id, name: user.full_name, grade: user.grade, school: user.school, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user.id, name: user.full_name, grade: user.grade, school: user.school, email: user.email } });
    } else if (name && grade && school) {
      user = await User.findOne({ where: { full_name: name, grade, school } });
      if (!user) return res.status(400).json({ message: 'Invalid credentials.' });
      // For non-email login, require password and confirmPassword
      if (!password || !confirmPassword) {
        return res.status(400).json({ message: 'Password and confirm password are required.' });
      }
      if (password !== confirmPassword) {
        return res.status(400).json({ message: 'Password and confirm password do not match.' });
      }
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ message: 'Invalid credentials.' });
      const token = jwt.sign({ id: user.id, name: user.full_name, grade: user.grade, school: user.school, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user.id, name: user.full_name, grade: user.grade, school: user.school, email: user.email } });
    } else {
      return res.status(400).json({ message: 'Provide either email or name, grade, and school.' });
    }
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};
