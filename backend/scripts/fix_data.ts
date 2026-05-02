import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Project from '../src/models/Project.model';
import Team from '../src/models/Team.model';
import User from '../src/models/User.model';

dotenv.config();

const fixData = async () => {
  try {
    // 1. Connect to DB
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing in .env');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // 2. Fetch ALL users from DB (more robust than hardcoding)
    const allUsers = await User.find({ active: true });
    console.log(`📊 Found ${allUsers.length} active users in database`);
    
    if (allUsers.length === 0) {
      console.warn('⚠️  No active users found. Please create users first.');
      process.exit(1);
    }

    // Find a manager to be team lead (or use first user as fallback)
    const manager = allUsers.find(u => u.role === 'MANAGER') || allUsers[0];
    
    // Get all user IDs for team members
    const memberIds = allUsers.map(u => u._id);
    console.log(`👥 Adding ${memberIds.length} members to team`);

    // 3. Create or Update "Synergy Team 4" (User Request)
    const teamData = {
      name: "Synergy Team 4",
      managerId: manager._id,
      members: memberIds,
      description: "Hardcoded team for development"
    };

    let team = await Team.findOne({ name: teamData.name });
    
    if (!team) {
      team = await Team.create(teamData);
      console.log('✅ Created new Team:', team.name);
    } else {
      team.managerId = teamData.managerId;
      team.members = teamData.members;
      await team.save();
      console.log('✅ Updated existing Team:', team.name);
    }
    
    console.log(`   └─ Manager: ${manager.name}`);
    console.log(`   └─ Members: ${team.members.length} users`);

    // 4. Update ALL existing Projects to use this Team
    const projects = await Project.find({});
    
    for (const project of projects) {
        project.team = team._id;
        
        // Fix CreatedBy if missing
        if (!project.createdBy) project.createdBy = manager._id;
        
        await project.save();
        console.log(`✅ Linked Project "${project.name}" to Team "${team.name}"`);
    }

    console.log('🎉 Database Fix Complete! You can now assign tasks.');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

fixData();