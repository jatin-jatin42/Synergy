import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Message from '../models/Message.model';
import Team from '../models/Team.model';
import User from '../models/User.model';
import { 
  notifyPrivateMessage, 
  notifyTeamMessage 
} from '../utils/notificationEngine';


// ========================
// INDIVIDUAL MESSAGE (1:1)
// ========================



// Send 1:1 message
export const sendIndividualMessage = async (req: Request, res: Response) => {
  try {
    const { recipientId } = req.params;
    const { message } = req.body;
    const { id: senderId } = req.user as any;



    // Validation
    if (!message?.trim()) {
      return res.status(400).json({ msg: 'Message is required' });
    }



    if (!recipientId) {
      return res.status(400).json({ msg: 'Recipient ID is required' });
    }



    if (recipientId === senderId) {
      return res.status(400).json({ msg: 'Cannot message yourself' });
    }



    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ msg: 'Recipient not found' });
    }



    // Create conversation ID (sorted to ensure same ID for both directions)
    const conversationId = [senderId, recipientId].sort().join('_');



    // Create and save message
    const newMessage = new Message({
      senderId,
      recipientId,
      messageType: 'individual',
      conversationId,
      message: message.trim(),
    });



    await newMessage.save();
    await newMessage.populate('senderId', 'id _id name email role');

    // ✅ NOTIFY RECIPIENT ABOUT PRIVATE MESSAGE
    const sender = await User.findById(senderId).select('name');
    if (sender) {
      const preview = message.substring(0, 50);
      await notifyPrivateMessage(
        senderId,
        sender.name,
        recipientId,
        preview
      );
    }



    console.log('✅ Individual message saved:', newMessage);



    res.json({
      msg: 'Message sent successfully',
      message: newMessage,
    });
  } catch (err) {
    console.error('❌ Error sending message:', err);
    res.status(500).json({
      error: 'Failed to send message',
      message: (err as Error).message,
    });
  }
};



// Get individual conversation messages
export const getIndividualMessages = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { id: currentUserId } = req.user as any;
    const { page = 1, limit = 50 } = req.query;



    if (!userId) {
      return res.status(400).json({ msg: 'User ID is required' });
    }



    // Create conversation ID
    const conversationId = [currentUserId, userId].sort().join('_');



    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(100, parseInt(limit as string) || 50);
    const skip = (pageNum - 1) * limitNum;



    // Get total messages
    const totalMessages = await Message.countDocuments({
      messageType: 'individual',
      conversationId,
    });



    // Get messages
    const messages = await Message.find({
      messageType: 'individual',
      conversationId,
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('senderId', 'id _id name email role')
      .lean();



    // Reverse for display (oldest first)
    messages.reverse();



    // Mark as read
    await Message.updateMany(
      {
        messageType: 'individual',
        conversationId,
        recipientId: new mongoose.Types.ObjectId(currentUserId),
        isRead: false,
      },
      {
        $set: { isRead: true, readAt: new Date() },
      }
    );



    res.json({
      messages,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalMessages,
        pages: Math.ceil(totalMessages / limitNum),
      },
    });
  } catch (err) {
    console.error('❌ Error fetching messages:', err);
    res.status(500).json({
      error: 'Failed to fetch messages',
      message: (err as Error).message,
    });
  }
};



// Get all individual conversations
export const getIndividualConversations = async (
  req: Request,
  res: Response
) => {
  try {
    const { id: currentUserId } = req.user as any;



    const currentUserObjId = new mongoose.Types.ObjectId(currentUserId);



    // Get all messages where user is sender or recipient
    const messages = await Message.aggregate([
      {
        $match: {
          messageType: 'individual',
          $or: [
            { senderId: currentUserObjId },
            { recipientId: currentUserObjId },
          ],
        },
      },
      // Get latest message for each conversation
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: '$conversationId',
          lastMessage: { $first: '$message' },
          lastMessageTime: { $first: '$createdAt' },
          senderId: { $first: '$senderId' },
          recipientId: { $first: '$recipientId' },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$recipientId', currentUserObjId] },
                    { $eq: ['$isRead', false] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $sort: { lastMessageTime: -1 },
      },
      // Lookup user details
      {
        $lookup: {
          from: 'users',
          let: {
            otherUserId: {
              $cond: [
                { $eq: ['$senderId', currentUserObjId] },
                '$recipientId',
                '$senderId',
              ],
            },
          },
          pipeline: [
            { $match: { $expr: { $eq: ['$_id', '$$otherUserId'] } } },
            { $project: { _id: 1, name: 1, email: 1, role: 1 } },
          ],
          as: 'otherUser',
        },
      },
      {
        $unwind: '$otherUser',
      },
      {
        $project: {
          _id: 1,
          lastMessage: 1,
          lastMessageTime: 1,
          unreadCount: 1,
          otherUserId: '$otherUser._id',
          otherUser: '$otherUser',
        },
      },
    ]);



    console.log('✅ Individual conversations fetched:', messages.length);



    res.json({
      conversations: messages,
      total: messages.length,
    });
  } catch (err) {
    console.error('❌ Error fetching conversations:', err);
    res.status(500).json({
      error: 'Failed to fetch conversations',
      message: (err as Error).message,
    });
  }
};



// ========================
// TEAM MESSAGE
// ========================



