import { useEffect, useState } from 'react';
import { useUsers } from '@/hooks/useUsers';
import { useTeams } from '@/hooks/useTeams';
import { getAuthUser } from '@/services/auth.service';
import TeamLayout from '@/components/users/contents/TeamLayout';
import UserTable from '@/components/users/contents/UserTable';
import TeamTable from '@/components/users/contents/TeamTable';
import TeamStats from '@/components/users/contents/TeamStats';
import CreateUserModal from '@/components/users/modals/CreateUserModal';
import EditUserModal from '@/components/users/modals/EditUserModal';
import CreateTeamModal from '@/components/users/modals/CreateTeamModal';
import EditTeamModal from '@/components/users/modals/EditTeamModal';
import ConfirmDialog from '@/components/common/ConfirmDialogbox';
import type { User, Team, ConfirmModalState, PaginationProps } from '@/components/users/types';
import ManageTeamMembersModal from '@/components/users/modals/ManageTeamMembersModal'; // ADDED

const TeamPage = () => {
  const authUser = getAuthUser();
  const { 
    users, 
    stats, 
    loading, 
    error, 
    setError, 
    fetchUsers, 
    fetchStats, 
    createUser, 
    updateUser, 
    // deleteUser, 
    promoteUser, 
    deactivateUser, 
    activateUser 
  } = useUsers();
  const { teams, fetchTeams, createTeam, updateTeam, deleteTeam } = useTeams();
  
  const [activeTab, setActiveTab] = useState<'users' | 'teams'>('users');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const [showEditTeamModal, setShowEditTeamModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [showManageMembersModal, setShowManageMembersModal] = useState(false);
  const [managingTeam, setManagingTeam] = useState<Team | null>(null);
  
  const [confirmDialog, setConfirmDialog] = useState<ConfirmModalState>({
    isOpen: false,
    action: null,
    id: null,
  });

  useEffect(() => {
    fetchUsers();
    fetchTeams();
    fetchStats();
  }, [fetchUsers, fetchTeams, fetchStats]);

  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  const handleConfirm = async () => {
    const { action, id } = confirmDialog;
    let success = false;

    switch (action) {
      case 'promote':
        success = await promoteUser(id!);
        if (success) setSuccessMsg('User promoted successfully');
        break;
      case 'deactivate':
        success = await deactivateUser(id!);
        if (success) setSuccessMsg('User deactivated successfully');
        break;
      case 'activate':
        success = await activateUser(id!);
        if (success) setSuccessMsg('User activated successfully');
        break;
    //   case 'deleteUser':
    //     success = await deleteUser(id!);
    //     if (success) setSuccessMsg('User deleted successfully');
    //     break;
      case 'deleteTeam':
        success = await deleteTeam(id!);
        if (success) setSuccessMsg('Team deleted successfully');
        break;
    }

    setConfirmDialog({ isOpen: false, action: null, id: null });
  };

  const itemsPerPage = 5;
  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredTeams = teams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.managerName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const paginatedTeams = filteredTeams.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalUserPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const totalTeamPages = Math.ceil(filteredTeams.length / itemsPerPage);

  const isEmployeeViewingOwnAccount = authUser?.role === 'EMPLOYEE';

  return (
    <TeamLayout sidebarOpen={false} setSidebarOpen={() => {}}>
      {/* Success Message */}
      {successMsg && (
        <div className="m-4 sm:m-6 lg:m-8 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm flex items-center justify-between">
          <span>✓ {successMsg}</span>
          <button 
            onClick={() => setSuccessMsg('')} 
            className="text-green-600 font-semibold hover:text-green-800"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="m-4 sm:m-6 lg:m-8 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button 
            onClick={() => setError('')} 
            className="text-red-600 font-semibold hover:text-red-800"
          >
            ✕
          </button>
        </div>
      )}

      <div className="p-4 sm:p-6 lg:p-8">
        {/* Tabs */}
        {!isEmployeeViewingOwnAccount && (
          <div className="flex gap-2 mb-8 border-b border-gray-200">
            <button
              onClick={() => {
                setActiveTab('users');
                setCurrentPage(1);
                setSearchQuery('');
              }}
              className={`px-4 py-3 font-medium text-sm border-b-2 transition ${
                activeTab === 'users'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              👥 Manage Users
            </button>
            <button
              onClick={() => {
                setActiveTab('teams');
                setCurrentPage(1);
                setSearchQuery('');
              }}
              className={`px-4 py-3 font-medium text-sm border-b-2 transition ${
                activeTab === 'teams'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              🏢 Manage Teams
            </button>
          </div>
        )}

        {/* Stats */}
        <TeamStats 
          stats={stats} 
          isEmployeeViewingOwnAccount={isEmployeeViewingOwnAccount} 
        />

        {/* Users Tab */}
        {activeTab === 'users' && !isEmployeeViewingOwnAccount && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-6">
            <UserTable
              users={paginatedUsers}
              loading={loading}
              onEdit={(user) => {
                setEditingUser(user);
                setShowEditUserModal(true);
              }}
              onPromote={(userId) => 
                setConfirmDialog({ isOpen: true, action: 'promote', id: userId })
              }
              onDeactivate={(userId) => 
                setConfirmDialog({ isOpen: true, action: 'deactivate', id: userId })
              }
              onActivate={(userId) => 
                setConfirmDialog({ isOpen: true, action: 'activate', id: userId })
              }
              onDelete={(userId) => 
                setConfirmDialog({ isOpen: true, action: 'deleteUser', id: userId })
              }
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalUserPages}
              itemCount={filteredUsers.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        )}

        {/* Teams Tab */}
        {activeTab === 'teams' && !isEmployeeViewingOwnAccount && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-6">
            <TeamTable
              teams={paginatedTeams}
              loading={loading}
              onEdit={(team) => {
                setEditingTeam(team);
                setShowEditTeamModal(true);
              }}
              onManageMembers={(team) => { setManagingTeam(team); setShowManageMembersModal(true); }}
              onDelete={(teamId) => 
                setConfirmDialog({ isOpen: true, action: 'deleteTeam', id: teamId })
              }
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalTeamPages}
              itemCount={filteredTeams.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateUserModal
        isOpen={showCreateUserModal}
        onClose={() => setShowCreateUserModal(false)}
        users={users}
        onSuccess={async (userData) => {
          await createUser(userData);
          setSuccessMsg('User created successfully');
          await fetchStats();
          setShowCreateUserModal(false);
        }}
      />

      <EditUserModal
        isOpen={showEditUserModal}
        onClose={() => setShowEditUserModal(false)}
        user={editingUser}
        onSuccess={async (userData) => {
          if (editingUser) {
            await updateUser(editingUser.id || editingUser._id, userData);
            setSuccessMsg('User updated successfully');
            setShowEditUserModal(false);
          }
        }}
      />

      <CreateTeamModal
        isOpen={showCreateTeamModal}
        onClose={() => setShowCreateTeamModal(false)}
        users={users}
        onSuccess={async (teamData) => {
          await createTeam(teamData);
          setSuccessMsg('Team created successfully');
          await fetchStats();
          setShowCreateTeamModal(false);
        }}
      />

      <EditTeamModal
        isOpen={showEditTeamModal}
        onClose={() => setShowEditTeamModal(false)}
        team={editingTeam}
        users={users}
        onSuccess={async (teamData) => {
          if (editingTeam) {
            await updateTeam(editingTeam.id || editingTeam._id, teamData);
            setSuccessMsg('Team updated successfully');
            setShowEditTeamModal(false);
          }
        }}
      />
      <ManageTeamMembersModal 
        isOpen={showManageMembersModal}
        onClose={() => setShowManageMembersModal(false)}
        team={managingTeam}
        onSuccess={async (teamId, memberIds) => {
            await updateTeam(teamId, { members: memberIds });
            setSuccessMsg('Team members updated successfully');
            setShowManageMembersModal(false);
        }}
      />

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={
          confirmDialog.action === 'deleteUser' || confirmDialog.action === 'deleteTeam'
            ? 'Delete'
            : confirmDialog.action?.toUpperCase() || 'Confirm'
        }
        message="Are you sure?"
        onConfirm={handleConfirm}
        onCancel={() => setConfirmDialog({ isOpen: false, action: null, id: null })}
        isDangerous={confirmDialog.action === 'deleteUser' || confirmDialog.action === 'deleteTeam'}
      />
    </TeamLayout>
  );
};

/**
 * Pagination Component
 */
const Pagination = ({ currentPage, totalPages, itemCount, itemsPerPage, onPageChange }: PaginationProps) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6 pt-6 border-t border-gray-200">
      <p className="text-xs sm:text-sm text-gray-600">
        Showing {itemCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to{' '}
        {Math.min(currentPage * itemsPerPage, itemCount)} of {itemCount} results
      </p>
      <div className="flex gap-2 justify-end">
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition"
        >
          Previous
        </button>
        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default TeamPage;
