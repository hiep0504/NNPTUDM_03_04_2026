var express = require("express");
var router = express.Router();
let { checkLogin } = require('../utils/authHandler');
let { uploadImage } = require('../utils/upload');
let messageController = require("../controllers/messages");
let messageModel = require("../schemas/messages");

// GET / - Get last message from each conversation
router.get('/', checkLogin, async function (req, res, next) {
    try {
        const userId = req.user._id;
        const conversations = await messageController.GetLastMessageFromEachConversation(userId);
        res.send(conversations);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST / - Create new message
router.post('/', checkLogin, uploadImage.single('file'), async function (req, res, next) {
    try {
        const { to, text } = req.body;
        const from = req.user._id;

        if (!to) {
            return res.status(400).send({ message: "to userID is required" });
        }

        let messageType, messageText;

        // If file is uploaded
        if (req.file) {
            messageType = "file";
            messageText = req.file.path;
        } else {
            // Text message
            if (!text) {
                return res.status(400).send({ message: "text content is required" });
            }
            messageType = "text";
            messageText = text;
        }

        const newMessage = messageController.CreateMessage(from, to, messageType, messageText);
        const savedMessage = await newMessage.save();

        // Populate user details
        const populatedMessage = await messageModel.findById(savedMessage._id)
            .populate('from', 'username email avatarUrl fullName')
            .populate('to', 'username email avatarUrl fullName');

        res.status(201).send(populatedMessage);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// GET /:userID - Get all messages with specific user
router.get('/:userID', checkLogin, async function (req, res, next) {
    try {
        const currentUserId = req.user._id;
        const targetUserId = req.params.userID;

        const messages = await messageController.GetMessagesByUserPair(currentUserId, targetUserId);
        res.send(messages);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

module.exports = router;
