import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/db.js';
import User from './User.js';
import Post from './Post.js';

const Like = sequelize.define('Like', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.CHAR(36), allowNull: false },
  postId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: true });


Like.belongsTo(Post, { foreignKey: 'postId' });
Post.hasMany(Like, { foreignKey: 'postId' });

Like.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Like, { foreignKey: 'userId' });

export default Like;
