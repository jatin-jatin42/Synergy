import { Request, Response } from 'express';
import User from '../models/User.model';
import mongoose from 'mongoose';
import Team from '../models/Team.model';

// Promote to manager
export const promoteToManager = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.role === 'MANAGER') return res.status(400).json({ msg: 'User is already a manager' });
    if (user.role === 'ADMIN') return res.status(400).json({ msg: 'Cannot change admin role' });
    user.role = 'MANAGER';
    user.managerId = null;
    await user.save();
    res.json({ msg: 'User promoted to manager successfully', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ msg: 'Promotion failed', error: (err as Error).message });
  }
};

// Assign manager
export const assignManager = async (req: Request, res: Response) => {
  try {
    const employeeId = req.params.id;
    const { managerId } = req.body;
    const managerObjectId = new mongoose.Types.ObjectId(managerId);
    const employee = await User.findById(employeeId);
    if (!employee) return res.status(404).json({ msg: 'Employee not found' });
    const manager = await User.findById(managerObjectId);
    if (!manager || manager.role !== 'MANAGER') {
      return res.status(400).json({ msg: 'Invalid manager ID' });
    }
    employee.managerId = managerObjectId;
    await employee.save();
    res.json({ msg: 'Manager assigned successfully', employee });
  } catch (err) {
    res.status(500).json({ msg: 'Assignment failed', error: (err as Error).message });
  }
};

// Deactivate user
export const deactivateUser = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.role === 'ADMIN') return res.status(400).json({ msg: 'Cannot change admin status' });
    user.active = false;
    await user.save();
    res.json({ msg: 'User deactivated successfully', user });
  } catch (err) {
    res.status(500).json({ msg: 'Deactivation failed', error: (err as Error).message });
  }
};

// Activate user
export const activateUser = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    user.active = true;
    await user.save();
    res.json({ msg: 'User activated successfully', user });
  } catch (err) {
    res.status(500).json({ msg: 'Activation failed', error: (err as Error).message });
  }
};

// Create team
export const createTeam = async (req: Request, res: Response) => {
  try {
    const { name, managerId, projectId } = req.body; 

    if (!name || !managerId) {
      return res.status(400).json({ msg: 'Missing required fields: name, managerId' });
    }

    const manager = await User.findById(managerId);
    if (!manager || manager.role !== 'MANAGER') {
      return res.status(400).json({ msg: 'Invalid manager ID' });
    }

    const team = new Team({ 
      name, 
      managerId, 
      projectId: projectId || null, // Save Project ID if provided
      members: [] 
    });

    await team.save();
    res.status(201).json({ msg: 'Team created successfully', team });
  } catch (err) {
    res.status(500).json({ msg: 'Team creation failed', error: (err as Error).message });
  }
};

// Get all users
export const getUsers = async (req: Request, res: Response) => {
  try {
    const { role, id } = req.user as any;
    
    // Simplified: Return all users for now to ensure assignees are available
    const users = await User.find().select('-password');
    
    res.json({ data: users, count: users.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};


// ✅ Get user stats
export const getUserStats = async (req: Request, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ msg: 'Authentication required' });
    
    const totalUsers = await User.countDocuments();
    const numberOfTeams = await Team.countDocuments();
    const activeProjects = 0; // Placeholder
    
    res.json({ totalUsers, numberOfTeams, activeProjects });
  } catch (err) {
    res.status(500).json({ msg: 'Failed to fetch stats', error: (err as Error).message });
  }
};