// Send team message
export const sendTeamMessage = async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const { message } = req.body;
    const { id: senderId } = req.user as any;



    if (!message?.trim()) {
      return res.status(400).json({ msg: 'Message is required' });
    }



    if (!teamId) {
      return res.status(400).json({ msg: 'Team ID is required' });
    }



    // Check if team exists
    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ msg: 'Team not found' });
    }



    // ✅ FIXED: Check if user is member of team OR is the manager/creator
    const isMember =
      team.members.some(
        (member: any) =>
          member._id?.toString() === senderId || member.toString() === senderId
      ) ||
      team.managerId?.toString() === senderId ||
      team.createdBy?.toString() === senderId;



    if (!isMember) {
      console.log(`❌ User ${senderId} is not a member of team ${teamId}`);
      return res.status(403).json({ msg: 'You are not a member of this team' });
    }



    console.log(`✅ User ${senderId} is authorized to send messages in team ${teamId}`);



    // Create and save team message
    const newMessage = new Message({
      senderId,
      teamId,
      messageType: 'team',
      message: message.trim(),
    });



    await newMessage.save();
    await newMessage.populate('senderId', 'id _id name email role');

    // ✅ NOTIFY TEAM MEMBERS ABOUT NEW MESSAGE
    const sender = await User.findById(senderId).select('name');
    if (sender) {
      const preview = message.substring(0, 50);
      await notifyTeamMessage(
        teamId,
        senderId,
        sender.name,
        preview
      );
    }



    console.log('✅ Team message saved:', newMessage);



    res.json({
      msg: 'Message sent successfully',
      message: newMessage,
    });
  } catch (err) {
    console.error('❌ Error sending team message:', err);
    res.status(500).json({
      error: 'Failed to send message',
      message: (err as Error).message,
    });
  }
};



// Get team messages
export const getTeamMessages = async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const { id: currentUserId } = req.user as any;
    const { page = 1, limit = 50 } = req.query;



    if (!teamId) {
      return res.status(400).json({ msg: 'Team ID is required' });
    }



    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(100, parseInt(limit as string) || 50);



    // Verify team exists and user is member
    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ msg: 'Team not found' });
    }



    // ✅ FIXED: Check membership including manager/creator
    const isMember =
      team.members.some(
        (member: any) =>
          member._id?.toString() === currentUserId || member.toString() === currentUserId
      ) ||
      team.managerId?.toString() === currentUserId ||
      team.createdBy?.toString() === currentUserId;



    if (!isMember) {
      return res.status(403).json({ msg: 'You are not a member of this team' });
    }



    const skip = (pageNum - 1) * limitNum;
    const totalMessages = await Message.countDocuments({
      messageType: 'team',
      teamId,
    });



    // Get messages
    const messages = await Message.find({ messageType: 'team', teamId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('senderId', 'id _id name email role')
      .lean();



    messages.reverse();



    // Mark as read for current user
    await Message.updateMany(
      {
        messageType: 'team',
        teamId,
        _id: { $in: messages.map((m: any) => m._id) },
      },
      {
        $addToSet: {
          readBy: {
            userId: new mongoose.Types.ObjectId(currentUserId),
            readAt: new Date(),
          },
        },
      }
    );



    res.json({
      messages,
      team: {
        _id: team._id,
        name: team.name,
        description: team.description || '',
        membersCount: team.members.length,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalMessages,
        pages: Math.ceil(totalMessages / limitNum),
      },
    });
  } catch (err) {
    console.error('❌ Error fetching team messages:', err);
    res.status(500).json({
      error: 'Failed to fetch messages',
      message: (err as Error).message,
    });
  }
};



// Get team conversations for current user
export const getTeamConversations = async (req: Request, res: Response) => {
  try {
    const { id: currentUserId } = req.user as any;



    // Find teams where user is a member, manager, or creator
    const teams = await Team.find({
      $or: [
        { members: currentUserId },
        { managerId: currentUserId },
        { createdBy: currentUserId },
      ],
    })
      .populate('members', 'id _id name email role')
      .sort({ createdAt: -1 });



    if (!teams || teams.length === 0) {
      console.log('⚠️ No teams found for user:', currentUserId);
      return res.json({
        conversations: [],
        total: 0,
      });
    }



    // For each team, get the last message
    const teamsWithMessages = await Promise.all(
      teams.map(async (team) => {
        const lastMessage = await Message.findOne({
          messageType: 'team',
          teamId: team._id,
        })
          .sort({ createdAt: -1 })
          .lean();


        return {
          _id: team._id,
          name: team.name,
          description: team.description || '',
          membersCount: team.members?.length || 0,
          lastMessage: lastMessage?.message || 'No messages yet',
          lastMessageTime: lastMessage?.createdAt || team.createdAt,
        };
      })
    );




    console.log('✅ Team conversations fetched:', teamsWithMessages.length);



    res.json({
      conversations: teamsWithMessages,
      total: teamsWithMessages.length,
    });
  } catch (err) {
    console.error('❌ Error fetching team conversations:', err);
    res.status(500).json({
      error: 'Failed to fetch conversations',
      message: (err as Error).message,
    });
  }
};



// Clear/Delete conversation
export const clearConversation = async (req: Request, res: Response) => {
  try {
    const { conversationType, conversationId } = req.body;



    if (!conversationType || !conversationId) {
      return res.status(400).json({
        msg: 'conversationType and conversationId are required',
      });
    }



    if (conversationType === 'individual') {
      const result = await Message.deleteMany({
        messageType: 'individual',
        conversationId,
      });



      return res.json({
        msg: 'Conversation cleared',
        deletedCount: result.deletedCount,
      });
    } else if (conversationType === 'team') {
      const result = await Message.deleteMany({
        messageType: 'team',
        teamId: conversationId,
      });



      return res.json({
        msg: 'Team conversation cleared',
        deletedCount: result.deletedCount,
      });
    } else {
      return res.status(400).json({ msg: 'Invalid conversation type' });
    }
  } catch (err) {
    console.error('❌ Error clearing conversation:', err);
    res.status(500).json({
      error: 'Failed to clear conversation',
      message: (err as Error).message,
    });
  }
};