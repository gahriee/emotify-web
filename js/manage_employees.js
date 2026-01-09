document.addEventListener('DOMContentLoaded', function() {
    let currentUserEmail = null;

    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            currentUserEmail = user.email;
            checkAdminRole(user)
                .then(isAdmin => {
                    if (isAdmin) {
                        showPage();
                        loadEmployees();
                    } else {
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
    
    async function checkAdminRole(user) {
        try {
            const db = firebase.firestore();
            const employeeRef = db.collection('employees');
            
            const snapshot = await employeeRef.where('email', '==', user.email)
                                             .where('role', '==', 'admin')
                                             .where('status', '==', 'active')
                                             .get();
            
            return !snapshot.empty;
        } catch (error) {
            console.error('Error checking admin status:', error);
            return false;
        }
    }
    
    function showPage() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('page-content').style.display = 'block';
    }
    
    const addModal = document.getElementById('add-employee-modal');
    const editModal = document.getElementById('edit-employee-modal');
    const deleteModal = document.getElementById('delete-employee-modal');
    
    document.getElementById('add-employee-btn').addEventListener('click', openAddModal);
    
    const emptyAddBtn = document.getElementById('empty-add-btn');
    if (emptyAddBtn) {
        emptyAddBtn.addEventListener('click', openAddModal);
    }
    
    function openAddModal() {
        document.getElementById('add-employee-form').reset();
        addModal.classList.add('active');
        document.getElementById('add-name').focus();
    }
    
    document.getElementById('add-modal-close').addEventListener('click', closeAddModal);
    document.getElementById('add-cancel-btn').addEventListener('click', closeAddModal);
    
    function closeAddModal() {
        addModal.classList.remove('active');
    }
    
    document.getElementById('add-save-btn').addEventListener('click', async () => {
        const name = document.getElementById('add-name').value;
        const email = document.getElementById('add-email').value;
        const password = document.getElementById('add-password').value;
        const role = document.getElementById('add-role').value;
        
        if (!name || !email || !password) {
            showToast('Please fill out all required fields.', 'error');
            return;
        }
        
        try {
            document.getElementById('add-save-btn').disabled = true;
            document.getElementById('add-save-btn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
            
            const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
            const uid = userCredential.user.uid;
            
            const db = firebase.firestore();
            const docRef = await db.collection('employees').add({
                name,
                email,
                role,
                status: 'active',
                uid,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            await auditLogger.logEmployeeCreated(
                docRef.id,
                name,
                { email, role }
            );
            
            showToast('Employee added successfully.', 'success');
            closeAddModal();
            loadEmployees();
        } catch (error) {
            console.error('Error adding employee:', error);
            showToast(`Failed to add employee: ${error.message}`, 'error');
        } finally {
            document.getElementById('add-save-btn').disabled = false;
            document.getElementById('add-save-btn').innerHTML = '<i class="fas fa-save"></i> Save';
        }
    });
    
    async function openEditModal(id) {
        try {
            const db = firebase.firestore();
            const doc = await db.collection('employees').doc(id).get();
            
            if (doc.exists) {
                const employee = doc.data();
                
                document.getElementById('edit-id').value = id;
                document.getElementById('edit-name').value = employee.name;
                document.getElementById('edit-email').value = employee.email;
                document.getElementById('edit-password').value = '';
                document.getElementById('edit-role').value = employee.role;
                document.getElementById('edit-status').value = employee.status || 'active';
                
                editModal.classList.add('active');
                document.getElementById('edit-name').focus();
            } else {
                showToast('Employee not found.', 'error');
            }
        } catch (error) {
            console.error('Error opening edit modal:', error);
            showToast('Failed to load employee data.', 'error');
        }
    }
    
    document.getElementById('edit-modal-close').addEventListener('click', closeEditModal);
    document.getElementById('edit-cancel-btn').addEventListener('click', closeEditModal);
    
    function closeEditModal() {
        editModal.classList.remove('active');
    }
    
    document.getElementById('edit-save-btn').addEventListener('click', async () => {
        const id = document.getElementById('edit-id').value;
        const name = document.getElementById('edit-name').value;
        const email = document.getElementById('edit-email').value;
        const password = document.getElementById('edit-password').value;
        const role = document.getElementById('edit-role').value;
        const status = document.getElementById('edit-status').value;
        
        if (!name || !email) {
            showToast('Please fill out all required fields.', 'error');
            return;
        }
        
        try {
            document.getElementById('edit-save-btn').disabled = true;
            document.getElementById('edit-save-btn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
            
            const db = firebase.firestore();
            const employeeRef = db.collection('employees').doc(id);
            
            const currentData = (await employeeRef.get()).data();
            const prevStatus = currentData.status;
            
            await employeeRef.update({
                name,
                email,
                role,
                status,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            if (currentData.email !== email && currentData.uid) {
                showToast('Note: Email address changes require server-side update.', 'warning');
            }
            
            if (password && password.trim() !== '') {
                showToast('Password changes require server-side update.', 'warning');
            }
            
            if (prevStatus !== status) {
                await auditLogger.logEmployeeStatusChanged(
                    id,
                    name,
                    status,
                    { email, role }
                );
            } else {
                await auditLogger.logEmployeeUpdated(
                    id,
                    name,
                    { email, role, status }
                );
            }
            
            showToast('Employee updated successfully.', 'success');
            closeEditModal();
            loadEmployees();
        } catch (error) {
            console.error('Error updating employee:', error);
            showToast(`Failed to update employee: ${error.message}`, 'error');
        } finally {
            document.getElementById('edit-save-btn').disabled = false;
            document.getElementById('edit-save-btn').innerHTML = '<i class="fas fa-save"></i> Update';
        }
    });
    
    function openDeleteModal(id, name) {
        const db = firebase.firestore();
        
        db.collection('employees').doc(id).get().then(doc => {
            if (doc.exists) {
                const employee = doc.data();
                const isActive = employee.status === 'active';
                
                document.getElementById('delete-id').value = id;
                document.getElementById('delete-name').textContent = name;
                
                // Update modal title and content based on current status
                const modalTitle = document.querySelector('#delete-employee-modal .modal-title');
                const confirmationMessage = document.querySelector('#delete-employee-modal .archive-confirmation-message p:first-child');
                const warningMessage = document.querySelector('#delete-employee-modal .alert.alert-warning');
                const confirmButton = document.getElementById('delete-confirm-btn');
                
                if (isActive) {
                    modalTitle.innerHTML = '<i class="fas fa-archive"></i> Archive Employee';
                    confirmationMessage.textContent = 'Are you sure you want to archive this employee? Archived employees will no longer be able to access the system.';
                    warningMessage.innerHTML = '<i class="fas fa-exclamation-triangle"></i> This employee will be marked as inactive and won\'t be able to login.';
                    confirmButton.innerHTML = '<i class="fas fa-archive"></i> Archive Employee';
                    confirmButton.className = 'btn btn-warning';
                } else {
                    modalTitle.innerHTML = '<i class="fas fa-undo"></i> Reactivate Employee';
                    confirmationMessage.textContent = 'Are you sure you want to reactivate this employee? They will regain access to the system.';
                    warningMessage.innerHTML = '<i class="fas fa-info-circle"></i> This employee will be marked as active and will be able to login again.';
                    confirmButton.innerHTML = '<i class="fas fa-undo"></i> Reactivate Employee';
                    confirmButton.className = 'btn btn-primary';
                }
                
                deleteModal.classList.add('active');
            }
        }).catch(error => {
            console.error("Error getting employee:", error);
            showToast('Error loading employee data.', 'error');
        });
    }
    
    document.getElementById('delete-modal-close').addEventListener('click', closeDeleteModal);
    document.getElementById('delete-cancel-btn').addEventListener('click', closeDeleteModal);
    
    function closeDeleteModal() {
        deleteModal.classList.remove('active');
    }
    
    document.getElementById('delete-confirm-btn').addEventListener('click', async () => {
        const id = document.getElementById('delete-id').value;
        const name = document.getElementById('delete-name').textContent;
        
        try {
            const confirmBtn = document.getElementById('delete-confirm-btn');
            const isArchiving = confirmBtn.innerHTML.includes('Archive');
            const newStatus = isArchiving ? 'disabled' : 'active';
            const actionText = isArchiving ? 'Archiving' : 'Reactivating';
            
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${actionText}...`;
            
            const db = firebase.firestore();
            
            await db.collection('employees').doc(id).update({
                status: newStatus,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            await auditLogger.logEmployeeStatusChanged(
                id,
                name,
                newStatus,
                { status: newStatus }
            );
            
            showToast(`Employee ${isArchiving ? 'archived' : 'reactivated'} successfully.`, 'success');
            closeDeleteModal();
            loadEmployees();
        } catch (error) {
            console.error(`Error updating employee status:`, error);
            showToast(`Failed to update employee status: ${error.message}`, 'error');
        } finally {
            const confirmBtn = document.getElementById('delete-confirm-btn');
            const isArchiving = confirmBtn.innerHTML.includes('Archiving');
            
            if (isArchiving) {
                confirmBtn.innerHTML = '<i class="fas fa-archive"></i> Archive Employee';
            } else {
                confirmBtn.innerHTML = '<i class="fas fa-undo"></i> Reactivate Employee';
            }
            confirmBtn.disabled = false;
        }
    });
    
    const filterBtn = document.getElementById('filter-btn');
    const filterMenu = document.getElementById('filter-menu');
    const applyFilterBtn = document.getElementById('apply-filter-btn');
    const resetFilterBtn = document.getElementById('reset-filter-btn');
    const filterStatus = document.getElementById('filter-status');
    const filterRole = document.getElementById('filter-role');
    let activeFilters = {
        status: 'all',
        role: 'all'
    };
    
    filterBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        filterMenu.classList.toggle('active');
    });
    
    document.addEventListener('click', function(e) {
        if (!filterMenu.contains(e.target) && !filterBtn.contains(e.target)) {
            filterMenu.classList.remove('active');
        }
    });
    
    applyFilterBtn.addEventListener('click', function() {
        activeFilters.status = filterStatus.value;
        activeFilters.role = filterRole.value;
        
        if (activeFilters.status !== 'all' || activeFilters.role !== 'all') {
            filterBtn.classList.add('has-filter');
        } else {
            filterBtn.classList.remove('has-filter');
        }
        
        applyFilters();
        
        filterMenu.classList.remove('active');
    });
    
    resetFilterBtn.addEventListener('click', function() {
        filterStatus.value = 'all';
        filterRole.value = 'all';
        activeFilters.status = 'all';
        activeFilters.role = 'all';
        filterBtn.classList.remove('has-filter');
        
        applyFilters();
    });
    
    const searchInput = document.getElementById('search-input');
    let searchTimeout;
    
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            applyFilters();
        }, 300);
    });
    
    async function loadEmployees() {
        try {
            const db = firebase.firestore();
            const employeesRef = db.collection('employees');
            const snapshot = await employeesRef.get();
            
            const tableBody = document.getElementById('employees-table-body');
            const emptyState = document.getElementById('empty-state');
            
            tableBody.innerHTML = '';
            
            // Filter out deleted employees and the current user
            const filteredEmployees = [];
            snapshot.forEach(doc => {
                const employee = doc.data();
                // Skip deleted employees and the current logged-in user
                if (employee.status !== 'deleted' && employee.email !== currentUserEmail) {
                    filteredEmployees.push({
                        id: doc.id,
                        ...employee
                    });
                }
            });
            
            if (filteredEmployees.length === 0) {
                tableBody.innerHTML = '';
                emptyState.style.display = 'block';
                document.querySelector('.employees-table').style.display = 'none';
                document.getElementById('pagination').style.display = 'none';
            } else {
                emptyState.style.display = 'none';
                document.querySelector('.employees-table').style.display = 'table';
                document.getElementById('pagination').style.display = 'flex';
                
                let html = '';
                let counter = 1;
                
                filteredEmployees.forEach(employee => {
                    const id = employee.id;
                    
                    const badgeClass = employee.role === 'admin' ? 'badge-admin' : 'badge-manager';
                    const statusClass = employee.status === 'active' ? 'status-active' : 'status-inactive';
                    const buttonIcon = employee.status === 'active' ? 'fa-archive' : 'fa-undo';
                    const buttonTitle = employee.status === 'active' ? 'Archive' : 'Reactivate';
                    
                    html += `
                        <tr data-id="${id}">
                            <td>EMP-${String(counter).padStart(3, '0')}</td>
                            <td>${employee.name}</td>
                            <td>${employee.email}</td>
                            <td><span class="badge ${badgeClass}">${employee.role}</span></td>
                            <td><span class="student-status ${statusClass}">${employee.status}</span></td>
                            <td>
                                <div class="action-buttons">
                                    <button class="btn-icon btn-edit" data-id="${id}" title="Edit">
                                        <i class="fas fa-pencil-alt"></i>
                                    </button>
                                    <button class="btn-icon btn-${employee.status === 'active' ? 'archive' : 'reactivate'}" data-id="${id}" data-name="${employee.name}" title="${buttonTitle}">
                                        <i class="fas ${buttonIcon}"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                    
                    counter++;
                });
                
                tableBody.innerHTML = html;
                
                applyFilters();
                
                document.querySelectorAll('.btn-edit').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const id = this.getAttribute('data-id');
                        openEditModal(id);
                    });
                });
                
                document.querySelectorAll('.btn-archive, .btn-reactivate').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const id = this.getAttribute('data-id');
                        const name = this.getAttribute('data-name');
                        openDeleteModal(id, name);
                    });
                });
                
                updatePagination();
            }
        } catch (error) {
            console.error('Error loading employees:', error);
            showToast('Failed to load employees data.', 'error');
        }
    }
    
    function applyFilters() {
        const tableRows = document.querySelectorAll('#employees-table-body tr');
        const searchTerm = searchInput.value.trim().toLowerCase();
        let matchFound = false;
        
        tableRows.forEach(row => {
            const name = row.cells[1].textContent.toLowerCase();
            const email = row.cells[2].textContent.toLowerCase();
            const role = row.cells[3].textContent.toLowerCase();
            const status = row.cells[4].textContent.toLowerCase();
            
            const matchesStatus = activeFilters.status === 'all' || 
                                 status.includes(activeFilters.status.toLowerCase());
            
            const matchesRole = activeFilters.role === 'all' || 
                                role.includes(activeFilters.role.toLowerCase());
            
            const matchesSearch = !searchTerm || 
                                 name.includes(searchTerm) || 
                                 email.includes(searchTerm);
            
            if (matchesStatus && matchesRole && matchesSearch) {
                row.style.display = '';
                matchFound = true;
            } else {
                row.style.display = 'none';
            }
        });
        
        const emptyState = document.getElementById('empty-state');
        const table = document.querySelector('.employees-table');
        const pagination = document.getElementById('pagination');
        
        if (!matchFound) {
            emptyState.style.display = 'block';
            table.style.display = 'none';
            pagination.style.display = 'none';
            
            emptyState.querySelector('h3').textContent = 'No Matches Found';
            
            if (searchTerm) {
                emptyState.querySelector('.empty-state-text').textContent = `No employees match your search for "${searchTerm}"`;
            } else if (activeFilters.status !== 'all' || activeFilters.role !== 'all') {
                emptyState.querySelector('.empty-state-text').textContent = 'No employees match your selected filters';
            } else {
                emptyState.querySelector('.empty-state-text').textContent = 'There are no employees in the system yet';
            }
            
            emptyState.querySelector('#empty-add-btn').style.display = 'none';
        } else if (tableRows.length > 0) {
            emptyState.style.display = 'none';
            table.style.display = 'table';
            pagination.style.display = 'flex';
            
            emptyState.querySelector('h3').textContent = 'No Employees Found';
            emptyState.querySelector('.empty-state-text').textContent = 'There are no employees in the system yet. Add your first employee to get started.';
            emptyState.querySelector('#empty-add-btn').style.display = '';
        }
    }
    
    function updatePagination() {
        const paginationContainer = document.getElementById('pagination');
        paginationContainer.innerHTML = `
            <button class="page-btn"><i class="fas fa-chevron-left"></i></button>
            <button class="page-btn active">1</button>
            <button class="page-btn"><i class="fas fa-chevron-right"></i></button>
        `;
    }
    
    function showToast(message, type = 'success') {
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        const icon = type === 'success' ? 'check-circle' : 'exclamation-circle';
        toast.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('show');
            
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => {
                    toast.remove();
                }, 300);
            }, 3000);
        }, 100);
    }
}); 