const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');

router.get('/', groupController.getGroups);
router.post('/', groupController.addGroup);
router.delete('/:id', groupController.deleteGroup);

module.exports = router;
