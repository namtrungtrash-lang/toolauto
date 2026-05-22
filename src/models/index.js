const sequelize = require('../config/database');
const Account = require('./Account');
const Group = require('./Group');
const Post = require('./Post');

// Define relationships if necessary
// e.g., an Account can have many Posts
Account.hasMany(Post);
Post.belongsTo(Account);

// A Post can belong to a Group
Group.hasMany(Post);
Post.belongsTo(Group);

module.exports = {
  sequelize,
  Account,
  Group,
  Post
};
