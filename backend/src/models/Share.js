import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/db.js';
import User from './User.js';
import Post from './Post.js';

const Share = sequelize.define('Share', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  postId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: true });

Share.belongsTo(User, { foreignKey: 'userId', as: 'sharer' });
Share.belongsTo(Post, { foreignKey: 'postId' });
Post.hasMany(Share, { foreignKey: 'postId' });
User.hasMany(Share, { foreignKey: 'userId' });

export default Share;
