
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.model';
import jwt from 'jsonwebtoken';

dotenv.config();

const getIds = async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing');
    await mongoose.connect(process.env.MONGO_URI);

    // Get Admin for Token
    const admin = await User.findOne({ role: 'ADMIN' });
    if (!admin) {
        // Fallback if no admin, look for manager to be admin
         const mgr = await User.findOne({ role: 'MANAGER' });
         if(!mgr) throw new Error('No Admin found to generate token');
         // We'll use manager as admin for token if needed, but perfer admin
    }

    // Get Manager for Project Assignment
    let manager = await User.findOne({ role: 'MANAGER' });
    if (!manager) {
        manager = await User.create({
            name: 'Manager Mike',
            email: 'manager@synergy.com',
            password: 'password123',
            role: 'MANAGER',
            active: true
        });
    }

    // Get Employee
    let employee = await User.findOne({ email: 'employee@synergy.com' });
    if (!employee) {
        employee = await User.create({
            name: 'Employee One',
            email: 'employee@synergy.com',
            password: 'password123',
            role: 'EMPLOYEE',
            active: true
        });
    }

    // Generate Token (Always use Manager for project creation test)
    const signer = manager;
    const token = jwt.sign(
        { id: signer._id, role: signer.role },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '1d' }
    );

    console.log(`MANAGER_TOKEN=${token}`);
    console.log(`MANAGER_ID=${manager._id}`);
    console.log(`EMPLOYEE_ID=${employee._id}`);

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

getIds();
