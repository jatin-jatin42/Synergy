import { useState } from 'react';
import type { CreateUserModalProps, User } from '@/components/users/types';

type RoleType = 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';

const CreateUserModal = ({ isOpen, onClose, users, onSuccess }: CreateUserModalProps) => {
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    password: string;
    role: RoleType;
    managerId: string;
  }>({
    name: '',
    email: '',
    password: '',
    role: 'EMPLOYEE',
    managerId: '',
  });

  const getManagerEmployeeCount = (managerId: string) => {
    return users.filter(
      (u) => u.managerId === managerId && (u.role === 'EMPLOYEE' || u.role === 'INTERN')
    ).length;
  };

  const getAvailableManagers = () => {
    return users.filter(
      (u) =>
        u.role === 'MANAGER' &&
        u.active &&
        getManagerEmployeeCount(u.id || u._id) < 10
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if ((formData.role === 'EMPLOYEE' || formData.role === 'INTERN') && !formData.managerId) {
      setError('Employees and Interns must be assigned to a manager');
      return;
    }

    // 1) Do NOT send password inside Partial<User> (User type doesn't have it)
    //    Let the parent (or hook) deal with password separately if needed.
    const userData: Partial<User> = {
      name: formData.name,
      email: formData.email,
      role: formData.role,
      managerId: formData.managerId || undefined,
    };

    // Cast as any if your onSuccess expects { password } too:
    onSuccess({ ...userData, password: formData.password } as any);

    // 2) Reset role as generic RoleType, not narrowed to 'EMPLOYEE' only
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'EMPLOYEE',
      managerId: '',
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 max-h-screen overflow-y-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New User</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
              placeholder="Enter email"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
              placeholder="Enter password"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Role
            </label>
            <select
              value={formData.role}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  role: e.target.value as RoleType,
                  managerId: '',
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="INTERN">Intern</option>
              <option value="MANAGER">Manager</option>
            </select>
          </div>

          {(formData.role === 'EMPLOYEE' || formData.role === 'INTERN') && (
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                Assign to Manager <span className="text-red-600">*</span>
              </label>
              <select
                value={formData.managerId}
                onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
              >
                <option value="">Select a manager...</option>
                {getAvailableManagers().map((manager: User) => (
                  <option key={manager.id || manager._id} value={manager.id || manager._id}>
                    {manager.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                setFormData({
                  name: '',
                  email: '',
                  password: '',
                  role: 'EMPLOYEE',
                  managerId: '',
                });
                setError('');
              }}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm disabled:opacity-50 transition"
              disabled={(formData.role === 'EMPLOYEE' || formData.role === 'INTERN') && !formData.managerId}
            >
              Create User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateUserModal;
