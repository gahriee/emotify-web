/**
 * Default Admin Initialization Script
 * This script checks if an admin user exists and creates one if not found
 */

const DEFAULT_ADMIN_EMAIL = "admin@emotify.com";
const DEFAULT_ADMIN_PASSWORD = "admin123";

async function checkAdminExists() {
    try {
        const db = firebase.firestore();
        const employeesRef = db.collection('employees');
        const snapshot = await employeesRef
            .where('role', '==', 'admin')
            .where('status', '==', 'active')
            .limit(1)
            .get();
            
        return !snapshot.empty;
    } catch (error) {
        console.error("Error checking for existing admins:", error);
        return false;
    }
}

async function createDefaultAdmin() {
    try {
        console.log("Checking for existing admin users...");
        const adminExists = await checkAdminExists();
        
        if (!adminExists) {
            console.log("No admin users found. Creating default admin...");
            
            let userCredential;
            try {
                userCredential = await firebase.auth().createUserWithEmailAndPassword(
                    DEFAULT_ADMIN_EMAIL, 
                    DEFAULT_ADMIN_PASSWORD
                );
            } catch (authError) {
                if (authError.code === 'auth/email-already-in-use') {
                    console.log("Admin email exists in Auth but not in Firestore. Signing in...");
                    userCredential = await firebase.auth().signInWithEmailAndPassword(
                        DEFAULT_ADMIN_EMAIL,
                        DEFAULT_ADMIN_PASSWORD
                    );
                } else {
                    throw authError;
                }
            }
            
            const db = firebase.firestore();
            await db.collection('employees').add({
                name: "System Administrator",
                email: DEFAULT_ADMIN_EMAIL,
                role: "admin",
                status: "active",
                uid: userCredential.user.uid,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            console.log("Default admin user created successfully!");
            console.log("Email: " + DEFAULT_ADMIN_EMAIL);
            console.log("Password: " + DEFAULT_ADMIN_PASSWORD);
            console.log("IMPORTANT: Please change this password after first login.");
            
            await firebase.auth().signOut();
        } else {
            console.log("Admin users already exist. Skipping default admin creation.");
        }
    } catch (error) {
        console.error("Error creating default admin:", error);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        createDefaultAdmin();
    }, 1000);
}); 