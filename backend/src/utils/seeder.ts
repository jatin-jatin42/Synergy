import User from '../models/User.model';
import Project from '../models/Project.model';
import Task from '../models/Task.model';
import DailyUpdate from '../models/DailyUpdate.model'; // Import added
import Team from '../models/Team.model';
import bcrypt from 'bcrypt';

export const seedDatabase = async () => {
  try {
    // 1. Seed Admin
    const adminExists = await User.findOne({ email: 'admin@synergy.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      await User.create({
        name: 'System Admin',
        email: 'admin@synergy.com',
        password: hashedPassword,
        role: 'ADMIN'
      });
      console.log('✅ Seeded: Admin User');
    }

    // 2. Seed Manager
    let manager = await User.findOne({ email: 'manager@synergy.com' });
    if (!manager) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      manager = await User.create({
        name: 'Mike Manager',
        email: 'manager@synergy.com',
        password: hashedPassword,
        role: 'MANAGER'
      });
      console.log('✅ Seeded: Manager User');
    }

    // 3. Seed Employee
    let employee = await User.findOne({ email: 'employee@synergy.com' });
    if (!employee) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      employee = await User.create({
        name: 'Emma Employee',
        email: 'employee@synergy.com',
        password: hashedPassword,
        role: 'EMPLOYEE',
        managerId: manager!._id
      });
      console.log('✅ Seeded: Employee User');
    }

    let intern = await User.findOne({ email: 'intern@synergy.com' });
    if (!intern) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      intern = await User.create({
        name: 'John Intern',
        email: 'intern@synergy.com',
        password: hashedPassword,
        role: 'INTERN',
        managerId: manager!._id
      });
      console.log('✅ Seeded: Intern User');
    }


    // 4. Seed Project with Custom Fields
    let project = await Project.findOne({ key: 'WEB' });
    if (!project && manager) {
      project = await Project.create({
        name: 'Website Redesign',
        key: 'WEB',
        priority: 'HIGH',
        assignedManagerId: manager._id,
        createdBy: manager._id,
        startDate: new Date(),
        // Define Custom Fields for this project
        customFieldDefinitions: [
            { name: 'Story Points', type: 'NUMBER' },
            { name: 'Browser', type: 'DROPDOWN', options: ['Chrome', 'Firefox', 'Safari'] }
        ]
      });
      console.log('✅ Seeded: Project "Website Redesign" with Custom Fields');
    }

    // 4.5 Seed Teams
    let team = await Team.findOne({ name: 'Frontend Team' });
    if (!team && project && manager && employee && intern) {
      team = await Team.create({
        name: 'Frontend Team',
        description: 'Team responsible for frontend development',
        managerId: manager._id,
        projectId: project._id,
        members: [employee._id, intern._id],
        createdBy: manager._id
      });
      console.log('✅ Seeded: Team "Frontend Team"');

      // Update project with team
      await Project.findByIdAndUpdate(project._id, { team: team._id });
      console.log('✅ Updated: Project linked to Team');
    }

    // 5. Seed Tasks
    if (project && manager && employee) {
        const taskExists = await Task.findOne({ taskKey: 'WEB-1' });
        
        if (!taskExists) {
            // Task 1: Design
            const designTask = await Task.create({
                projectId: project._id,
                taskKey: 'WEB-1',
                title: 'Design Homepage',
                status: 'DONE',
                priority: 'HIGH',
                assigneeIds: [manager._id], 
                reporterId: manager._id,
                customFieldValues: [
                    { fieldDefinitionId: project.customFieldDefinitions[0]._id, value: 5 }, 
                ]
            });

            // Task 2: Development
            await Task.create({
                projectId: project._id,
                taskKey: 'WEB-2',
                title: 'Develop Homepage',
                status: 'TODO',
                priority: 'CRITICAL',
                assigneeIds: [employee._id, manager._id], 
                reporterId: manager._id,
                dependencies: [
                    { dependentTaskId: designTask._id, relationType: 'WAITING_ON' }
                ],
                checklists: [
                    { 
                        title: 'Dev Steps', 
                        items: [
                            { text: 'Setup Repo', isCompleted: true },
                            { text: 'Code Header', isCompleted: false }
                        ] 
                    }
                ]
            });
            console.log('✅ Seeded: Tasks with Dependencies, Checklists, and Multiple Assignees');
        }
    }

    // 6. Seed Daily Updates (NEW FEATURE INTEGRATION)
    if (project && manager && employee) {
       const updateExists = await DailyUpdate.findOne({ employeeId: employee._id });
       if (!updateExists) {
          // 6a. Draft Update
          await DailyUpdate.create({
             employeeId: employee._id,
             managerId: manager._id,
             projectId: project._id,
             date: new Date(),
             hours: 4,
             workDone: 'Started researching UI libraries',
             status: 'DRAFT'
          });

          // 6b. Pending (Submitted) Update (Yesterday)
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          await DailyUpdate.create({
             employeeId: employee._id,
             managerId: manager._id,
             projectId: project._id,
             date: yesterday,
             hours: 8,
             workDone: 'Implemented Login API',
             status: 'PENDING',
             submittedAt: new Date()
          });

          // 6c. Reviewed Update (2 days ago)
          const twoDaysAgo = new Date();
          twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
          await DailyUpdate.create({
             employeeId: employee._id,
             managerId: manager._id,
             projectId: project._id,
             date: twoDaysAgo,
             hours: 7.5,
             workDone: 'Database Schema Design',
             status: 'REVIEWED',
             submittedAt: twoDaysAgo,
             reviewedBy: manager._id,
             reviewedAt: new Date(),
             managerComment: 'Good job on the schema normalization.'
          });

          console.log('✅ Seeded: Daily Updates (Draft, Pending, Reviewed)');
       }
    }

  } catch (error) {
    console.error('❌ Seeding Failed:', error);
  }
};