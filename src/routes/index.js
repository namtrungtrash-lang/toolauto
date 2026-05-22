const express = require('express');
const router = express.Router();
const accountRoutes = require('./accountRoutes');
const postRoutes = require('./postRoutes');
const groupRoutes = require('./groupRoutes');

router.use('/accounts', accountRoutes);
router.use('/posts', postRoutes);
router.use('/groups', groupRoutes);

module.exports = router;
