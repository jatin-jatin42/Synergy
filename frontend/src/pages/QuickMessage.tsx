import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role?: string;
}

interface QuickMessageProps {
  onSuccess?: () => void;
}

const QuickMessage: React.FC<QuickMessageProps> = ({ onSuccess }) => {
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  // Fetch all users on modal open
  useEffect(() => {
    if (showModal && users.length === 0) {
      fetchUsers();
    }
  }, [showModal]);

  // Filter users based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(users);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = users.filter(
        (user) =>
          user.name?.toLowerCase().includes(query) ||
          user.email?.toLowerCase().includes(query)
      );
      setFilteredUsers(filtered);
    }
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const token = localStorage.getItem('synergy_token');
      const res = await axios.get(`${API_BASE}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data.data || res.data || []);
      setFilteredUsers(res.data.data || res.data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedUser) return;

    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('synergy_token');
      await axios.post(
        `${API_BASE}/messages/send/${selectedUser._id || selectedUser.id}`,
        {
          recipientId: selectedUser._id || selectedUser.id,
          message: message.trim(),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Success: Reset form and close modal
      setMessage('');
      setSelectedUser(null);
      setSearchQuery('');
      setShowModal(false);
      setError('');
      
      // Call parent callback if provided
      onSuccess?.();
      
      // Show success message
      alert(`Message sent to ${selectedUser.name}`);
    } catch (err: any) {
      const errorMsg = err.response?.data?.msg || 'Failed to send message';
      setError(errorMsg);
      console.error('Error sending message:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Quick Message Button */}
      <button
        onClick={() => setShowModal(true)}
        className="px-3 py-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition"
        title="Send a message"
      >
        💬 Message
      </button>

      {/* Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Send Message</h2>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* User Search Input */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search user
              </label>
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* User List */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select recipient
              </label>
              <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto bg-gray-50">
                {usersLoading ? (
                  <div className="p-3 text-center text-gray-500 text-sm">
                    Loading users...
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="p-3 text-center text-gray-500 text-sm">
                    {searchQuery ? 'No users found' : 'No users available'}
                  </div>
                ) : (
                  filteredUsers.map((user) => (
                    <button
                      key={user._id || user.id}
                      onClick={() => setSelectedUser(user)}
                      className={`w-full text-left px-3 py-2 border-b border-gray-200 hover:bg-blue-100 transition text-sm ${
                        selectedUser &&
                        (selectedUser._id || selectedUser.id) ===
                          (user._id || user.id)
                          ? 'bg-blue-100 border-l-4 border-l-blue-600'
                          : ''
                      }`}
                    >
                      <div className="font-medium text-gray-900">{user.name}</div>
                      <div className="text-xs text-gray-500">{user.email}</div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Selected User Display */}
            {selectedUser && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-gray-700">
                  <strong>To:</strong> {selectedUser.name} ({selectedUser.email})
                </p>
              </div>
            )}

            {/* Message Input */}
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none mb-4"
            />

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setMessage('');
                  setSelectedUser(null);
                  setSearchQuery('');
                  setError('');
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSendMessage}
                disabled={loading || !message.trim() || !selectedUser}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default QuickMessage;