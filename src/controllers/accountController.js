const { Account } = require('../models');

// GET /api/accounts
exports.getAccounts = async (req, res) => {
  try {
    const accounts = await Account.findAll();
    res.status(200).json({ success: true, data: accounts });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/accounts
exports.addAccount = async (req, res) => {
  try {
    const { name, cookie } = req.body;
    
    if (!cookie) {
      return res.status(400).json({ success: false, message: 'Cookie is required' });
    }

    const newAccount = await Account.create({
      name: name || 'Unnamed Account',
      cookie,
      status: 'Live'
    });

    res.status(201).json({ success: true, data: newAccount });
  } catch (error) {
    console.error('Error adding account:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const facebookService = require('../services/facebookService');

// POST /api/accounts/test-login
exports.testLogin = async (req, res) => {
  try {
    const { cookie } = req.body;
    if (!cookie) {
      return res.status(400).json({ success: false, message: 'Cookie string is required' });
    }

    const result = await facebookService.testAccountLogin(cookie);
    
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(401).json(result);
    }
  } catch (error) {
    console.error('Error in testLogin:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/accounts/:id
exports.deleteAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const account = await Account.findByPk(id);
    if (!account) return res.status(404).json({ success: false, message: 'Not found' });
    
    await account.destroy();
    res.status(200).json({ success: true, message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
