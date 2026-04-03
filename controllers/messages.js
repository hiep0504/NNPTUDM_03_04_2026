let messageModel = require('../schemas/messages');
let mongoose = require('mongoose');

module.exports = {
    CreateMessage: function (from, to, type, text) {
        return new messageModel({
            from: from,
            to: to,
            messageContent: {
                type: type,
                text: text
            }
        });
    },
    GetMessagesByUserPair: async function (userId1, userId2) {
        // Get all messages between two users (both directions)
        return await messageModel
            .find({
                $or: [
                    { from: userId1, to: userId2 },
                    { from: userId2, to: userId1 }
                ]
            })
            .sort({ createdAt: -1 })
            .populate('from', 'username email avatarUrl fullName')
            .populate('to', 'username email avatarUrl fullName');
    },
    GetLastMessageFromEachConversation: async function (userId) {
        // Get the latest message from each conversation
        const currentUserId = new mongoose.Types.ObjectId(userId);
        const result = await messageModel.aggregate([
            {
                $match: {
                    $or: [
                        { from: currentUserId },
                        { to: currentUserId }
                    ]
                }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $group: {
                    _id: {
                        $cond: [
                            { $eq: ["$from", currentUserId] },
                            "$to",
                            "$from"
                        ]
                    },
                    lastMessage: { $first: "$$ROOT" },
                    createdAt: { $first: "$createdAt" }
                }
            },
            {
                $sort: { createdAt: -1 }
            }
        ]);
        
        // Populate user details
        const populated = await messageModel.populate(result, {
            path: 'lastMessage.from',
            select: 'username email avatarUrl fullName'
        });
        
        return await messageModel.populate(populated, {
            path: 'lastMessage.to',
            select: 'username email avatarUrl fullName'
        });
    }
};
