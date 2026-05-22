const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Post = sequelize.define('Post', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  scheduleTime: {
    type: DataTypes.DATE,
    allowNull: true, // null means post immediately
  },
  status: {
    type: DataTypes.ENUM('Pending', 'Posted', 'Failed'),
    defaultValue: 'Pending',
  }
});

module.exports = Post;
