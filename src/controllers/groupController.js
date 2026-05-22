const { Group } = require('../models');

// GET /api/groups
exports.getGroups = async (req, res) => {
  try {
    const groups = await Group.findAll();
    res.status(200).json({ success: true, data: groups });
  } catch (error) {
    console.error('Error fetching groups:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/groups
exports.addGroup = async (req, res) => {
  try {
    const { id, name } = req.body;
    if (!id || !name) {
      return res.status(400).json({ success: false, message: 'ID Nhóm và Tên Nhóm là bắt buộc' });
    }
    
    // findOrCreate giúp không bị lỗi nếu ID nhóm đã tồn tại
    const [group, created] = await Group.findOrCreate({
      where: { id },
      defaults: { name }
    });
    
    res.status(201).json({ success: true, data: group, created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/groups/:id
exports.deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const group = await Group.findByPk(id);
    if (!group) return res.status(404).json({ success: false, message: 'Not found' });
    
    await group.destroy();
    res.status(200).json({ success: true, message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting group:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
