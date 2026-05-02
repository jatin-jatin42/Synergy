import type { Team } from '../../../types/user.types';
import { getAuthUser } from '../../../services/auth.service';

interface TeamTableProps {
  teams: Team[];
  loading: boolean;
  onEdit: (team: Team) => void;
  onDelete: (teamId: string) => void;
  onManageMembers: (team: Team) => void; // Added
}

const TeamTable = ({ teams, loading, onEdit, onDelete, onManageMembers }: TeamTableProps) => {
  const authUser = getAuthUser();

  const canEditTeam = (team: Team) => {
    if (authUser?.role === 'ADMIN') return true;
    if (authUser?.role === 'MANAGER' && team.managerId === authUser?.id) return true;
    return false;
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">TEAM NAME</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">MANAGER</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">PROJECT</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">MEMBERS</th>
            <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className="py-8 px-4 text-center text-gray-500">
                Loading...
              </td>
            </tr>
          ) : teams.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-8 px-4 text-center text-gray-500">
                No teams found
              </td>
            </tr>
          ) : (
            teams.map((team) => (
              <tr key={team.id || team._id} className="border-b border-gray-100 hover:bg-gray-50">
                {/* Team Name */}
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-linear-to-br from-blue-400 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {team.name.charAt(0)}
                    </div>
                    <p className="text-sm font-semibold text-gray-900">{team.name}</p>
                  </div>
                </td>

                {/* Manager Name */}
                <td className="py-3 px-4 text-gray-600 text-sm">{team.managerName || 'Unknown'}</td>

                {/* Project Name */}
                <td className="py-3 px-4">
                  {team.projectName ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {team.projectName}
                    </span>
                  ) : (
                    <span className="text-gray-400 text-xs italic">Unassigned</span>
                  )}
                </td>

                {/* Member Count */}
                <td className="py-3 px-4 text-gray-600 text-sm">{team.employeeCount || 0} members</td>

                {/* Actions */}
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-2">
                    {canEditTeam(team) && (
                      <>
                        <button
                          onClick={() => onManageMembers(team)}
                          className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition"
                        >
                          Members
                        </button>
                        <button
                          onClick={() => onEdit(team)}
                          className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded transition"
                        >
                          Edit
                        </button>
                      </>
                    )}

                    {authUser?.role === 'ADMIN' && (
                      <button
                        onClick={() => onDelete(team.id || team._id)}
                        className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded transition"
                      >
                        Delete
                      </button>
                    )}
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

export default TeamTable;