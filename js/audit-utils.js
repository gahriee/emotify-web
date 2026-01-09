class AuditLogger {
    constructor() {
        this.db = firebase.firestore();
        this.auditCollection = this.db.collection('audit_logs');
    }

    async logAction(action, module, description, details = {}) {
        try {
            const user = firebase.auth().currentUser;
            
            if (!user) {
                console.error('No user logged in. Cannot log audit action.');
                return;
            }
            
            const auditData = {
                action: action,
                module: module,
                description: description,
                details: details,
                user: {
                    uid: user.uid,
                    email: user.email
                },
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                userAgent: navigator.userAgent,
                ipAddress: 'Captured server-side'
            };
            
            return await this.auditCollection.add(auditData);
        } catch (error) {
            console.error('Error logging audit action:', error);
            return Promise.resolve();
        }
    }

    async getAuditLogs(filters = {}, limit = 100) {
        try {
            // Start with a simple query that just sorts by timestamp
            // This avoids complex composite index requirements
            let query = this.auditCollection.orderBy('timestamp', 'desc');
            
            // Only apply the date filters to the Firestore query since timestamps can be indexed easily
            if (filters.dateFrom) {
                query = query.where('timestamp', '>=', filters.dateFrom);
            }
            
            if (filters.dateTo) {
                query = query.where('timestamp', '<=', filters.dateTo);
            }
            
            // Get the logs
            const snapshot = await query.get();
            const logs = [];
            
            // Process and filter logs on the client side
            snapshot.forEach(doc => {
                const logData = doc.data();
                
                // Apply remaining filters client-side
                let matchesFilters = true;
                
                if (filters.module && logData.module !== filters.module) {
                    matchesFilters = false;
                }
                
                if (filters.action && logData.action !== filters.action) {
                    matchesFilters = false;
                }
                
                if (filters.user && (!logData.user || logData.user.email !== filters.user)) {
                    matchesFilters = false;
                }
                
                if (matchesFilters) {
                    logs.push({
                        id: doc.id,
                        ...logData
                    });
                }
            });
            
            // Return logs (up to the limit)
            return logs.slice(0, limit);
        } catch (error) {
            console.error('Error fetching audit logs:', error);
            return [];
        }
    }

    logStudentCreated(studentId, studentName, details = {}) {
        return this.logAction('create', 'students', `Added new student: ${studentName}`, {
            studentId,
            studentName,
            ...details
        });
    }

    logStudentUpdated(studentId, studentName, details = {}) {
        return this.logAction('update', 'students', `Updated student: ${studentName}`, {
            studentId,
            studentName,
            ...details
        });
    }

    logStudentArchived(studentId, studentName, details = {}) {
        return this.logAction('archive', 'students', `Archived student: ${studentName}`, {
            studentId,
            studentName,
            ...details
        });
    }

    logStudentReactivated(studentId, studentName, details = {}) {
        return this.logAction('reactivate', 'students', `Reactivated student: ${studentName}`, {
            studentId,
            studentName,
            ...details
        });
    }

    logEmotionCreated(emotionId, emotionName, details = {}) {
        return this.logAction('create', 'emotions', `Added new emotion: ${emotionName}`, {
            emotionId,
            emotionName,
            ...details
        });
    }

    logEmotionUpdated(emotionId, emotionName, details = {}) {
        return this.logAction('update', 'emotions', `Updated emotion: ${emotionName}`, {
            emotionId,
            emotionName,
            ...details
        });
    }

    logEmotionDeleted(emotionId, emotionName, details = {}) {
        return this.logAction('delete', 'emotions', `Deleted emotion: ${emotionName}`, {
            emotionId,
            emotionName,
            ...details
        });
    }

    logRecommendationCreated(recId, title, emotionName, details = {}) {
        return this.logAction('create', 'recommendations', `Added new recommendation: ${title}`, {
            recommendationId: recId,
            title,
            emotionName,
            ...details
        });
    }

    logRecommendationUpdated(recId, title, emotionName, details = {}) {
        return this.logAction('update', 'recommendations', `Updated recommendation: ${title}`, {
            recommendationId: recId,
            title,
            emotionName,
            ...details
        });
    }

    logRecommendationDeleted(recId, title, details = {}) {
        return this.logAction('delete', 'recommendations', `Deleted recommendation: ${title}`, {
            recommendationId: recId,
            title,
            ...details
        });
    }

    logUserLogin(email) {
        return this.logAction('login', 'authentication', `User login: ${email}`, {
            email
        });
    }

    logUserLogout(email) {
        return this.logAction('logout', 'authentication', `User logout: ${email}`, {
            email
        });
    }
    
    logEmployeeCreated(employeeId, employeeName, details = {}) {
        return this.logAction('create', 'employees', `Added new employee: ${employeeName}`, {
            employeeId,
            employeeName,
            ...details
        });
    }
    
    logEmployeeUpdated(employeeId, employeeName, details = {}) {
        return this.logAction('update', 'employees', `Updated employee: ${employeeName}`, {
            employeeId,
            employeeName,
            ...details
        });
    }
    
    logEmployeeStatusChanged(employeeId, employeeName, status, details = {}) {
        const action = status === 'active' ? 'reactivate' : 'archive';
        const actionText = status === 'active' ? 'Activated' : 'Disabled';
        
        return this.logAction(action, 'employees', `${actionText} employee: ${employeeName}`, {
            employeeId,
            employeeName,
            status,
            ...details
        });
    }
}

const auditLogger = new AuditLogger();