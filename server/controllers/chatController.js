const ChatMessage = require('../models/ChatMessage');

// @desc    Get recent chat messages
// @route   GET /api/chat
// @access  Public
const getMessages = async (req, res, next) => {
  try {
    const messages = await ChatMessage.find({})
      .sort({ createdAt: -1 })
      .limit(60)
      .populate('sender', 'name avatarUrl bio');

    // Return in chronological order
    return res.json(messages.reverse());
  } catch (error) {
    next(error);
  }
};

// @desc    Send a new chat message
// @route   POST /api/chat
// @access  Private
const sendMessage = async (req, res, next) => {
  try {
    const { content, codeSnippet } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty' });
    }

    const message = await ChatMessage.create({
      sender: req.user._id,
      content: content.trim(),
      codeSnippet: codeSnippet && codeSnippet.code ? codeSnippet : undefined
    });

    const populatedMessage = await ChatMessage.findById(message._id).populate(
      'sender',
      'name avatarUrl bio'
    );

    // Broadcast in real-time to all connected developers in the lounge
    if (req.io) {
      req.io.emit('chat:message', populatedMessage);
    }

    return res.status(201).json(populatedMessage);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMessages,
  sendMessage
};
