import Event from './src/models/Event.js';
import { sequelize } from './config/db.js';

async function cleanupInvalidEvents() {
  try {
    await sequelize.authenticate();
    const deleted = await Event.destroy({
      where: {
        [sequelize.Sequelize.Op.or]: [
          { title: null },
          { title: '' },
          { description: null },
          { description: '' },
          { date: null },
          { organizer: null },
          { organizer: '' },
          { location: null },
          { location: '' },
          { type: null },
          { type: '' },
        ]
      }
    });
    console.log(`Deleted ${deleted} invalid events.`);
    process.exit(0);
  } catch (err) {
    console.error('Error cleaning up events:', err);
    process.exit(1);
  }
}

cleanupInvalidEvents();
