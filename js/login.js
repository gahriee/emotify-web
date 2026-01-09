document.addEventListener('DOMContentLoaded', function() {
    const authError = localStorage.getItem('authError');
    if (authError) {
        const warningMessage = document.getElementById('warning-message');
        warningMessage.textContent = authError;
        warningMessage.style.display = 'block';
        localStorage.removeItem('authError');
    }
    
    firebase.auth().onAuthStateChanged(async function(user) {
        if (user) {
            try {
                const isAdmin = await checkAdminRole(user);
                if (isAdmin) {
                    window.location.href = 'dashboard.html';
                } else {
                    await firebase.auth().signOut();
                    const errorMessage = document.getElementById('warning-message');
                    errorMessage.textContent = "You don't have permission to access the admin panel.";
                    errorMessage.style.display = 'block';
                }
            } catch (error) {
                console.error("Error checking admin role:", error);
            }
        }
    });
    
    async function checkAdminRole(user) {
        try {
            const db = firebase.firestore();
            
            const employeeSnapshot = await db.collection('employees')
                .where('email', '==', user.email)
                .where('status', '==', 'active')
                .get();
            
            if (!employeeSnapshot.empty) {
                const employee = employeeSnapshot.docs[0].data();
                return employee.role === 'admin' || employee.role === 'manager';
            }
            
            const studentSnapshot = await db.collection('students')
                .where('email', '==', user.email)
                .get();
            
            if (!studentSnapshot.empty) {
                return false;
            }
            
            return false;
        } catch (error) {
            console.error("Error checking admin status:", error);
            return false;
        }
    }
    
    document.getElementById('login-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMessage = document.getElementById('error-message');
        const warningMessage = document.getElementById('warning-message');
        
        errorMessage.style.display = 'none';
        warningMessage.style.display = 'none';
        
        const submitButton = this.querySelector('button[type="submit"]');
        const originalText = submitButton.textContent;
        submitButton.textContent = 'Logging in...';
        submitButton.disabled = true;
        
        try {
            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            const isAdmin = await checkAdminRole(user);
            
            if (isAdmin) {
                await auditLogger.logUserLogin(email);
                window.location.href = 'dashboard.html';
            } else {
                await firebase.auth().signOut();
                warningMessage.textContent = "You don't have permission to access the admin panel.";
                warningMessage.style.display = 'block';
                
                submitButton.textContent = originalText;
                submitButton.disabled = false;
            }
        } catch (error) {
            submitButton.textContent = originalText;
            submitButton.disabled = false;
            
            let errorMsg = "";
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMsg = "No account found with this email. Please check your email or use the default admin account.";
                    break;
                case 'auth/wrong-password':
                    errorMsg = "Incorrect password. Please try again or use the default admin credentials.";
                    break;
                case 'auth/invalid-email':
                    errorMsg = "Please enter a valid email address.";
                    break;
                case 'auth/user-disabled':
                    errorMsg = "This account has been disabled. Please contact an administrator.";
                    break;
                case 'auth/too-many-requests':
                    errorMsg = "Too many unsuccessful login attempts. Please try again later.";
                    break;
                default:
                    errorMsg = error.message || "An error occurred during login. Please try again.";
            }
            
            errorMessage.textContent = errorMsg;
            errorMessage.style.display = 'block';
            console.error("Login error:", error.code, error.message);
        }
    });
}); 