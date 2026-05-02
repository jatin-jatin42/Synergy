
const BASE_URL = 'http://localhost:8000/api';

async function request(method, endpoint, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    console.log(`\n🔹 ${method} ${endpoint}`);
    try {
        const res = await fetch(`${BASE_URL}${endpoint}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined
        });

        const contentType = res.headers.get("content-type");
        let data = null;
        if (contentType && contentType.indexOf("application/json") !== -1) {
             data = await res.json();
        } else {
             data = await res.text();
        }

        if (!res.ok) {
            console.log(`   ❌ Status: ${res.status}`);
            console.log(`   Response:`, data);
            return { error: true, status: res.status, data };
        }

        console.log(`   ✅ Status: ${res.status}`);
        return { error: false, status: res.status, data };
    } catch (err) {
        console.error(`   ❌ Network Error:`, err.message);
        return { error: true, message: err.message };
    }
}

async function getAuth(name, email, role, password = 'password123') {
    // Try Register
    let res = await request('POST', '/auth/register', { name, email, password, role });
    
    // If conflict (409) OR no token in 201 response, try Login
    if (res.error || !res.data.token) {
        console.log(`   ⚠️ Register success but no token (or conflict), trying Login...`);
        res = await request('POST', '/auth/login', { email, password });
    }

    if (res.error) {
        console.error(`   ❌ Authentication failed for ${email}`);
        process.exit(1);
    }
    
    // Config: sometimes token is top level, sometimes in 'synergy_user'. 
    // Instructions say "Copy the token from the response".
    // Usually response is { token: "...", user: { ... } }
    const token = res.data.token;
    const user = res.data.user; 
    
    if (!token) {
        console.error(`   ❌ No token found in response`);
        console.log(res.data);
        process.exit(1);
    }
    console.log(`   🔑 Got token for ${role}`);
    return { token, user };
}

async function main() {
    console.log("🚀 Starting System Test...");

    // --- PHASE 1: AUTH ---
    console.log("\n--- PHASE 1: Authentication ---");
    const admin = await getAuth("Admin User", "admin@test.com", "ADMIN");
    const manager = await getAuth("Manager Mike", "manager@test.com", "MANAGER");
    const employee = await getAuth("Emma Employee", "employee@test.com", "EMPLOYEE");

    const ADMIN_TOKEN = admin.token;
    const MANAGER_TOKEN = manager.token;
    const MANAGER_ID = manager.user._id || manager.user.id;
    const EMPLOYEE_ID = employee.user._id || employee.user.id;

    console.log(`   📝 Manager ID: ${MANAGER_ID}`);
    console.log(`   📝 Employee ID: ${EMPLOYEE_ID}`);

    // --- PHASE 2: PROJECTS ---
    console.log("\n--- PHASE 2: Project Management ---");
    
    // Cleanup: Check for existing project and delete
    const allProjRes = await request('GET', '/projects', null, ADMIN_TOKEN);
    if (!allProjRes.error && Array.isArray(allProjRes.data)) {
        const existing = allProjRes.data.find(p => p.key === 'WEB');
        if (existing) {
             console.log(`   ⚠️ Found existing project ${existing._id}, deleting...`);
             await request('DELETE', `/projects/${existing._id}`, null, ADMIN_TOKEN);
        }
    }

    // 1. Create Project
    const projRes = await request('POST', '/projects', {
        name: "Website Redesign",
        key: "WEB",
        description: "Overhaul of the main company website.",
        priority: "HIGH",
        status: "PLANNING",
        startDate: "2025-01-01",
        endDate: "2025-03-01",
        assignedManagerId: MANAGER_ID,
        customFieldDefinitions: [
            { name: "Budget", type: "NUMBER" },
            { name: "Platform", type: "DROPDOWN", options: ["Mobile", "Desktop", "Both"] }
        ]
    }, ADMIN_TOKEN);

    if (projRes.error) process.exit(1);
    const PROJECT_ID = projRes.data._id;
    // Find the definition ID for 'Platform'
    const platformDef = projRes.data.customFieldDefinitions.find(d => d.name === 'Platform');
    const FIELD_DEF_ID = platformDef?._id;

    console.log(`   📝 Project Created: ${PROJECT_ID}`);
    console.log(`   📝 Field Def ID: ${FIELD_DEF_ID}`);

    // 2. Get All Projects
    await request('GET', '/projects', null, ADMIN_TOKEN);

    // 3. Update Project
    await request('PUT', `/projects/${PROJECT_ID}`, {
        status: "ONGOING",
        priority: "CRITICAL"
    }, ADMIN_TOKEN);

    // --- PHASE 3: TASKS ---
    console.log("\n--- PHASE 3: Task Management ---");

    // 1. Create Blocking Task A
    const taskARes = await request('POST', '/tasks', {
        projectId: PROJECT_ID,
        title: "Design Mockups (Task A)",
        description: "Create Figma designs.",
        priority: "HIGH",
        status: "TODO",
        assigneeIds: [MANAGER_ID],
        startDate: "2025-01-02",
        dueDate: "2025-01-05",
        estimatedHours: 10,
        customFieldValues: FIELD_DEF_ID ? [
            { fieldDefinitionId: FIELD_DEF_ID, value: "Desktop" }
        ] : []
    }, MANAGER_TOKEN);
    
    const TASK_A_ID = taskARes.data?._id;
    console.log(`   📝 Task A Created: ${TASK_A_ID}`);

    // 2. Create Dependent Task B
    const taskBRes = await request('POST', '/tasks', {
        projectId: PROJECT_ID,
        title: "Develop Frontend (Task B)",
        description: "Implement the designs.",
        priority: "MEDIUM",
        status: "TODO",
        assigneeIds: [EMPLOYEE_ID, MANAGER_ID],
        dependencies: TASK_A_ID ? [
            { dependentTaskId: TASK_A_ID, relationType: "WAITING_ON" }
        ] : [],
        checklists: [
            { title: "Development Steps", items: [{ text: "Setup React Repo", isCompleted: true }, { text: "Install Tailwind", isCompleted: false }] }
        ]
    }, MANAGER_TOKEN);

    const TASK_B_ID = taskBRes.data?._id;
    console.log(`   📝 Task B Created: ${TASK_B_ID}`);

    // 3. Test Dependency Logic (Expect Failure)
    if (TASK_B_ID) {
        console.log("   👉 Testing Dependency Logic (Should Fail)...");
        const depFailRes = await request('PUT', `/tasks/${TASK_B_ID}`, {
            status: "DONE"
        }, MANAGER_TOKEN);
        
        if (depFailRes.error && depFailRes.status === 400) {
            console.log("   ✅ Dependency Logic Verified: Task update rejected as expected.");
        } else {
            console.log("   ❌ Dependency Logic Failed: Task update should have been rejected!");
        }
    }

    // 4. Create Subtask
    if (TASK_B_ID) {
        await request('POST', '/tasks', {
            projectId: PROJECT_ID,
            parentTaskId: TASK_B_ID,
            title: "Fix CSS Bug (Subtask of B)",
            assigneeIds: [EMPLOYEE_ID],
            priority: "LOW"
        }, MANAGER_TOKEN);
    }

    // 5. Get Tasks
    await request('GET', `/tasks?projectId=${PROJECT_ID}`, null, MANAGER_TOKEN);

    // --- CLEANUP ---
    console.log("\n--- CLEANUP: Delete Project ---");
    // 4. Delete Project (from Phase 2, done at end)
    await request('DELETE', `/projects/${PROJECT_ID}`, null, ADMIN_TOKEN);

    console.log("\n✅ Test Suite Completed.");
}

main();
