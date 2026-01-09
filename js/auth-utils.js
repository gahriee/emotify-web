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

function protectAdminPage() {
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            checkAdminRole(user)
                .then(isAdmin => {
                    if (!isAdmin) {
                        localStorage.setItem('authError', 'You do not have admin privileges to access this page.');
                        window.location.href = 'login.html';
                    }
                })
                .catch(error => {
                    console.error('Error checking admin role:', error);
                    localStorage.setItem('authError', 'Error verifying your access privileges. Please try again.');
                    window.location.href = 'login.html';
                });
        } else {
            window.location.href = 'login.html';
        }
    });
}

async function initializeAuthenticatedPage(initFunction) {
    firebase.auth().onAuthStateChanged(async function(user) {
        if (user) {
            try {
                const isAdmin = await checkAdminRole(user);
                if (isAdmin) {
                    if (typeof initFunction === 'function') {
                        initFunction(user);
                    }
                } else {
                    localStorage.setItem('authError', 'You do not have admin privileges to access this page.');
                    window.location.href = 'login.html';
                }
            } catch (error) {
                console.error('Error checking admin role:', error);
                localStorage.setItem('authError', 'Error verifying your access privileges. Please try again.');
                window.location.href = 'login.html';
            }
        } else {
            window.location.href = 'login.html';
        }
    });
}

function setupLogout(buttonId) {
    document.getElementById(buttonId || 'logout-button').addEventListener('click', function() {
        const userEmail = firebase.auth().currentUser?.email || 'Unknown user';
        
        auditLogger.logUserLogout(userEmail)
            .then(() => {
                return firebase.auth().signOut();
            })
            .then(function() {
                window.location.href = 'login.html';
            })
            .catch(function(error) {
                console.error('Logout error:', error);
                alert('Error logging out: ' + error.message);
            });
    });
}