import type { User } from '@/types/user.types';
import { getAuthUser } from '@/services/auth.service';

interface UserTableProps {
  users: User[];
  loading: boolean;
  onEdit: (user: User) => void;
  onPromote: (userId: string) => void;
  onDeactivate: (userId: string) => void;
  onActivate: (userId: string) => void;
  onDelete: (userId: string) => void;
}

const UserTable = ({ users, loading, onEdit, onPromote, onDeactivate, onActivate }: UserTableProps) => {
  const authUser = getAuthUser();

  const getRoleBadgeColor = (role: string) => {
    const colors: Record<string, string> = {
      ADMIN: 'bg-red-100 text-red-700',
      MANAGER: 'bg-blue-100 text-blue-700',
      EMPLOYEE: 'bg-gray-100 text-gray-700',
      INTERN: 'bg-purple-100 text-purple-700',
    };
    return colors[role] || 'bg-gray-100 text-gray-700';
  };

  const getStatusBadge = (active: boolean) => {
    return active
      ? 'inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700'
      : 'inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700';
  };

  const canEditUser = (userId: string, managerId?: string) => {
    if (authUser?.role === 'ADMIN') return true;
    if (authUser?.role === 'MANAGER' && authUser?.id === userId) return true;
    if (authUser?.role === 'MANAGER' && managerId === authUser?.id) return true;
    return false;
  };

  const canDeactivateUser = (userId: string) => {
    return authUser?.role === 'ADMIN' && authUser?.id !== userId;
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">NAME</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">ROLE</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">STATUS</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={4} className="py-8 px-4 text-center text-gray-500">
                Loading...
              </td>
            </tr>
          ) : users.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-8 px-4 text-center text-gray-500">
                No users found
              </td>
            </tr>
          ) : (
            users.map((user) => (
              <tr key={user.id || user._id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-linear-to-br from-orange-400 to-pink-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {user.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500 truncate">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getRoleBadgeColor(user.role)}`}>
                    {user.role}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className={getStatusBadge(user.active)}>
                    {user.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-2">
                    {canEditUser(user.id || user._id, user.managerId || undefined) && (
                      <button
                        onClick={() => onEdit(user)}
                        className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded transition"
                      >
                        Edit
                      </button>
                    )}

                    {authUser?.role === 'ADMIN' && (user.role === 'EMPLOYEE' || user.role === 'INTERN') && user.active && (
                      <button
                        onClick={() => onPromote(user.id || user._id)}
                        className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition"
                      >
                        Promote
                      </button>
                    )}

                    {authUser?.role === 'ADMIN' && user.active && canDeactivateUser(user.id || user._id) && (
                      <button
                        onClick={() => onDeactivate(user.id || user._id)}
                        className="px-2 py-1 text-xs font-medium text-orange-600 bg-orange-50 hover:bg-orange-100 rounded transition"
                      >
                        Deactivate
                      </button>
                    )}

                    {authUser?.role === 'ADMIN' && !user.active && (
                      <button
                        onClick={() => onActivate(user.id || user._id)}
                        className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded transition"
                      >
                        Activate
                      </button>
                    )}

                    {/* {authUser?.role === 'ADMIN' && (
                      <button
                        onClick={() => onDelete(user.id || user._id)}
                        className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded transition"
                      >
                        Delete
                      </button>
                    )} */}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default UserTable;
