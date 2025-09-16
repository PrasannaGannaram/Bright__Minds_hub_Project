import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/db.js';
import User from './User.js';

const Connection = sequelize.define('Connection', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  requesterId: { type: DataTypes.CHAR(36), allowNull: false },
  addresseeId: { type: DataTypes.CHAR(36), allowNull: false },
  status: { type: DataTypes.ENUM('pending', 'accepted', 'rejected'), defaultValue: 'pending' },
}, { timestamps: true });

// Add associations for requester and addressee
Connection.belongsTo(User, { as: 'requester', foreignKey: 'requesterId' });
Connection.belongsTo(User, { as: 'addressee', foreignKey: 'addresseeId' });
User.hasMany(Connection, { as: 'requestsMade', foreignKey: 'requesterId' });
User.hasMany(Connection, { as: 'requestsReceived', foreignKey: 'addresseeId' });

export default Connection;
