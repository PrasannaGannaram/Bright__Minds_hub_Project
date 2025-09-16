import Event from '../models/Event.js';
import { Op } from 'sequelize';

export const getUpcomingEvents = async (req, res) => {
  try {
    const now = new Date();
    const events = await Event.findAll({
      where: { date: { [Op.gte]: now } },
      order: [['date', 'ASC']]
    });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch events', error: err.message });
  }
};

export const createEvent = async (req, res) => {
  try {
    const { title, description, date, organizer, type, location } = req.body;
    if (!title || !description || !date || !organizer || !type || !location) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    const event = await Event.create({ title, description, date, organizer, type, location });

    // Notify ALL users about the new event
    const { default: User } = await import('../models/User.js');
    const { default: Notification } = await import('../models/Notification.js');
    const allUsers = await User.findAll();
    for (const user of allUsers) {
      await Notification.create({
        userId: user.id,
        type: 'event',
        data: { eventId: event.id, title: event.title, date: event.date, type: event.type },
        isRead: false
      });
    }
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create event', error: err.message });
  }
};

export const deleteFirstUpcomingEvent = async (req, res) => {
  try {
    const now = new Date();
    const event = await Event.findOne({
      where: { date: { [Op.gte]: now } },
      order: [['date', 'ASC']]
    });
    if (!event) {
      return res.status(404).json({ message: 'No upcoming event found.' });
    }
    await event.destroy();
    res.json({ message: 'First upcoming event deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete event', error: err.message });
  }
};

export const deleteEventByTitleAndDate = async (req, res) => {
  try {
    const { title, date } = req.body;
    const event = await Event.findOne({ where: { title, date } });
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }
    await event.destroy();
    res.json({ message: 'Event deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete event', error: err.message });
  }
};

// Add: Delete event by ID
export const deleteEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findByPk(id);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    await event.destroy();
    res.json({ message: 'Event deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete event', error: err.message });
  }
};
