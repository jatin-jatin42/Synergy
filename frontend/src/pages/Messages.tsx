import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import QuickMessage from './QuickMessage';


const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';


interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role?: string;
}


interface Message {
  _id: string;
  senderId: User;
  recipientId?: string;
  teamId?: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}


interface Conversation {
  _id: string;
  otherUserId?: string;
  otherUser?: User;
  teamId?: string;
  teamName?: string;
  teamMembersCount?: number;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  type: 'individual' | 'team';
}


interface Team {
  _id: string;
  name: string;
  description?: string;
  members: User[];
  createdBy: User;
  createdAt: string;
}


const MessagesPage: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingConvId, setDeletingConvId] = useState<string | null>(null);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUserId = JSON.parse(localStorage.getItem('synergy_user') || '{}')._id;
  const [conversationType, setConversationType] = useState<'all' | 'individual' | 'team'>('all');


  // ✅ FIXED: Fetch on mount only (no polling)
  useEffect(() => {
    fetchConversations();
  }, []);


  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);


  const fetchConversations = async () => {
    try {
      setConversationsLoading(true);
      const token = localStorage.getItem('synergy_token');


      // ✅ Fetch individual conversations
      const individualRes = await axios.get(
        `${API_BASE}/messages/conversations/individual/list`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );


      // ✅ Fetch team conversations
      let teamConversations: Conversation[] = [];
      try {
        const teamRes = await axios.get(
          `${API_BASE}/messages/conversations/team/list`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );


        // Backend returns { conversations: [...] }
        teamConversations = (teamRes.data.conversations || []).map((team: any) => ({
          _id: team._id,
          teamId: team._id,
          teamName: team.name,
          teamMembersCount: team.membersCount ?? team.members?.length ?? 0,
          lastMessage: team.lastMessage || `Team: ${team.name}`,
          lastMessageTime: team.lastMessageTime || team.createdAt,
          unreadCount: team.unreadCount ?? 0,
          type: 'team' as const,
        }));
      } catch (err) {
        console.log('⚠️ Teams endpoint error:', err);
      }


      const allConversations: Conversation[] = [
        ...(individualRes.data.conversations || []).map((conv: any) => ({
          ...conv,
          type: 'individual' as const,
        })),
        ...teamConversations,
      ];


      console.log('✅ Conversations fetched:', allConversations.length);
      setConversations(allConversations);
    } catch (err) {
      console.error('❌ Error fetching conversations:', err);
      setError('Failed to load conversations');
    } finally {
      setConversationsLoading(false);
    }
  };


  const fetchConversationMessages = async (userId?: string, teamId?: string) => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('synergy_token');
      
      let res;
      if (teamId) {
        // Fetch team messages
        console.log('📥 Fetching team messages for teamId:', teamId);
        res = await axios.get(`${API_BASE}/messages/team/${teamId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else if (userId) {
        // Fetch individual messages
        console.log('📥 Fetching individual messages for userId:', userId);
        res = await axios.get(`${API_BASE}/messages/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }


      if (res) {
        console.log('✅ Messages fetched:', res.data.messages?.length || 0);
        setMessages(res.data.messages || []);
      }
    } catch (err) {
      console.error('❌ Error fetching messages:', err);
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };


  const handleSelectConversation = (conversation: Conversation) => {
    console.log('🎯 Selected conversation:', conversation);
    setSelectedConversation(conversation);
    
    if (conversation.type === 'team' && conversation.teamId) {
      fetchConversationMessages(undefined, conversation.teamId);
    } else if (conversation.otherUserId) {
      fetchConversationMessages(conversation.otherUserId);
    }
  };


  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConversation) return;


    try {
      setLoading(true);
      const token = localStorage.getItem('synergy_token');


      let endpoint = '';
      const payload: any = { message: messageInput.trim() };


      if (selectedConversation.type === 'team' && selectedConversation.teamId) {
        // Send team message
        endpoint = `${API_BASE}/messages/team/${selectedConversation.teamId}/send`;
        console.log('📤 Sending team message to:', endpoint);
      } else if (selectedConversation.otherUserId) {
        // Send individual message
        endpoint = `${API_BASE}/messages/send/${selectedConversation.otherUserId}`;
        console.log('📤 Sending individual message to:', endpoint);
      } else {
        console.error('❌ No valid recipient or team ID');
        setError('Invalid conversation');
        return;
      }


      await axios.post(endpoint, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });


      console.log('✅ Message sent successfully');
      setMessageInput('');


      // Refresh messages
      if (selectedConversation.type === 'team') {
        await fetchConversationMessages(undefined, selectedConversation.teamId);
      } else {
        await fetchConversationMessages(selectedConversation.otherUserId);
      }


      await fetchConversations();
    } catch (err) {
      console.error('❌ Error sending message:', err);
      setError('Failed to send message');
    } finally {
      setLoading(false);
    }
  };


  const handleDeleteConversation = async (userId?: string, teamId?: string) => {
    if (!window.confirm('Are you sure you want to delete this conversation?')) return;


    try {
      setDeletingConvId(teamId || userId || '');
      const token = localStorage.getItem('synergy_token');


      let endpoint = '';
      if (teamId) {
        endpoint = `${API_BASE}/messages/team/${teamId}/clear`;
      } else {
        endpoint = `${API_BASE}/messages/conversation/${userId}/clear`;
      }


      await axios.delete(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });


      console.log('✅ Conversation deleted');
      setSelectedConversation(null);
      setMessages([]);
      await fetchConversations();
    } catch (err) {
      console.error('❌ Error deleting conversation:', err);
      setError('Failed to delete conversation');
    } finally {
      setDeletingConvId('');
    }
  };


  const handleNewConversation = () => {
    fetchConversations();
  };


  const handleOpenTeamModal = async () => {
    try {
      setTeamsLoading(true);
      const token = localStorage.getItem('synergy_token');
      const res = await axios.get(`${API_BASE}/teams/conversations/team/list`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTeams(res.data.data || []);
      setShowTeamModal(true);
    } catch (err) {
      console.error('❌ Error fetching teams:', err);
      setError('Failed to load teams');
    } finally {
      setTeamsLoading(false);
    }
  };


  const handleSelectTeamChat = (team: Team) => {
    const teamConversation: Conversation = {
      _id: team._id,
      teamId: team._id,
      teamName: team.name,
      teamMembersCount: team.members?.length,
      lastMessage: '',
      lastMessageTime: '',
      unreadCount: 0,
      type: 'team',
    };
    setSelectedConversation(teamConversation);
    fetchConversationMessages(undefined, team._id);
    setShowTeamModal(false);
  };


  const filteredConversations = conversations.filter((conv) => {
    // Apply type filter
    if (conversationType !== 'all' && conv.type !== conversationType) return false;


    // Apply search filter
    const searchLower = searchQuery.toLowerCase();
    if (conv.type === 'team') {
      return conv.teamName?.toLowerCase().includes(searchLower);
    } else {
      return (
        conv.otherUser?.name?.toLowerCase().includes(searchLower) ||
        conv.otherUser?.email?.toLowerCase().includes(searchLower)
      );
    }
  });


  return (
    <div className="flex h-screen bg-gray-50">
      {/* Conversations Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header with Buttons */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
            <div className="flex gap-2">
              <QuickMessage onSuccess={handleNewConversation} />
              <button
                onClick={handleOpenTeamModal}
                className="px-3 py-1 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded transition"
                title="Team chat"
              >
                👥 Team
              </button>
            </div>
          </div>


          {/* Filter Tabs */}
          <div className="flex gap-2 mb-3">
            {['all', 'individual', 'team'].map((type) => (
              <button
                key={type}
                onClick={() => setConversationType(type as 'all' | 'individual' | 'team')}
                className={`flex-1 px-2 py-1 text-xs rounded font-medium transition ${
                  conversationType === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {type === 'all' ? 'All' : type === 'individual' ? 'Private' : 'Teams'}
              </button>
            ))}
          </div>


          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>


        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {conversationsLoading && conversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500 text-sm">
              Loading conversations...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500 text-sm">
              {searchQuery ? 'No conversations found' : 'No conversations yet'}
            </div>
          ) : (
            filteredConversations.map((conversation) => (
              <div
                key={conversation._id}
                className={`border-b border-gray-100 hover:bg-gray-50 transition group ${
                  selectedConversation?._id === conversation._id
                    ? 'bg-blue-50 border-l-4 border-l-blue-600'
                    : ''
                }`}
              >
                <button
                  onClick={() => handleSelectConversation(conversation)}
                  className="w-full text-left px-4 py-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      {conversation.type === 'team' ? (
                        <>
                          <div className="font-medium text-gray-900 truncate flex items-center gap-1">
                            👥 {conversation.teamName}
                          </div>
                          <div className="text-xs text-gray-500">
                            {conversation.teamMembersCount} members
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="font-medium text-gray-900 truncate">
                            {conversation.otherUser?.name}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {conversation.otherUser?.email}
                          </div>
                          <div className="text-xs text-gray-600 truncate mt-1">
                            {conversation.lastMessage}
                          </div>
                        </>
                      )}
                    </div>
                    {conversation.unreadCount > 0 && (
                      <div className="ml-2 bg-blue-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                        {conversation.unreadCount}
                      </div>
                    )}
                  </div>
                </button>


                {/* Delete Button (shown on hover) */}
                <div className="px-4 pb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() =>
                      handleDeleteConversation(
                        conversation.otherUserId,
                        conversation.teamId
                      )
                    }
                    disabled={
                      deletingConvId === (conversation.teamId || conversation.otherUserId)
                    }
                    className="w-full px-2 py-1 text-xs bg-red-50 text-red-600 hover:bg-red-100 rounded transition disabled:opacity-50 font-medium"
                  >
                    {deletingConvId === (conversation.teamId || conversation.otherUserId)
                      ? '🗑️ Deleting...'
                      : '🗑️ Delete'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>


      {/* Messages Area */}
      <div className="flex-1 bg-white flex flex-col">
        {selectedConversation ? (
          <>
            {/* Conversation Header */}
            <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between">
              <div>
                {selectedConversation.type === 'team' ? (
                  <>
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      👥 {selectedConversation.teamName}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {selectedConversation.teamMembersCount} members
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-lg font-bold text-gray-900">
                      {selectedConversation.otherUser?.name}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {selectedConversation.otherUser?.email}
                    </p>
                  </>
                )}
              </div>
              <button
                onClick={() =>
                  handleDeleteConversation(
                    selectedConversation.otherUserId,
                    selectedConversation.teamId
                  )
                }
                disabled={
                  deletingConvId ===
                  (selectedConversation.teamId || selectedConversation.otherUserId)
                }
                className="px-3 py-1 text-xs bg-red-50 text-red-600 hover:bg-red-100 rounded transition disabled:opacity-50 font-medium"
                title="Delete this conversation"
              >
                {deletingConvId ===
                (selectedConversation.teamId || selectedConversation.otherUserId)
                  ? '🗑️ Deleting...'
                  : '🗑️ Delete'}
              </button>
            </div>


            {/* Messages List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading && messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Loading messages...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500 text-center">
                    No messages yet. Start the conversation!
                  </p>
                </div>
              ) : (
                messages.map((message) => {
                  const isSentByMe = message.senderId._id === currentUserId;
                  return (
                    <div key={message._id} className={`flex ${isSentByMe ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-xs px-4 py-2 rounded-lg ${
                          isSentByMe
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        {selectedConversation.type === 'team' && !isSentByMe && (
                          <p className="text-xs font-semibold opacity-70 mb-1">
                            {message.senderId.name}
                          </p>
                        )}
                        <p className="text-sm">{message.message}</p>
                        <p className="text-xs mt-1 opacity-70">
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>


            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-50 border-t border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}


            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex gap-3">
                <textarea
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
                  rows={3}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={loading || !messageInput.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition disabled:opacity-50 disabled:cursor-not-allowed self-end"
                >
                  {loading ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-gray-500 text-lg">
              Select a conversation to start messaging
            </p>
          </div>
        )}
      </div>


      {/* Team Selection Modal */}
      {showTeamModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Select Team</h2>


            {teamsLoading ? (
              <div className="text-center text-gray-500">Loading teams...</div>
            ) : teams.length === 0 ? (
              <div className="text-center text-gray-500">No teams available</div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {teams.map((team) => (
                  <button
                    key={team._id}
                    onClick={() => handleSelectTeamChat(team)}
                    className="w-full text-left px-4 py-3 border border-gray-200 rounded-lg hover:bg-blue-50 transition"
                  >
                    <div className="font-medium text-gray-900">{team.name}</div>
                    <div className="text-xs text-gray-500">
                      {team.members?.length || 0} members
                    </div>
                    {team.description && (
                      <div className="text-xs text-gray-600 mt-1">{team.description}</div>
                    )}
                  </button>
                ))}
              </div>
            )}


            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setShowTeamModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesPage;