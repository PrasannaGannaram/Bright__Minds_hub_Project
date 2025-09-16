import Message from '../models/Message.js';
import User from '../models/User.js';
import Connection from '../models/Connection.js';
import { Op } from 'sequelize';

export const getMessages = async (req, res) => {
  try {
    console.log('getMessages called by user:', req.user.id, 'for chat with:', req.params.userId);

    const { userId } = req.params; // chat partner
    // Only allow fetching messages if users are connected (accepted)
    const connection = await Connection.findOne({
      where: {
        [Op.or]: [
          { requesterId: req.user.id, addresseeId: userId },
          { requesterId: userId, addresseeId: req.user.id },
        ],
        status: 'accepted',
      },
    });
    if (!connection) {
      return res.status(403).json({ message: 'You can only view messages with your connections.' });
    }
    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { senderId: req.user.id, receiverId: userId },
          { senderId: userId, receiverId: req.user.id },
        ],
      },
      order: [['createdAt', 'ASC']],
    });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch messages', error: err.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    if (!receiverId || !content) return res.status(400).json({ message: 'Receiver and content required.' });

    // Only allow messaging if users are connected (accepted)
    const connection = await Connection.findOne({
      where: {
        [Op.or]: [
          { requesterId: req.user.id, addresseeId: receiverId },
          { requesterId: receiverId, addresseeId: req.user.id },
        ],
        status: 'accepted',
      },
    });
    if (!connection) {
      return res.status(403).json({ message: 'You can only message your connections.' });
    }

    const msg = await Message.create({ senderId: req.user.id, receiverId, content });
    // Emit real-time event to both sender and receiver
    const io = req.app.get('io');
    // Optionally, fetch sender info for display
    const sender = await User.findByPk(req.user.id, { attributes: ['id', 'full_name', 'email', 'profilePic'] });
    const messagePayload = { ...msg.toJSON(), sender };
    console.log(`Emitting newMessage to receiverId ${receiverId} and senderId ${req.user.id}`);
    console.log('Message payload:', messagePayload);
    io.to(String(receiverId)).emit('newMessage', messagePayload);
    io.to(String(req.user.id)).emit('newMessage', messagePayload);
    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ message: 'Failed to send message', error: err.message });
  }
};
