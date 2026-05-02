import { Request, Response } from 'express';
import Team from '../models/Team.model';
import User from '../models/User.model';

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Get all teams
// @route   GET /api/teams
// @access  Private
export const getTeams = async (req: AuthRequest, res: Response) => {
  try {
    const teams = await Team.find()
      .populate('managerId', 'name email')
      .populate('members', 'name email role')
      .sort({ createdAt: -1 });
    res.json(teams);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Create a team
// @route   POST /api/teams
// @access  Admin or Manager
export const createTeam = async (req: AuthRequest, res: Response) => {
  try {
    const { name, managerId, members } = req.body;

    const team = new Team({
      name,
      managerId: managerId || req.user?.id, // Default to creator if not specified
      members: members || []
    });

    await team.save();
    
    // Populate for immediate return
    await team.populate('managerId', 'name email');
    await team.populate('members', 'name email role');

    res.status(201).json(team);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update a team
// @route   PATCH /api/teams/:id
// @access  Admin or Manager
export const updateTeam = async (req: AuthRequest, res: Response) => {
  try {
    const { name, members, managerId } = req.body;
    
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ msg: 'Team not found' });

    // Basic permission check (can be expanded)
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'MANAGER') {
       return res.status(403).json({ msg: 'Access denied' });
    }

    if (name) team.name = name;
    if (members) team.members = members;
    if (managerId) team.managerId = managerId;

    await team.save();
    
    // Repopulate
    const updatedTeam = await Team.findById(req.params.id)
      .populate('managerId', 'name email')
      .populate('members', 'name email role');

    res.json(updatedTeam);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete a team
// @route   DELETE /api/teams/:id
// @access  Admin only
export const deleteTeam = async (req: AuthRequest, res: Response) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ msg: 'Team not found' });

    await team.deleteOne();
    res.json({ msg: 'Team removed' });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};