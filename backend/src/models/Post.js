import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/db.js';
import User from './User.js';

const Post = sequelize.define('Post', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  mediaUrl: { type: DataTypes.STRING, allowNull: true },
  projectLink: { type: DataTypes.STRING, allowNull: true },
}, { timestamps: true });

Post.belongsTo(User, { foreignKey: 'userId', as: 'author' });
User.hasMany(Post, { foreignKey: 'userId' });

export default Post;
