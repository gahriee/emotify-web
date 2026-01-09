document.addEventListener('DOMContentLoaded', function() {
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            showPage();
            loadAuditLogs();
        } else {
            window.location.href = 'login.html';
        }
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
    
    let currentPage = 1;
    const logsPerPage = 20;
    let totalLogs = 0;
    let currentFilters = {};
    
    function showPage() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('page-content').style.display = 'block';
    }
    
    async function loadAuditLogs(filters = {}, page = 1) {
        const tableBody = document.getElementById('audit-logs-table-body');
        currentPage = page;
        currentFilters = filters;
        
        const hasComplexFilters = filters.module || filters.action || filters.user;
        if (hasComplexFilters) {
            showFilteringNotice();
        } else {
            hideFilteringNotice();
        }
        
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="loading-data">
                    <div style="text-align: center; padding: 2rem;">
                        <div class="spinner" style="margin: 0 auto;"></div>
                        <p>Loading audit logs...</p>
                    </div>
                </td>
            </tr>
        `;
        
        try {
            if (filters.dateFrom) {
                const fromDate = new Date(filters.dateFrom);
                filters.dateFrom = firebase.firestore.Timestamp.fromDate(fromDate);
            }
            
            if (filters.dateTo) {
                const toDate = new Date(filters.dateTo);
                toDate.setHours(23, 59, 59, 999);
                filters.dateTo = firebase.firestore.Timestamp.fromDate(toDate);
            }
            
            const logs = await auditLogger.getAuditLogs(filters, logsPerPage * 10);
            totalLogs = logs.length;
            
            const startIndex = (page - 1) * logsPerPage;
            const endIndex = startIndex + logsPerPage;
            const paginatedLogs = logs.slice(startIndex, endIndex);
            
            if (paginatedLogs.length === 0) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="6">
                            <div class="empty-state">
                                <i class="fas fa-search"></i>
                                <h3>No audit logs found</h3>
                                <p>Try changing your filters or check back later once more activities have been logged.</p>
                            </div>
                        </td>
                    </tr>
                `;
            } else {
                let html = '';
                
                paginatedLogs.forEach((log) => {
                    const timestamp = log.timestamp ? new Date(log.timestamp.toDate()).toLocaleString() : 'N/A';
                    const actionIconClass = `icon-${log.action}`;
                    const actionBadgeClass = `badge-${log.action}`;
                    const moduleBadgeClass = `badge-${log.module}`;
                    
                    let actionIcon = '';
                    switch (log.action) {
                        case 'create':
                            actionIcon = 'fa-plus-circle';
                            break;
                        case 'update':
                            actionIcon = 'fa-edit';
                            break;
                        case 'delete':
                            actionIcon = 'fa-trash-alt';
                            break;
                        case 'archive':
                            actionIcon = 'fa-archive';
                            break;
                        case 'reactivate':
                            actionIcon = 'fa-undo';
                            break;
                        case 'login':
                            actionIcon = 'fa-sign-in-alt';
                            break;
                        case 'logout':
                            actionIcon = 'fa-sign-out-alt';
                            break;
                        default:
                            actionIcon = 'fa-info-circle';
                    }
                    
                    const detailsStr = JSON.stringify(log.details, null, 2);
                    
                    html += `
                        <tr class="audit-row" data-id="${log.id}">
                            <td>
                                <div class="action-icon ${actionIconClass}">
                                    <i class="fas ${actionIcon}"></i>
                                </div>
                                <span class="badge ${actionBadgeClass}">${log.action}</span>
                            </td>
                            <td>${log.description}</td>
                            <td><span class="badge ${moduleBadgeClass}">${log.module}</span></td>
                            <td class="user-email">${log.user ? log.user.email : 'System'}</td>
                            <td class="timestamp">${timestamp}</td>
                            <td>
                                <button class="toggle-details btn-secondary" style="padding: 5px 8px; font-size: 0.8rem;">
                                    <i class="fas fa-chevron-down"></i> Details
                                </button>
                            </td>
                        </tr>
                        <tr class="audit-details-row">
                            <td colspan="6">
                                <div class="audit-details">
                                    <div class="detail-row">
                                        <span class="detail-label">User ID:</span>
                                        <span class="detail-value">${log.user ? log.user.uid : 'N/A'}</span>
                                    </div>
                                    <div class="detail-row">
                                        <span class="detail-label">User Agent:</span>
                                        <span class="detail-value">${log.userAgent || 'N/A'}</span>
                                    </div>
                                    ${log.details ? `
                                        <div class="detail-row">
                                            <span class="detail-label">Details:</span>
                                            <span class="detail-value"><pre>${detailsStr}</pre></span>
                                        </div>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `;
                });
                
                tableBody.innerHTML = html;
                
                document.querySelectorAll('.toggle-details').forEach(button => {
                    button.addEventListener('click', function() {
                        const row = this.closest('tr');
                        const detailsRow = row.nextElementSibling;
                        const detailsElement = detailsRow.querySelector('.audit-details');
                        
                        if (detailsElement.style.display === 'block') {
                            detailsElement.style.display = 'none';
                            this.innerHTML = '<i class="fas fa-chevron-down"></i> Details';
                        } else {
                            detailsElement.style.display = 'block';
                            this.innerHTML = '<i class="fas fa-chevron-up"></i> Hide';
                        }
                    });
                });
            }
            
            renderPagination();
            
        } catch (error) {
            console.error('Error loading audit logs:', error);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: var(--danger);">
                        <i class="fas fa-exclamation-circle"></i> Error loading audit logs: ${error.message}
                    </td>
                </tr>
            `;
        }
    }
    
    function renderPagination() {
        const paginationContainer = document.getElementById('pagination-container');
        const totalPages = Math.ceil(totalLogs / logsPerPage);
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }
        
        let html = '';
        
        html += `
            <button class="page-btn ${currentPage === 1 ? 'disabled' : ''}" 
                    ${currentPage === 1 ? 'disabled' : ''} 
                    data-page="${currentPage - 1}">
                <i class="fas fa-chevron-left"></i>
            </button>
        `;
        
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        if (startPage > 1) {
            html += `<button class="page-btn" data-page="1">1</button>`;
            if (startPage > 2) {
                html += `<span class="page-btn disabled">...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            html += `
                <button class="page-btn ${i === currentPage ? 'active' : ''}" 
                        data-page="${i}">${i}</button>
            `;
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                html += `<span class="page-btn disabled">...</span>`;
            }
            html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
        }
        
        html += `
            <button class="page-btn ${currentPage === totalPages ? 'disabled' : ''}" 
                    ${currentPage === totalPages ? 'disabled' : ''} 
                    data-page="${currentPage + 1}">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;
        
        paginationContainer.innerHTML = html;
        
        document.querySelectorAll('.page-btn:not(.disabled)').forEach(button => {
            button.addEventListener('click', function() {
                const pageNum = parseInt(this.getAttribute('data-page'));
                loadAuditLogs(currentFilters, pageNum);
            });
        });
    }
    
    document.getElementById('filter-form').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const filters = {
            module: document.getElementById('filter-module').value,
            action: document.getElementById('filter-action').value,
            user: document.getElementById('filter-user').value,
            dateFrom: document.getElementById('filter-date-from').value,
            dateTo: document.getElementById('filter-date-to').value
        };
        
        Object.keys(filters).forEach(key => {
            if (!filters[key]) delete filters[key];
        });
        
        loadAuditLogs(filters, 1);
    });
    
    document.getElementById('filter-form').addEventListener('reset', function() {
        setTimeout(() => {
            loadAuditLogs({}, 1);
        }, 0);
    });
    
    document.getElementById('refresh-button').addEventListener('click', function() {
        loadAuditLogs(currentFilters, currentPage);
    });

    function showFilteringNotice() {
        let notice = document.getElementById('filtering-notice');
        
        if (!notice) {
            notice = document.createElement('div');
            notice.id = 'filtering-notice';
            notice.className = 'alert alert-info';
            notice.style.marginBottom = '1rem';
            notice.innerHTML = `
                <i class="fas fa-info-circle"></i>
                <span>Complex filtering is being performed client-side and may be slower with large datasets. 
                Please be patient while the results load.</span>
            `;

            const tableContainer = document.querySelector('.audit-table-container');
            tableContainer.parentNode.insertBefore(notice, tableContainer);
        }
    }
    
    function hideFilteringNotice() {
        const notice = document.getElementById('filtering-notice');
        if (notice) {
            notice.remove();
        }
    }
}); 