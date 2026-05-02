
const mongoose = require('mongoose');

const uri = "mongodb://localhost:27017/synergy";

async function run() {
    try {
        console.log("Connecting to Mongo...");
        await mongoose.connect(uri);
        console.log("Connected.");

        const db = mongoose.connection.db;
        const users = db.collection('users');

        // Fix Admin
        const adminRes = await users.updateOne(
            { email: 'admin@test.com' },
            { $set: { role: 'ADMIN' } }
        );
        console.log(`Updated Admin Role: ${adminRes.matchedCount} found, ${adminRes.modifiedCount} modified`);

        // Fix Manager
        const managerUser = await users.findOne({ email: 'manager@test.com' });
        const managerRes = await users.updateOne(
            { email: 'manager@test.com' },
            { $set: { role: 'MANAGER' } }
        );
        console.log(`Updated Manager Role: ${managerRes.matchedCount} found, ${managerRes.modifiedCount} modified`);

        // Fix Employee (Assign Manager)
        if (managerUser) {
             const empRes = await users.updateOne(
                { email: 'employee@test.com' },
                { $set: { role: 'EMPLOYEE', managerId: managerUser._id } }
             );
             console.log(`Updated Employee Manager: ${empRes.matchedCount} found, ${empRes.modifiedCount} modified`);
        }

        process.exit(0);
    } catch (e) {
        console.error("Error:", e);
        process.exit(1);
    }
}

run();
