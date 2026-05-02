import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // For 1:1 messages
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // For team messages
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },

    // Type indicator: 'individual' or 'team'
    messageType: {
      type: String,
      enum: ['individual', 'team'],
      required: true,
      index: true,
    },

    // For 1:1 conversations: created from sorted senderId+recipientId
    conversationId: {
      type: String,
      sparse: true, // Allow null for team messages
      index: true,
    },

    message: {
      type: String,
      required: true,
    },

    // For 1:1 messages
    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },

    // For team messages: track who read it
    readBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        readAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Indexes for 1:1 messaging performance
MessageSchema.index({ conversationId: 1, createdAt: -1 }); // Get messages for 1:1 conversation, sorted by time
MessageSchema.index({ recipientId: 1, isRead: 1 }); // Get unread messages for a user
MessageSchema.index({ senderId: 1, recipientId: 1 }); // Find conversations between two users

// Indexes for team messaging performance
MessageSchema.index({ teamId: 1, createdAt: -1 }); // Get messages for team, sorted by time
MessageSchema.index({ messageType: 1, teamId: 1 }); // Query team messages
MessageSchema.index({ messageType: 1, senderId: 1 }); // Find sender's messages by type

// Composite index for efficient filtering
MessageSchema.index({ senderId: 1, messageType: 1, createdAt: -1 });

const Message = mongoose.model('Message', MessageSchema);

export default Message;




