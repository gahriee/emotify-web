document.addEventListener('DOMContentLoaded', function() {
    // Check authentication state
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            // User is signed in
            showPage();
            loadStudents();
        } else {
            // No user is signed in, redirect to login
            window.location.href = 'login.html';
        }
    });
    
    // Show sidebar on mobile by default
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.add('active');
    
    // Close sidebar when clicking outside (for mobile)
    document.addEventListener('click', function(e) {
        // Only apply this for mobile view
        if (window.innerWidth <= 991) {
            const sidebar = document.querySelector('.sidebar');
            
            // If sidebar is open and click is outside sidebar
            if (sidebar.classList.contains('active') && 
                !sidebar.contains(e.target)) {
                sidebar.classList.remove('active');
                document.body.classList.remove('sidebar-open');
            }
        }
    });
    
    // Modal functionality
    const addModalOverlay = document.getElementById('add-student-modal-overlay');
    const updateModalOverlay = document.getElementById('update-student-modal-overlay');
    const addModalClose = document.getElementById('add-modal-close');
    const updateModalClose = document.getElementById('update-modal-close');
    const addCancelBtn = document.getElementById('add-cancel-btn');
    const updateCancelBtn = document.getElementById('update-cancel-btn');
    const addStudentBtn = document.getElementById('add-student-btn');
    const emptyAddBtn = document.getElementById('empty-add-btn');
    const saveAddStudentBtn = document.getElementById('save-add-student-btn');
    const saveUpdateStudentBtn = document.getElementById('save-update-student-btn');
    const addStudentForm = document.getElementById('add-student-form');
    const updateStudentForm = document.getElementById('update-student-form');
    
    // Reactivate modal elements
    const reactivateModalOverlay = document.getElementById('reactivate-confirm-modal-overlay');
    const reactivateModalClose = document.getElementById('reactivate-modal-close');
    const reactivateCancelBtn = document.getElementById('reactivate-cancel-btn');
    const confirmReactivateBtn = document.getElementById('confirm-reactivate-btn');
    let studentToReactivate = null;
    
    // Open add student modal
    function openAddModal() {
        addStudentForm.reset();
        addModalOverlay.classList.add('active');
        document.getElementById('add-student-name').focus();
    }
    
    // Open update student modal
    function openUpdateModal(studentData) {
        if (!studentData) return;
        
        // Fill the form with student data
        document.getElementById('update-student-id').value = studentData.id;
        document.getElementById('update-student-name').value = studentData.name;
        document.getElementById('update-student-email').value = studentData.email;
        document.getElementById('update-student-class').value = studentData.class;
        document.getElementById('update-student-status').value = studentData.status;
        document.getElementById('update-student-password').value = '';
        
        updateModalOverlay.classList.add('active');
        document.getElementById('update-student-name').focus();
    }
    
    // Open reactivate student modal
    function openReactivateModal(studentId, studentName) {
        studentToReactivate = studentId;
        document.getElementById('reactivate-student-id').value = studentId;
        document.getElementById('reactivate-student-name').textContent = studentName || 'this student';
        reactivateModalOverlay.classList.add('active');
    }
    
    // Close add modal
    function closeAddModal() {
        addModalOverlay.classList.remove('active');
    }
    
    // Close update modal
    function closeUpdateModal() {
        updateModalOverlay.classList.remove('active');
    }
    
    // Close reactivate modal
    function closeReactivateModal() {
        reactivateModalOverlay.classList.remove('active');
        studentToReactivate = null;
    }
    
    // Button event listeners
    addStudentBtn.addEventListener('click', openAddModal);
    emptyAddBtn.addEventListener('click', openAddModal);
    
    addModalClose.addEventListener('click', closeAddModal);
    updateModalClose.addEventListener('click', closeUpdateModal);
    reactivateModalClose.addEventListener('click', closeReactivateModal);
    
    addCancelBtn.addEventListener('click', closeAddModal);
    updateCancelBtn.addEventListener('click', closeUpdateModal);
    reactivateCancelBtn.addEventListener('click', closeReactivateModal);
    
    // Event listeners for archive modal
    const archiveModalOverlay = document.getElementById('archive-confirm-modal-overlay');
    const archiveModalClose = document.getElementById('archive-modal-close');
    const archiveCancelBtn = document.getElementById('archive-cancel-btn');
    const confirmArchiveBtn = document.getElementById('confirm-archive-btn');
    let studentToArchive = null;
    
    function openArchiveModal(studentId, studentName) {
        studentToArchive = studentId;
        document.getElementById('archive-student-id').value = studentId;
        document.getElementById('archive-student-name').textContent = studentName || 'this student';
        archiveModalOverlay.classList.add('active');
    }
    
    function closeArchiveModal() {
        archiveModalOverlay.classList.remove('active');
        studentToArchive = null;
    }
    
    archiveModalClose.addEventListener('click', closeArchiveModal);
    archiveCancelBtn.addEventListener('click', closeArchiveModal);
    
    // Archive confirmation button handler
    confirmArchiveBtn.addEventListener('click', async function() {
        if (!studentToArchive) return;
        
        // Disable the button and show loading state
        confirmArchiveBtn.disabled = true;
        confirmArchiveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Archiving...';
        
        try {
            const db = firebase.firestore();
            
            // Update the status to inactive
            await db.collection('students').doc(studentToArchive).update({
                status: 'inactive',
                archivedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Get student name for audit log
            const studentDoc = await db.collection('students').doc(studentToArchive).get();
            const studentData = studentDoc.data();
            
            // Log the student archival in audit logs
            await auditLogger.logStudentArchived(studentToArchive, studentData.name, {
                email: studentData.email,
                archivedAt: new Date()
            });
            
            // Refresh data
            await loadStudents();
            
            // Close the modal
            closeArchiveModal();
            
            // Show success toast
            const successToast = document.createElement('div');
            successToast.className = 'toast toast-success';
            successToast.innerHTML = '<i class="fas fa-check-circle"></i> Student archived successfully';
            document.body.appendChild(successToast);
            setTimeout(() => {
                successToast.classList.add('show');
                setTimeout(() => {
                    successToast.classList.remove('show');
                    setTimeout(() => {
                        successToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
            
        } catch (error) {
            console.error('Error archiving student:', error);
            
            // Show error toast
            const errorToast = document.createElement('div');
            errorToast.className = 'toast toast-error';
            errorToast.innerHTML = `<i class="fas fa-exclamation-circle"></i> Error: ${error.message}`;
            document.body.appendChild(errorToast);
            setTimeout(() => {
                errorToast.classList.add('show');
                setTimeout(() => {
                    errorToast.classList.remove('show');
                    setTimeout(() => {
                        errorToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
        } finally {
            confirmArchiveBtn.disabled = false;
            confirmArchiveBtn.innerHTML = '<i class="fas fa-archive"></i> Archive Student';
        }
    });
    
    // Custom form validation
    function validateForm(form) {
        let isValid = form.checkValidity();
        
        if (!isValid) {
            // Add animation for invalid form
            form.classList.add('shake');
            setTimeout(() => {
                form.classList.remove('shake');
            }, 650);
            
            // Highlight invalid fields
            Array.from(form.elements).forEach(input => {
                if (input.checkValidity() === false) {
                    input.classList.add('is-invalid');
                } else {
                    input.classList.remove('is-invalid');
                }
            });
        }
        
        return isValid;
    }
    
    // Add event listeners to clear validation errors on input
    document.querySelectorAll('.form-control, .form-select').forEach(input => {
        input.addEventListener('input', function() {
            this.classList.remove('is-invalid');
        });
    });
    
    // Save new student
    saveAddStudentBtn.addEventListener('click', async function() {
        // Validate form
        if (!validateForm(addStudentForm)) {
            return;
        }
        
        // Show loading
        saveAddStudentBtn.disabled = true;
        saveAddStudentBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
        
        try {
            const name = document.getElementById('add-student-name').value;
            const email = document.getElementById('add-student-email').value;
            const studentClass = document.getElementById('add-student-class').value;
            const status = document.getElementById('add-student-status').value;
            const password = document.getElementById('add-student-password').value;
            
            const studentData = {
                name,
                email,
                class: studentClass,
                status,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const db = firebase.firestore();
            
            // Create new student and Firebase auth account
            try {
                // Create user in Firebase Auth
                const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
                // Add user to Firestore with custom claims/role
                studentData.uid = userCredential.user.uid;
                
                // Add student to Firestore
                const docRef = await db.collection('students').add(studentData);
                
                // Log the student creation in audit logs
                await auditLogger.logStudentCreated(docRef.id, name, {
                    email: email,
                    class: studentClass,
                    status: status
                });
                
                // Don't manually add to table - we'll refresh the data instead
                await loadStudents(); // Refresh data from database
                
                // Show success toast/notification (you can replace this with your preferred notification method)
                const successToast = document.createElement('div');
                successToast.className = 'toast toast-success';
                successToast.innerHTML = '<i class="fas fa-check-circle"></i> Student added successfully!';
                document.body.appendChild(successToast);
                setTimeout(() => {
                    successToast.classList.add('show');
                    setTimeout(() => {
                        successToast.classList.remove('show');
                        setTimeout(() => {
                            successToast.remove();
                        }, 300);
                    }, 3000);
                }, 100);
                
                // Close the modal
                closeAddModal();
            } catch (authError) {
                console.error('Auth error:', authError);
                alert(`Authentication error: ${authError.message}`);
            }
            
        } catch (error) {
            console.error('Error:', error);
            alert('Error creating student: ' + error.message);
        } finally {
            saveAddStudentBtn.disabled = false;
            saveAddStudentBtn.innerHTML = '<i class="fas fa-save"></i> Create Student';
        }
    });
    
    // Update existing student
    saveUpdateStudentBtn.addEventListener('click', async function() {
        // Validate form
        if (!validateForm(updateStudentForm)) {
            return;
        }
        
        // Show loading
        saveUpdateStudentBtn.disabled = true;
        saveUpdateStudentBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
        
        try {
            const studentId = document.getElementById('update-student-id').value;
            const name = document.getElementById('update-student-name').value;
            const email = document.getElementById('update-student-email').value;
            const studentClass = document.getElementById('update-student-class').value;
            const status = document.getElementById('update-student-status').value;
            const password = document.getElementById('update-student-password').value;
            
            const studentData = {
                name,
                email,
                class: studentClass,
                status,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const db = firebase.firestore();
            
            // Update student in Firestore
            await db.collection('students').doc(studentId).update(studentData);
            
            // Log the student update in audit logs
            await auditLogger.logStudentUpdated(studentId, name, {
                email: email,
                class: studentClass,
                status: status
            });
            
            // If password was provided, update user password
            if (password && password.trim() !== '') {
                try {
                    // Get user by email
                    const userRecord = await db.collection('students').doc(studentId).get();
                    if (userRecord.exists && userRecord.data().uid) {
                        const uid = userRecord.data().uid;
                        // Update password via Firebase Admin SDK (would need server-side function)
                        // For client-side, we'd need the user to be logged in to change their password
                        // This is just a placeholder - you'd need a Cloud Function to update password
                        console.log('Password change requested for UID:', uid);
                    }
                } catch (passwordError) {
                    console.error('Password update error:', passwordError);
                }
            }
            
            // Refresh data instead of manually updating the UI
            await loadStudents();
            
            // Show success toast/notification
            const successToast = document.createElement('div');
            successToast.className = 'toast toast-success';
            successToast.innerHTML = '<i class="fas fa-check-circle"></i> Student updated successfully!';
            document.body.appendChild(successToast);
            setTimeout(() => {
                successToast.classList.add('show');
                setTimeout(() => {
                    successToast.classList.remove('show');
                    setTimeout(() => {
                        successToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
            
            // Close the modal
            closeUpdateModal();
            
        } catch (error) {
            console.error('Error:', error);
            alert('Error updating student: ' + error.message);
        } finally {
            saveUpdateStudentBtn.disabled = false;
            saveUpdateStudentBtn.innerHTML = '<i class="fas fa-save"></i> Update Student';
        }
    });
    
    // Filter menu toggle functionality
    const filterBtn = document.getElementById('filter-btn');
    const filterMenu = document.getElementById('filter-menu');
    const applyFilterBtn = document.getElementById('apply-filter-btn');
    const resetFilterBtn = document.getElementById('reset-filter-btn');
    const filterStatus = document.getElementById('filter-status');
    const filterClass = document.getElementById('filter-class');
    let availableClasses = new Set();
    let activeFilters = {
        status: 'all',
        class: 'all'
    };

    // Filter button click handler
    filterBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        filterMenu.classList.toggle('active');
    });
    
    // Close filter menu when clicking outside
    document.addEventListener('click', function(e) {
        if (!filterMenu.contains(e.target) && !filterBtn.contains(e.target)) {
            filterMenu.classList.remove('active');
        }
    });
    
    // Apply filter button
    applyFilterBtn.addEventListener('click', function() {
        activeFilters.status = filterStatus.value;
        activeFilters.class = filterClass.value;
        
        // Update filter button style if any filter is active
        if (activeFilters.status !== 'all' || activeFilters.class !== 'all') {
            filterBtn.classList.add('has-filter');
        } else {
            filterBtn.classList.remove('has-filter');
        }
        
        // Apply filters
        applyFilters();
        
        // Close menu
        filterMenu.classList.remove('active');
    });
    
    // Reset filter button
    resetFilterBtn.addEventListener('click', function() {
        filterStatus.value = 'all';
        filterClass.value = 'all';
        activeFilters.status = 'all';
        activeFilters.class = 'all';
        filterBtn.classList.remove('has-filter');
        
        // Reset filters
        applyFilters();
    });
    
    // Search functionality with debounce
    const searchInput = document.getElementById('search-input');
    let searchTimeout;
    
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            applyFilters();
        }, 300);
    });
    
    // Show page content
    function showPage() {
        // Hide loading screen
        document.getElementById('loading-screen').style.display = 'none';
        
        // Show page content
        document.getElementById('page-content').style.display = 'block';
    }
    
    // Reactivate confirmation button handler
    confirmReactivateBtn.addEventListener('click', async function() {
        if (!studentToReactivate) return;
        
        // Disable the button and show loading state
        confirmReactivateBtn.disabled = true;
        confirmReactivateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Reactivating...';
        
        try {
            const db = firebase.firestore();
            
            // Update the status to active
            await db.collection('students').doc(studentToReactivate).update({
                status: 'active',
                reactivatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Get student name for audit log
            const studentDoc = await db.collection('students').doc(studentToReactivate).get();
            const studentData = studentDoc.data();
            
            // Log the student reactivation in audit logs
            await auditLogger.logStudentReactivated(studentToReactivate, studentData.name, {
                email: studentData.email,
                reactivatedAt: new Date()
            });
            
            // Refresh data
            await loadStudents();
            
            // Close the modal
            closeReactivateModal();
            
            // Show success toast
            const successToast = document.createElement('div');
            successToast.className = 'toast toast-success';
            successToast.innerHTML = '<i class="fas fa-check-circle"></i> Student reactivated successfully';
            document.body.appendChild(successToast);
            setTimeout(() => {
                successToast.classList.add('show');
                setTimeout(() => {
                    successToast.classList.remove('show');
                    setTimeout(() => {
                        successToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
            
        } catch (error) {
            console.error('Error reactivating student:', error);
            
            // Show error toast
            const errorToast = document.createElement('div');
            errorToast.className = 'toast toast-error';
            errorToast.innerHTML = `<i class="fas fa-exclamation-circle"></i> Error: ${error.message}`;
            document.body.appendChild(errorToast);
            setTimeout(() => {
                errorToast.classList.add('show');
                setTimeout(() => {
                    errorToast.classList.remove('show');
                    setTimeout(() => {
                        errorToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
        } finally {
            confirmReactivateBtn.disabled = false;
            confirmReactivateBtn.innerHTML = '<i class="fas fa-user-check"></i> Reactivate Student';
        }
    });
    
    // Load students from Firebase
    async function loadStudents() {
        try {
            const db = firebase.firestore();
            const studentsRef = db.collection('students');
            const snapshot = await studentsRef.get();
            
            const tableBody = document.getElementById('students-table-body');
            const emptyState = document.getElementById('empty-state');
            
            // Always clear the table first to prevent duplicates
            tableBody.innerHTML = '';
            
            // Reset available classes
            availableClasses.clear();
            
            if (snapshot.empty) {
                tableBody.innerHTML = '';
                emptyState.style.display = 'block';
                document.querySelector('.students-table').style.display = 'none';
                document.getElementById('pagination').style.display = 'none';
            } else {
                emptyState.style.display = 'none';
                document.querySelector('.students-table').style.display = 'table';
                document.getElementById('pagination').style.display = 'flex';
                
                let html = '';
                let counter = 1;
                
                snapshot.forEach(doc => {
                    const student = doc.data();
                    const studentId = doc.id;
                    
                    // Add class to available classes for filter
                    if (student.class) {
                        availableClasses.add(student.class);
                    }
                    
                    // Determine which action button to show based on status
                    const actionButton = student.status === 'active' 
                        ? `<button class="btn-icon btn-delete" data-id="${studentId}" title="Archive Student">
                                <i class="fas fa-archive"></i>
                            </button>`
                        : `<button class="btn-icon" style="background-color: var(--success);" data-id="${studentId}" title="Reactivate Student" data-action="reactivate">
                                <i class="fas fa-user-check"></i>
                            </button>`;
                    
                    html += `
                        <tr data-id="${studentId}">
                            <td>ST-${String(counter).padStart(3, '0')}</td>
                            <td>${student.name}</td>
                            <td>${student.email}</td>
                            <td>${student.class}</td>
                            <td><span class="student-status ${student.status === 'active' ? 'status-active' : 'status-inactive'}">${student.status === 'active' ? 'Active' : 'Inactive'}</span></td>
                            <td>
                                <div class="action-btns">
                                    <button class="btn-icon btn-edit" data-id="${studentId}">
                                        <i class="fas fa-pencil-alt"></i>
                                    </button>
                                    ${actionButton}
                                </div>
                            </td>
                        </tr>
                    `;
                    
                    counter++;
                });
                
                tableBody.innerHTML = html;
                
                // Update class filter options
                updateClassFilterOptions(availableClasses);
                
                // Apply current filters
                applyFilters();
                
                // Add event listeners for edit, delete and reactivate buttons
                document.querySelectorAll('.btn-edit').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const studentId = this.getAttribute('data-id');
                        editStudent(studentId);
                    });
                });
                
                document.querySelectorAll('.btn-delete').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const studentId = this.getAttribute('data-id');
                        deleteStudent(studentId);
                    });
                });
                
                document.querySelectorAll('[data-action="reactivate"]').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const studentId = this.getAttribute('data-id');
                        reactivateStudent(studentId);
                    });
                });
                
                // Set up basic pagination (can be enhanced for larger datasets)
                updatePagination();
            }
        } catch (error) {
            console.error('Error loading students:', error);
            alert('Error loading students: ' + error.message);
        }
    }
    
    async function editStudent(studentId) {
        try {
            const db = firebase.firestore();
            const docRef = db.collection('students').doc(studentId);
            const doc = await docRef.get();
            
            if (doc.exists) {
                const student = doc.data();
                openUpdateModal({...student, id: studentId});
            } else {
                // Show error toast
                const errorToast = document.createElement('div');
                errorToast.className = 'toast toast-error';
                errorToast.innerHTML = '<i class="fas fa-exclamation-circle"></i> Student not found';
                document.body.appendChild(errorToast);
                setTimeout(() => {
                    errorToast.classList.add('show');
                    setTimeout(() => {
                        errorToast.classList.remove('show');
                        setTimeout(() => {
                            errorToast.remove();
                        }, 300);
                    }, 3000);
                }, 100);
            }
        } catch (error) {
            console.error('Error getting student:', error);
            
            // Show error toast
            const errorToast = document.createElement('div');
            errorToast.className = 'toast toast-error';
            errorToast.innerHTML = `<i class="fas fa-exclamation-circle"></i> Error: ${error.message}`;
            document.body.appendChild(errorToast);
            setTimeout(() => {
                errorToast.classList.add('show');
                setTimeout(() => {
                    errorToast.classList.remove('show');
                    setTimeout(() => {
                        errorToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
        }
    }
    
    async function deleteStudent(studentId) {
        try {
            // Get student data for displaying name in the archive modal
            const db = firebase.firestore();
            const studentDoc = await db.collection('students').doc(studentId).get();
            
            if (studentDoc.exists) {
                const studentData = studentDoc.data();
                // Open confirmation modal with student data
                openArchiveModal(studentId, studentData.name);
            } else {
                // Show error toast if student not found
                const errorToast = document.createElement('div');
                errorToast.className = 'toast toast-error';
                errorToast.innerHTML = '<i class="fas fa-exclamation-circle"></i> Student not found';
                document.body.appendChild(errorToast);
                setTimeout(() => {
                    errorToast.classList.add('show');
                    setTimeout(() => {
                        errorToast.classList.remove('show');
                        setTimeout(() => {
                            errorToast.remove();
                        }, 300);
                    }, 3000);
                }, 100);
            }
        } catch (error) {
            console.error('Error getting student for archive:', error);
            
            // Show error toast
            const errorToast = document.createElement('div');
            errorToast.className = 'toast toast-error';
            errorToast.innerHTML = `<i class="fas fa-exclamation-circle"></i> Error: ${error.message}`;
            document.body.appendChild(errorToast);
            setTimeout(() => {
                errorToast.classList.add('show');
                setTimeout(() => {
                    errorToast.classList.remove('show');
                    setTimeout(() => {
                        errorToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
        }
    }
    
    // Function to handle student reactivation
    async function reactivateStudent(studentId) {
        try {
            // Get student data for displaying name in the reactivate modal
            const db = firebase.firestore();
            const studentDoc = await db.collection('students').doc(studentId).get();
            
            if (studentDoc.exists) {
                const studentData = studentDoc.data();
                // Open confirmation modal with student data
                openReactivateModal(studentId, studentData.name);
            } else {
                // Show error toast if student not found
                const errorToast = document.createElement('div');
                errorToast.className = 'toast toast-error';
                errorToast.innerHTML = '<i class="fas fa-exclamation-circle"></i> Student not found';
                document.body.appendChild(errorToast);
                setTimeout(() => {
                    errorToast.classList.add('show');
                    setTimeout(() => {
                        errorToast.classList.remove('show');
                        setTimeout(() => {
                            errorToast.remove();
                        }, 300);
                    }, 3000);
                }, 100);
            }
        } catch (error) {
            console.error('Error getting student for reactivation:', error);
            
            // Show error toast
            const errorToast = document.createElement('div');
            errorToast.className = 'toast toast-error';
            errorToast.innerHTML = `<i class="fas fa-exclamation-circle"></i> Error: ${error.message}`;
            document.body.appendChild(errorToast);
            setTimeout(() => {
                errorToast.classList.add('show');
                setTimeout(() => {
                    errorToast.classList.remove('show');
                    setTimeout(() => {
                        errorToast.remove();
                    }, 300);
                }, 3000);
            }, 100);
        }
    }
    
    // Update class filter options based on available classes in data
    function updateClassFilterOptions(classes) {
        const filterClass = document.getElementById('filter-class');
        
        // Keep the first "All Classes" option
        filterClass.innerHTML = '<option value="all">All Classes</option>';
        
        // Sort classes alphabetically
        const sortedClasses = Array.from(classes).sort();
        
        // Add options for each class
        sortedClasses.forEach(className => {
            const option = document.createElement('option');
            option.value = className;
            option.textContent = className;
            filterClass.appendChild(option);
        });
    }
    
    // Function for pagination
    function updatePagination() {
        const paginationContainer = document.getElementById('pagination');
        // For simplicity, just show a static pagination
        // This can be enhanced for actual pagination with larger datasets
        paginationContainer.innerHTML = `
            <button class="page-btn"><i class="fas fa-chevron-left"></i></button>
            <button class="page-btn active">1</button>
            <button class="page-btn"><i class="fas fa-chevron-right"></i></button>
        `;
    }
    
    // Function to apply both filters and search
    function applyFilters() {
        const tableRows = document.querySelectorAll('#students-table-body tr');
        const searchTerm = searchInput.value.trim().toLowerCase();
        let matchFound = false;
        
        tableRows.forEach(row => {
            const name = row.cells[1].textContent.toLowerCase();
            const email = row.cells[2].textContent.toLowerCase();
            const studentClass = row.cells[3].textContent.toLowerCase();
            const status = row.cells[4].textContent.toLowerCase();
            
            // Check if row matches all active filters
            const matchesStatus = activeFilters.status === 'all' || 
                                 (activeFilters.status === 'active' && status.includes('active')) ||
                                 (activeFilters.status === 'inactive' && status.includes('inactive'));
            
            const matchesClass = activeFilters.class === 'all' || 
                                studentClass.includes(activeFilters.class.toLowerCase());
            
            const matchesSearch = !searchTerm || 
                                 name.includes(searchTerm) || 
                                 email.includes(searchTerm) || 
                                 studentClass.includes(searchTerm);
            
            if (matchesStatus && matchesClass && matchesSearch) {
                row.style.display = '';
                matchFound = true;
            } else {
                row.style.display = 'none';
            }
        });
        
        const emptyState = document.getElementById('empty-state');
        const table = document.querySelector('.students-table');
        const pagination = document.getElementById('pagination');
        
        if (!matchFound) {
            // No matches for search or filters
            emptyState.style.display = 'block';
            table.style.display = 'none';
            pagination.style.display = 'none';
            
            // Update empty state message
            emptyState.querySelector('h3').textContent = 'No Matches Found';
            
            if (searchTerm) {
                emptyState.querySelector('.empty-state-text').textContent = `No students match your search for "${searchTerm}"`;
            } else if (activeFilters.status !== 'all' || activeFilters.class !== 'all') {
                emptyState.querySelector('.empty-state-text').textContent = 'No students match your selected filters';
            } else {
                emptyState.querySelector('.empty-state-text').textContent = 'There are no students in the system yet';
            }
            
            emptyState.querySelector('#empty-add-btn').style.display = 'none';
        } else if (tableRows.length > 0) {
            // Has rows and matches
            emptyState.style.display = 'none';
            table.style.display = 'table';
            pagination.style.display = 'flex';
            
            // Reset empty state
            emptyState.querySelector('h3').textContent = 'No Students Found';
            emptyState.querySelector('.empty-state-text').textContent = 'There are no students in the system yet. Add your first student to get started.';
            emptyState.querySelector('#empty-add-btn').style.display = '';
        }
    }
}); 