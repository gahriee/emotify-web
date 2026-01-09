document.addEventListener('DOMContentLoaded', function() {
    initializeAuthenticatedPage(function(user) {
        showDashboard(user);
        loadDashboardData();
        setupLogout('logout-button');
    });
    
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.add('active');
    
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 991) {
            const sidebar = document.querySelector('.sidebar');
            
            if (sidebar.classList.contains('active') && 
                !sidebar.contains(e.target)) {
                sidebar.classList.remove('active');
                document.body.classList.remove('sidebar-open');
            }
        }
    });
    
    function showDashboard(user) {
        document.getElementById('loading-screen').style.display = 'none';
        
        document.getElementById('dashboard-content').style.display = 'block';
        
        document.getElementById('user-email').textContent = user.email;
        
        const userDetailsList = document.getElementById('user-details');
        userDetailsList.innerHTML = `
            <li><strong>Email:</strong> ${user.email || 'Not provided'}</li>
            <li><strong>UID:</strong> ${user.uid}</li>
            <li><strong>Email Verified:</strong> ${user.emailVerified ? 'Yes' : 'No'}</li>
            <li><strong>Last Login:</strong> ${new Date(user.metadata.lastSignInTime).toLocaleString()}</li>
            <li><strong>Account Created:</strong> ${new Date(user.metadata.creationTime).toLocaleString()}</li>
        `;
    }
    
    async function loadDashboardData() {
        const db = firebase.firestore();
        
        try {
            await checkAuditLogsIndex();
            
            const studentsSnapshot = await db.collection('students').get();
            const totalStudents = studentsSnapshot.size;
            const activeStudents = studentsSnapshot.docs.filter(doc => doc.data().status === 'active').length;
            const inactiveStudents = totalStudents - activeStudents;
            
            document.getElementById('students-count').textContent = totalStudents;
            document.getElementById('students-status').textContent = `${activeStudents} active students`;
            document.getElementById('students-status').className = 'stat-change change-up';
            
            document.getElementById('active-students-count').textContent = activeStudents;
            const activePercentage = totalStudents > 0 ? Math.round((activeStudents / totalStudents) * 100) : 0;
            document.getElementById('active-students-status').textContent = `${activePercentage}% of total students`;
            document.getElementById('active-students-status').className = 'stat-change change-up';
            
            document.querySelector('#students-card .spinner-sm').style.display = 'none';
            document.querySelector('#active-students-card .spinner-sm').style.display = 'none';
            
            const emotionsSnapshot = await db.collection('emotions').get();
            const totalEmotions = emotionsSnapshot.size;
            
            document.getElementById('emotions-count').textContent = totalEmotions;
            document.getElementById('emotions-status').textContent = `${totalEmotions} emotions tracked`;
            document.getElementById('emotions-status').className = 'stat-change change-up';
            
            document.querySelector('#emotions-card .spinner-sm').style.display = 'none';
            
            const recommendationsSnapshot = await db.collection('recommendations').get();
            const totalRecommendations = recommendationsSnapshot.size;
            
            document.getElementById('recommendations-count').textContent = totalRecommendations;
            document.getElementById('recommendations-status').textContent = `${totalRecommendations} total recommendations`;
            document.getElementById('recommendations-status').className = 'stat-change change-up';
            
            document.querySelector('#recommendations-card .spinner-sm').style.display = 'none';
            
            const emotionTracking = await db.collection('emotion_tracking').get();
            
            const emotionCounts = {};
            
            emotionTracking.forEach(doc => {
                const data = doc.data();
                if (data.emotionId) {
                    emotionCounts[data.emotionId] = (emotionCounts[data.emotionId] || 0) + 1;
                }
            });
            
            const emotionData = [];
            const emotionLabels = [];
            const emotionColors = [];
            const emotionIcons = {};
            
            await Promise.all(emotionsSnapshot.docs.map(async doc => {
                const emotion = doc.data();
                const emotionId = doc.id;
                emotionLabels.push(emotion.name);
                emotionIcons[emotionId] = emotion.icon || '😐';
                
                const count = emotionCounts[emotionId] || 0;
                emotionData.push(count);
                
                switch(emotion.name.toLowerCase()) {
                    case 'happy':
                        emotionColors.push('rgba(251, 191, 36, 0.8)');
                        break;
                    case 'sad':
                        emotionColors.push('rgba(96, 165, 250, 0.8)');
                        break;
                    case 'angry':
                        emotionColors.push('rgba(248, 113, 113, 0.8)');
                        break;
                    case 'stressed':
                        emotionColors.push('rgba(167, 139, 250, 0.8)');
                        break;
                    case 'surprised':
                        emotionColors.push('rgba(110, 231, 183, 0.8)');
                        break;
                    case 'afraid':
                        emotionColors.push('rgba(251, 146, 60, 0.8)');
                        break;
                    default:
                        const r = Math.floor(Math.random() * 200) + 55;
                        const g = Math.floor(Math.random() * 200) + 55;
                        const b = Math.floor(Math.random() * 200) + 55;
                        emotionColors.push(`rgba(${r}, ${g}, ${b}, 0.8)`);
                }
            }));
            
            let emotionHTML = '';
            emotionsSnapshot.docs.forEach((doc, index) => {
                const emotion = doc.data();
                const emotionId = doc.id;
                const emotionClass = emotion.name.toLowerCase().replace(/\s+/g, '-');
                const count = emotionCounts[emotionId] || 0;
                
                emotionHTML += `
                    <div class="emotion-item ${emotionClass}">
                        <span class="emotion-icon">${emotion.icon || '😐'}</span>
                        <div class="emotion-count">${count}</div>
                        <div class="emotion-name">${emotion.name}</div>
                    </div>
                `;
            });
            
            document.getElementById('emotion-distribution').innerHTML = emotionHTML || '<div class="no-data">No emotion data available</div>';
            
            if (emotionLabels.length > 0) {
                createEmotionsChart(emotionLabels, emotionData, emotionColors);
            }
            
            loadRecentActivity();
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            alert('Error loading dashboard data. Please check the console for details.');
        }
    }
    
    function createEmotionsChart(labels, data, colors) {
        const ctx = document.getElementById('emotionsChart').getContext('2d');
        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Emotion Count',
                    data: data,
                    backgroundColor: colors,
                    borderColor: colors.map(color => color.replace('0.8', '1')),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            title: function(items) {
                                return items[0].label;
                            },
                            label: function(item) {
                                return `Count: ${item.raw}`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    async function loadRecentActivity() {
        const activityList = document.getElementById('activity-list');
        activityList.innerHTML = '<li class="activity-item"><div class="activity-icon"><i class="fas fa-spinner fa-spin"></i></div><div class="activity-content"><div class="activity-title">Loading activity...</div></div></li>';
        
        try {
            const db = firebase.firestore();
            let auditLogs;
            try {
                auditLogs = await db.collection('audit_logs')
                    .orderBy('timestamp', 'desc')
                    .limit(5)
                    .get();
            } catch (indexError) {
                console.error("Index error:", indexError);
                activityList.innerHTML = `
                    <li class="activity-item">
                        <div class="activity-icon">
                            <i class="fas fa-exclamation-triangle" style="color: #f59e0b;"></i>
                        </div>
                        <div class="activity-content">
                            <div class="activity-title">Audit logs index needs to be created</div>
                            <div class="activity-time">Check browser console for the link to create the index</div>
                        </div>
                    </li>`;
                return;
            }
            
            if (auditLogs.empty) {
                activityList.innerHTML = '<li class="activity-item">No recent activity found</li>';
                return;
            }
            
            let activityHTML = '';
            
            auditLogs.forEach(doc => {
                const activity = doc.data();
                let iconClass = '';
                
                switch(activity.module) {
                    case 'students':
                        iconClass = 'fa-user-graduate';
                        break;
                    case 'emotions':
                        iconClass = 'fa-smile';
                        break;
                    case 'recommendations':
                        iconClass = 'fa-lightbulb';
                        break;
                    case 'authentication':
                        iconClass = activity.action === 'login' ? 'fa-sign-in-alt' : 'fa-sign-out-alt';
                        break;
                    default:
                        iconClass = 'fa-info-circle';
                }
                
                const timestamp = activity.timestamp ? activity.timestamp.toDate() : new Date();
                const timeAgo = getTimeAgo(timestamp);
                
                activityHTML += `
                    <li class="activity-item">
                        <div class="activity-icon">
                            <i class="fas ${iconClass}"></i>
                        </div>
                        <div class="activity-content">
                            <div class="activity-title">${activity.description || 'Activity recorded'}</div>
                            <div class="activity-time">${timeAgo} by ${activity.user?.email || 'Unknown user'}</div>
                        </div>
                    </li>
                `;
            });
            
            activityList.innerHTML = activityHTML;
        } catch (error) {
            console.error("Error loading activity:", error);
            activityList.innerHTML = '<li class="activity-item">Error loading activity data</li>';
        }
    }
    
    function getTimeAgo(date) {
        const seconds = Math.floor((new Date() - date) / 1000);
        
        let interval = Math.floor(seconds / 31536000);
        if (interval > 1) return interval + ' years ago';
        
        interval = Math.floor(seconds / 2592000);
        if (interval > 1) return interval + ' months ago';
        
        interval = Math.floor(seconds / 86400);
        if (interval > 1) return interval + ' days ago';
        
        interval = Math.floor(seconds / 3600);
        if (interval > 1) return interval + ' hours ago';
        
        interval = Math.floor(seconds / 60);
        if (interval > 1) return interval + ' minutes ago';
        
        return Math.floor(seconds) + ' seconds ago';
    }
    
    async function checkAuditLogsIndex() {
        try {
            const db = firebase.firestore();
            
            await db.collection('audit_logs')
                .where('action', '==', 'create')
                .orderBy('timestamp', 'desc')
                .limit(1)
                .get();
            
            console.log("Audit logs index is properly configured");
        } catch (error) {
            console.error("Audit logs index error:", error);
            
            if (error.code === 'failed-precondition' && error.message.includes('requires an index')) {
                const urlMatch = error.message.match(/https:\/\/console\.firebase\.google\.com\/[^\s]+/);
                const indexUrl = urlMatch ? urlMatch[0] : null;
                
                if (indexUrl) {
                    const notification = document.createElement('div');
                    notification.style.position = 'fixed';
                    notification.style.bottom = '20px';
                    notification.style.right = '20px';
                    notification.style.backgroundColor = '#f8f9fa';
                    notification.style.border = '1px solid #ddd';
                    notification.style.borderLeft = '4px solid #f59e0b';
                    notification.style.padding = '15px 20px';
                    notification.style.borderRadius = '4px';
                    notification.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
                    notification.style.zIndex = '9999';
                    notification.style.maxWidth = '400px';
                    
                    notification.innerHTML = `
                        <div style="font-weight:600; margin-bottom:8px; display:flex; align-items:center;">
                            <i class="fas fa-exclamation-triangle" style="color:#f59e0b; margin-right:8px;"></i>
                            Firestore Index Required
                        </div>
                        <p style="margin-bottom:10px; font-size:0.9rem;">
                            The audit logs filtering requires a composite index. Click the button below to create it:
                        </p>
                        <div style="text-align:right;">
                            <a href="${indexUrl}" target="_blank" style="display:inline-block; background:#4361ee; color:white; padding:8px 16px; text-decoration:none; border-radius:4px; font-weight:500;">Create Index</a>
                            <button id="close-notification" style="background:transparent; border:none; padding:8px; cursor:pointer; color:#666;">Dismiss</button>
                        </div>
                    `;
                    
                    document.body.appendChild(notification);
                    
                    document.getElementById('close-notification').addEventListener('click', function() {
                        notification.style.display = 'none';
                    });
                }
            }
        }
    }
});