const { Post } = require('../models');
const facebookService = require('../services/facebookService');

// POST /api/posts
exports.addPost = async (req, res) => {
  try {
    const { content, scheduleTime, AccountId, GroupId } = req.body;
    
    if (!content || !AccountId || !GroupId) {
      return res.status(400).json({ success: false, message: 'Content, AccountId, and GroupId are required' });
    }

    const { Group } = require('../models');
    // Đảm bảo Group đã tồn tại trong DB trước khi tạo Post để tránh lỗi Foreign Key Constraint
    await Group.findOrCreate({
      where: { id: GroupId },
      defaults: { name: `Group ${GroupId}` }
    });

    // 1. Tạo bản ghi Post trạng thái Pending
    const newPost = await Post.create({
      content,
      scheduleTime: scheduleTime || null,
      AccountId,
      GroupId,
      status: 'Pending'
    });

    // 2. Nếu không có lịch hẹn giờ -> Đăng ngay lập tức
    if (!scheduleTime) {
      // Đổi thành headless: false để bật UI trình duyệt giúp dễ dàng debug xem FB đang hiển thị gì
      const result = await facebookService.postToGroup(AccountId, GroupId, content, false);
      
      if (result.success) {
        await newPost.update({ status: 'Posted' });
        return res.status(200).json({ success: true, message: 'Đăng bài ngay lập tức thành công!', data: newPost, postLink: result.postLink });
      } else {
        await newPost.update({ status: 'Failed' });
        return res.status(500).json({ success: false, message: result.message, data: newPost });
      }
    }

    // 3. Nếu có lịch hẹn giờ -> Chỉ lưu vào DB
    res.status(201).json({ success: true, message: 'Đã lên lịch bài đăng', data: newPost });
  } catch (error) {
    console.error('Error adding post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
