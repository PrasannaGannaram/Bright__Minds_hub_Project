import Connection from '../models/Connection.js';
import User from '../models/User.js';
import { Op } from 'sequelize';

export const sendRequest = async (req, res) => {
  try {
    const { userId } = req.body;
    if (userId === req.user.id) return res.status(400).json({ message: 'Cannot connect with yourself.' });
    // Check if already connected or pending (allow new request after rejection)
    const existing = await Connection.findOne({
      where: {
        [Op.or]: [
          { requesterId: req.user.id, addresseeId: userId },
          { requesterId: userId, addresseeId: req.user.id },
        ],
        status: { [Op.in]: ['pending', 'accepted'] },
      },
      order: [['createdAt', 'DESC']]
    });
    if (existing) return res.status(400).json({ message: 'Already connected or pending.' });
    await Connection.create({ requesterId: req.user.id, addresseeId: userId });
    // Emit a notification to the addressee (person receiving the request)
    const io = req.app.get('io');
    if (io) {
      io.to(String(userId)).emit('newNotification');
    }
    res.json({ message: 'Request sent.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to send request', error: err.message });
  }
};

export const acceptRequest = async (req, res) => {
  try {
    const { id } = req.body; // connection id
    const conn = await Connection.findOne({ where: { id, addresseeId: req.user.id, status: 'pending' } });
    if (!conn) return res.status(404).json({ message: 'Request not found.' });
    conn.status = 'accepted';
    await conn.save();
    // Emit socket event to both users on acceptance
    const io = req.app.get('io');
    if (io) {
      io.to(String(conn.requesterId)).emit('connectionAccepted');
      io.to(String(conn.addresseeId)).emit('connectionAccepted');
      // Also notify the requester with a new notification for acceptance
      io.to(String(conn.requesterId)).emit('newNotification');
    }
    res.json({ message: 'Request accepted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to accept request', error: err.message });
  }
};

export const rejectRequest = async (req, res) => {
  try {
    const { id } = req.body; // connection id
    const conn = await Connection.findOne({ where: { id, addresseeId: req.user.id, status: 'pending' } });
    if (!conn) return res.status(404).json({ message: 'Request not found.' });
    conn.status = 'rejected';
    await conn.save();
    res.json({ message: 'Request rejected.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to reject request', error: err.message });
  }
};

export const getMyConnections = async (req, res) => {
  console.log('getMyConnections for user:', req.user.id);
  try {
    const connections = await Connection.findAll({
      where: {
        [Op.or]: [
          { requesterId: req.user.id },
          { addresseeId: req.user.id },
        ],
        status: 'accepted',
      },
      include: [
        { model: User, as: 'requester', attributes: ['id', 'full_name', 'grade', 'school'] },
        { model: User, as: 'addressee', attributes: ['id', 'full_name', 'grade', 'school'] },
      ],
      order: [['updatedAt', 'DESC']],
    });
    const result = connections
      .map(conn => {
        let connectionUser = conn.requesterId === req.user.id ? conn.addressee : conn.requester;
        return { id: conn.id, user: connectionUser, updatedAt: conn.updatedAt };
      })
      .filter(conn => conn.user.id !== req.user.id); // Exclude self
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch connections', error: err.message });
  }
};

export const getPendingRequests = async (req, res) => {
  try {
    const requests = await Connection.findAll({
      where: { addresseeId: req.user.id, status: 'pending' },
      include: [
        { model: User, as: 'requester', attributes: ['id', 'full_name', 'grade', 'school'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch requests', error: err.message });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    const users = await User.findAll({
      where: {
        id: { [Op.ne]: req.user.id },
        [Op.or]: [
          { full_name: { [Op.like]: `%${q}%` } },
          { school: { [Op.like]: `%${q}%` } },
        ],
      },
      attributes: ['id', 'full_name', 'grade', 'school'],
      limit: 10,
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Failed to search users', error: err.message });
  }
};