// Edit user
export const editUser = async (req: Request, res: Response) => {
  try {
    const { id: userId } = req.params;
    const { role, id: authUserId } = req.user as any;
    const { name, email, ...rest } = req.body;

    // Employee can ONLY edit their own profile and ONLY name/email
    if (role === 'EMPLOYEE' || 'INTERN') {
      if (userId !== authUserId) {
        return res.status(403).json({ error: 'Employees can only edit their own profile' });
      }
      // Allow only name and email edits
      const user = await User.findByIdAndUpdate(
        userId,
        { name, email },
        { new: true }
      ).select('-password');
      return res.json(user);
    }

    // Manager/Admin can edit more fields (but not role)
    const user = await User.findByIdAndUpdate(
      userId,
      { name, email, ...rest },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
};


// ✅ Get all teams - Fixed response format
// Get all teams - admin sees all, manager sees only teams they manage
export const getTeams = async (req: Request, res: Response) => {
  try {
    const { role, id } = req.user as any;

    let teams;
    if (role === 'ADMIN') {
      teams = await Team.find()
        .populate('managerId', 'name')
        .lean();
    } else {
      // MANAGER / EMPLOYEE
      teams = await Team.find({ managerId: id })
        .populate('managerId', 'name')
        .lean();
    }

    // Map to API Team shape
    const mapped = teams.map((t: any) => ({
      id: t._id.toString(),
      _id: t._id.toString(),
      name: t.name,
      managerId: t.managerId?._id?.toString() || '',
      managerName: t.managerId?.name || '',
      employeeCount: t.members?.length || 0,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }));

    res.json({ data: mapped, count: mapped.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teams' });
  }
};


// Get single team by ID (admin/manager)
export const getTeamById = async (req: Request, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ msg: 'Authentication required' });
    if (req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const teamId = req.params.id;
    const team = await Team.findById(teamId)
      .populate('managerId', 'name')
      .populate('projectId', 'name'); // Also populate here for consistency
      
    if (!team) return res.status(404).json({ msg: 'Team not found' });
    res.json(team);
  } catch (err) {
    res.status(500).json({ msg: 'Failed to fetch team', error: (err as Error).message });
  }
};

// Edit team
export const editTeam = async (req: Request, res: Response) => {
  try {
    const { id: teamId } = req.params;
    const { role, id: authUserId } = req.user as any;
    const { name, managerId, members, ...rest } = req.body;

    // Only ADMIN and MANAGER can edit teams
    if (role === 'EMPLOYEE') {
      return res.status(403).json({ error: 'Employees cannot edit teams' });
    }

    // Find team first
    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    // Manager can only edit their own teams
    if (role === 'MANAGER' &&
  team.managerId && team.managerId.toString() !== authUserId) {
      return res.status(403).json({ error: 'You can only edit your own teams' });
    }

    // Prepare update object
    const updateData: any = { ...rest };

    // Update team name if provided
    if (name) {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) {
        return res.status(400).json({ msg: 'Team name must be at least 2 characters long' });
      }
      updateData.name = trimmedName;
    }

    // Only ADMIN can change manager
    if (managerId && role === 'ADMIN') {
      const newManager = await User.findById(managerId);
      if (!newManager || newManager.role !== 'MANAGER') {
        return res.status(400).json({ msg: 'Invalid manager ID or user is not a manager' });
      }
      updateData.managerId = new mongoose.Types.ObjectId(managerId);
    }

    // ✅ Handle members assignment - validate all are employees under the team's manager
    if (members && Array.isArray(members)) {
      // Get the manager for this team
      const teamManager = updateData.managerId
        ? await User.findById(updateData.managerId)
        : team.managerId && (await User.findById(team.managerId));

      if (!teamManager) {
        return res.status(400).json({ msg: 'Team manager not found' });
      }

      // Validate each member is an EMPLOYEE under this manager
      const validateMembers = await User.find({
        _id: { $in: members },
        role: 'EMPLOYEE',
        managerId: teamManager._id,
        active: true, // Only active employees
      });

      if (validateMembers.length !== members.length) {
        return res.status(400).json({
          msg: 'One or more employees are not valid or not under this manager. Only active employees assigned to this manager can be added.',
        });
      }

      // Convert to ObjectIds
      updateData.members = members.map((id: string) => new mongoose.Types.ObjectId(id));
    }

    // Update the team
    const updatedTeam = await Team.findByIdAndUpdate(teamId, updateData, {
      new: true,
    })
      .populate('managerId', 'name email')
      .populate('members', 'name email role');

    res.json({
      msg: 'Team updated successfully',
      team: updatedTeam,
    });
  } catch (err) {
    console.error('Error updating team:', err);
    res.status(500).json({ error: 'Failed to update team', message: (err as Error).message });
  }
};


// ✅ Delete team
export const deleteTeam = async (req: Request, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ msg: 'Authentication required' });
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ msg: 'Only admins can delete teams' });
    }
    
    const teamId = req.params.id;
    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ msg: 'Team not found' });
    
    await Team.findByIdAndDelete(teamId);
    res.json({ msg: 'Team deleted successfully' });
  } catch (err) {
    res.status(500).json({ msg: 'Deletion failed', error: (err as Error).message });
  }
};