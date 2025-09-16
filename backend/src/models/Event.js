import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/db.js';

const Event = sequelize.define('Event', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  date: { type: DataTypes.DATE, allowNull: false },
  organizer: { type: DataTypes.STRING, allowNull: false },
  location: { type: DataTypes.STRING, allowNull: false },
  type: { type: DataTypes.ENUM('workshop', 'seminar', 'competition'), allowNull: false },
}, { timestamps: true });

export default Event;
