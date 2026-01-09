document.addEventListener('DOMContentLoaded', function() {
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            showPage();
            loadNotes();
            loadMoods();
            loadUsers();
            
            // Hide all action buttons and modals as we're only displaying notes
            if (document.getElementById('add-note-btn')) {
                document.getElementById('add-note-btn').style.display = 'none';
            }
            
            // Hide all modals
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                modal.style.display = 'none';
            });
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
    
    // Modal elements
    const addModalOverlay = document.getElementById('add-note-modal-overlay');
    const updateModalOverlay = document.getElementById('update-note-modal-overlay');
    const viewModalOverlay = document.getElementById('view-note-modal-overlay');
    const deleteModalOverlay = document.getElementById('delete-confirm-modal-overlay');
    
    // Modal close buttons
    const addModalClose = document.getElementById('add-modal-close');
    const updateModalClose = document.getElementById('update-modal-close');
    const viewModalClose = document.getElementById('view-modal-close');
    const deleteModalClose = document.getElementById('delete-modal-close');
    
    // Cancel buttons
    const addCancelBtn = document.getElementById('add-cancel-btn');
    const updateCancelBtn = document.getElementById('update-cancel-btn');
    const viewCloseBtn = document.getElementById('view-close-btn');
    const deleteCancelBtn = document.getElementById('delete-cancel-btn');
    
    // Action buttons
    const addNoteBtn = document.getElementById('add-note-btn');
    const saveAddNoteBtn = document.getElementById('save-add-note-btn');
    const saveUpdateNoteBtn = document.getElementById('save-update-note-btn');
    const viewEditBtn = document.getElementById('view-edit-btn');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    
    // Forms
    const addNoteForm = document.getElementById('add-note-form');
    const updateNoteForm = document.getElementById('update-note-form');
    
    // Filter menu toggle functionality
    const filterBtn = document.getElementById('filter-btn');
    const filterMenu = document.getElementById('filter-menu');
    const applyFilterBtn = document.getElementById('apply-filter-btn');
    const resetFilterBtn = document.getElementById('reset-filter-btn');
    const filterMood = document.getElementById('filter-mood');
    const filterUser = document.getElementById('filter-user');
    const filterDate = document.getElementById('filter-date');
    
    // Search input
    const searchInput = document.getElementById('search-notes');
    
    let activeFilters = {
        mood: 'all',
        user: 'all',
        date: 'all'
    };
    
    // Filter button click handler - only add if elements exist
    if (filterBtn && filterMenu) {
        filterBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            filterMenu.classList.toggle('active');
        });
        
        // Close filter menu when clicking outside
        document.addEventListener('click', function(e) {
            if (filterMenu && !filterMenu.contains(e.target) && !filterBtn.contains(e.target)) {
                filterMenu.classList.remove('active');
            }
        });
    }
    
    // Apply filter button
    if (applyFilterBtn && filterMood && filterUser && filterDate) {
        applyFilterBtn.addEventListener('click', function() {
            activeFilters.mood = filterMood.value;
            activeFilters.user = filterUser.value;
            activeFilters.date = filterDate.value;
            
            // Update filter button style if any filter is active
            if (filterBtn && (activeFilters.mood !== 'all' || activeFilters.user !== 'all' || activeFilters.date !== 'all')) {
                filterBtn.classList.add('has-filter');
            } else if (filterBtn) {
                filterBtn.classList.remove('has-filter');
            }
            
            // Apply filters
            applyFiltersAndDisplay();
            
            // Close menu
            if (filterMenu) {
                filterMenu.classList.remove('active');
            }
        });
    }
    
    // Reset filter button
    if (resetFilterBtn && filterMood && filterUser && filterDate) {
        resetFilterBtn.addEventListener('click', function() {
            if (filterMood) filterMood.value = 'all';
            if (filterUser) filterUser.value = 'all';
            if (filterDate) filterDate.value = 'all';
            activeFilters.mood = 'all';
            activeFilters.user = 'all';
            activeFilters.date = 'all';
            if (filterBtn) filterBtn.classList.remove('has-filter');
            
            // Reset filters
            applyFiltersAndDisplay();
        });
    }
    
    // Search functionality with debounce
    let searchTimeout;
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                applyFiltersAndDisplay();
            }, 300);
        });
    }
    
    let noteToDelete = null;
    let allNotes = [];
    let currentViewingNote = null;
    let currentPage = 1;
    const notesPerPage = 12; // Show 12 notes per page
    
    function showPage() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('page-content').style.display = 'block';
    }
    
    function showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${message}`;
        toastContainer.appendChild(toast);
        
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
    
    function validateForm(form) {
        let isValid = form.checkValidity();
        
        if (!isValid) {
            form.classList.add('shake');
            setTimeout(() => {
                form.classList.remove('shake');
            }, 650);
            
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
    
    document.querySelectorAll('.form-control, .form-select').forEach(input => {
        input.addEventListener('input', function() {
            this.classList.remove('is-invalid');
        });
    });
    
    // Modal management functions
    function openAddModal() {
        addNoteForm.reset();
        addModalOverlay.classList.add('active');
        document.getElementById('add-note-title').focus();
    }
    
    function openUpdateModal(noteData) {
        if (!noteData) return;
        
        document.getElementById('update-note-id').value = noteData.noteId;
        document.getElementById('update-note-title').value = stripHtmlTags(noteData.title);
        document.getElementById('update-note-description').value = stripHtmlTags(noteData.description);
        document.getElementById('update-note-emoji').value = noteData.emoji;
        document.getElementById('update-note-mood').value = noteData.mood;
        document.getElementById('update-note-date').value = noteData.date;
        document.getElementById('update-note-time').value = noteData.time;
        
        updateModalOverlay.classList.add('active');
        document.getElementById('update-note-title').focus();
    }
    
    function openViewModal(noteData) {
        if (!noteData) return;
        
        currentViewingNote = noteData;
        
        document.getElementById('view-note-title').innerHTML = noteData.title;
        document.getElementById('view-note-description').innerHTML = noteData.description;
        document.getElementById('view-note-emoji').textContent = noteData.emoji;
        document.getElementById('view-note-date').textContent = noteData.date;
        document.getElementById('view-note-time').textContent = noteData.time;
        
        // Fetch and display user information
        fetchUserDisplayName(noteData.userId).then(userName => {
            document.getElementById('view-note-user').textContent = userName || 'Unknown User';
        });
        
        viewModalOverlay.classList.add('active');
    }
    
    function openDeleteModal(noteId, noteTitle) {
        noteToDelete = noteId;
        document.getElementById('delete-note-id').value = noteId;
        document.getElementById('delete-note-title').textContent = stripHtmlTags(noteTitle) || 'this note';
        deleteModalOverlay.classList.add('active');
    }
    
    function closeAddModal() {
        addModalOverlay.classList.remove('active');
    }
    
    function closeUpdateModal() {
        updateModalOverlay.classList.remove('active');
    }
    
    function closeViewModal() {
        viewModalOverlay.classList.remove('active');
        currentViewingNote = null;
    }
    
    function closeDeleteModal() {
        deleteModalOverlay.classList.remove('active');
        noteToDelete = null;
    }
    
    // Event listeners for modals - add null checks
    if (addNoteBtn) {
        addNoteBtn.addEventListener('click', openAddModal);
    }
    
    if (addModalClose) addModalClose.addEventListener('click', closeAddModal);
    if (updateModalClose) updateModalClose.addEventListener('click', closeUpdateModal);
    if (viewModalClose) viewModalClose.addEventListener('click', closeViewModal);
    if (deleteModalClose) deleteModalClose.addEventListener('click', closeDeleteModal);
    
    if (addCancelBtn) addCancelBtn.addEventListener('click', closeAddModal);
    if (updateCancelBtn) updateCancelBtn.addEventListener('click', closeUpdateModal);
    if (viewCloseBtn) viewCloseBtn.addEventListener('click', closeViewModal);
    if (deleteCancelBtn) deleteCancelBtn.addEventListener('click', closeDeleteModal);
    
    if (viewEditBtn) {
        viewEditBtn.addEventListener('click', function() {
            if (currentViewingNote) {
                closeViewModal();
                openUpdateModal(currentViewingNote);
            }
        });
    }
    
    // Function to strip HTML tags from content
    function stripHtmlTags(html) {
        if (!html) return '';
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || '';
    }
    
    // Load all notes from Firestore
    async function loadNotes() {
        const notesContainer = document.getElementById('notes-container');
        notesContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">Loading notes...</p>';
        
        try {
            const db = firebase.firestore();
            const notesRef = db.collection('notes');
            const snapshot = await notesRef.orderBy('createdAt', 'desc').get();
            
            if (snapshot.empty) {
                displayEmptyState();
            } else {
                allNotes = [];
                
                // First, get all emotions to help with mapping
                let emotionsMap = {};
                let emojiToIdMap = {}; 
                try {
                    const emotionsSnapshot = await db.collection('emotions').get();
                    emotionsSnapshot.forEach(doc => {
                        const emotion = doc.data();
                        emotion.id = doc.id;
                        emotionsMap[doc.id] = emotion;
                        
                        if (emotion.icon) {
                            emojiToIdMap[emotion.icon] = doc.id;
                        }
                        
                        if (emotion.name) {
                            emotionsMap[emotion.name.toLowerCase()] = emotion;
                        }
                    });
                } catch (err) {
                    console.error('Could not load emotions map:', err);
                }
                
                snapshot.forEach(doc => {
                    const note = doc.data();
                    note.id = doc.id;
                    
                    if (note.mood && emotionsMap[note.mood]) {
                        note.moodObj = emotionsMap[note.mood];
                    }
                    
                    if (note.emoji && emojiToIdMap[note.emoji]) {
                        note.moodFromEmoji = emojiToIdMap[note.emoji];
                    }
                    
                    allNotes.push(note);
                });
                
                applyFiltersAndDisplay();
            }
        } catch (error) {
            console.error('Error loading notes:', error);
            notesContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: var(--danger);">
                    <i class="fas fa-exclamation-triangle"></i> Error loading notes: ${error.message}
                </div>
            `;
        }
    }
    
    // Load moods for the dropdown
    async function loadMoods() {
        try {
            const db = firebase.firestore();
            const emotionsRef = db.collection('emotions');
            const snapshot = await emotionsRef.get();
            
            const addMoodSelect = document.getElementById('add-note-mood');
            const updateMoodSelect = document.getElementById('update-note-mood');
            const filterMoodSelect = document.getElementById('filter-mood');
            
            let moodOptions = '<option value="">Select a mood</option>';
            let filterOptions = '<option value="all">All Moods</option>';
            
            snapshot.forEach(doc => {
                const emotion = doc.data();
                const emotionId = doc.id;
                moodOptions += `<option value="${emotionId}">${emotion.icon} ${emotion.name}</option>`;
                filterOptions += `<option value="${emotionId}">${emotion.icon} ${emotion.name}</option>`;
            });
            
            // Only update existing elements
            if (addMoodSelect) addMoodSelect.innerHTML = moodOptions;
            if (updateMoodSelect) updateMoodSelect.innerHTML = moodOptions;
            if (filterMoodSelect) filterMoodSelect.innerHTML = filterOptions;
        } catch (error) {
            console.error('Error loading moods:', error);
            showToast(`Error loading moods: ${error.message}`, 'error');
        }
    }
    
    // Load users for the dropdown
    async function loadUsers() {
        try {
            const db = firebase.firestore();
            let userOptions = '<option value="">Select a user</option>';
            let filterOptions = '<option value="all">All Users</option>';
            
            // First, load students from students collection
            const studentsSnapshot = await db.collection('students').get();
            studentsSnapshot.forEach(doc => {
                const student = doc.data();
                if (student.uid) { // Only include students with a uid field
                    const userId = student.uid;
                    const displayName = student.name || 'Unknown Student';
                    userOptions += `<option value="${userId}">${displayName} (Student)</option>`;
                    filterOptions += `<option value="${userId}">${displayName} (Student)</option>`;
                }
            });
            
            // Then load from users collection as fallback
            const usersSnapshot = await db.collection('users').get();
            usersSnapshot.forEach(doc => {
                const user = doc.data();
                const userId = doc.id;
                // Skip if this user was already added from students collection
                const isDuplicate = studentsSnapshot.docs.some(studentDoc => 
                    studentDoc.data().uid === userId
                );
                
                if (!isDuplicate) {
                    const displayName = user.displayName || user.email || 'Unknown User';
                    userOptions += `<option value="${userId}">${displayName}</option>`;
                    filterOptions += `<option value="${userId}">${displayName}</option>`;
                }
            });
            
            const addUserSelect = document.getElementById('add-note-user');
            const filterUserSelect = document.getElementById('filter-user');
            
            // Only update existing elements
            if (addUserSelect) addUserSelect.innerHTML = userOptions;
            if (filterUserSelect) filterUserSelect.innerHTML = filterOptions;
        } catch (error) {
            console.error('Error loading users:', error);
            showToast(`Error loading users: ${error.message}`, 'error');
        }
    }
    
    // Fetch user display name by ID
    async function fetchUserDisplayName(userId) {
        try {
            const db = firebase.firestore();
            
            // First, check the students collection
            const studentsSnapshot = await db.collection('students').where('uid', '==', userId).get();
            
            if (!studentsSnapshot.empty) {
                // Found the user in students collection
                const studentData = studentsSnapshot.docs[0].data();
                return studentData.name || 'Unknown User';
            }
            
            // If not found in students, try the users collection as fallback
            const userDoc = await db.collection('users').doc(userId).get();
            
            if (userDoc.exists) {
                const userData = userDoc.data();
                return userData.displayName || userData.email || 'Unknown User';
            }
            
            return 'Unknown User';
        } catch (error) {
            console.error('Error fetching user:', error);
            return 'Unknown User';
        }
    }
    
    // Get emoji for mood
    async function getMoodEmoji(moodId) {
        try {
            const db = firebase.firestore();
            const moodDoc = await db.collection('emotions').doc(moodId).get();
            
            if (moodDoc.exists) {
                const moodData = moodDoc.data();
                return moodData.icon || '😐';
            }
            
            return '😐';
        } catch (error) {
            console.error('Error fetching mood:', error);
            return '😐';
        }
    }
    
    // Display empty state
    function displayEmptyState() {
        const notesContainer = document.getElementById('notes-container');
        notesContainer.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-sticky-note"></i>
                </div>
                <h3>No Notes Found</h3>
                <p>There are no notes in the system yet.</p>
            </div>
        `;
    }
    
    // Filter and display notes
    function applyFiltersAndDisplay() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
        const moodFilter = activeFilters.mood;
        const userFilter = activeFilters.user;
        const dateFilter = activeFilters.date;
        
        let selectedMoodText = '';
        let selectedMoodEmoji = '';
        if (document.getElementById('filter-mood') && moodFilter !== 'all') {
            const filterSelect = document.getElementById('filter-mood');
            for (let i = 0; i < filterSelect.options.length; i++) {
                if (filterSelect.options[i].value === moodFilter) {
                    selectedMoodText = filterSelect.options[i].text;
                    const emojiMatch = selectedMoodText.match(/^([\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}]+)/u);
                    if (emojiMatch) {
                        selectedMoodEmoji = emojiMatch[1];
                    }
                    break;
                }
            }
        }
        
        let filteredNotes = allNotes.filter(note => {
            // Search term filter
            const titleMatch = searchTerm ? stripHtmlTags(note.title).toLowerCase().includes(searchTerm) : true;
            const descriptionMatch = searchTerm ? stripHtmlTags(note.description).toLowerCase().includes(searchTerm) : true;
            const searchMatch = titleMatch || descriptionMatch;
            
            // Mood filter - handle multiple possible formats
            let moodMatch = moodFilter === 'all';
            
            if (!moodMatch) {
                // Primary match: Compare note.emoji with selectedMoodEmoji
                if (note.emoji && selectedMoodEmoji && note.emoji === selectedMoodEmoji) {
                    moodMatch = true;
                }
                // Secondary match: Compare mood ID with filter value
                else if (note.mood && note.mood.toString() === moodFilter) {
                    moodMatch = true;
                }
                // Tertiary match: Compare moodFromEmoji with filter value
                else if (note.moodFromEmoji && note.moodFromEmoji === moodFilter) {
                    moodMatch = true;
                }
                // Quaternary match: Compare with mood object
                else if (note.moodObj && note.moodObj.id === moodFilter) {
                    moodMatch = true;
                }
            }
            
            // User filter
            const userMatch = userFilter === 'all' || note.userId === userFilter;
            
            // Date filter
            let dateMatch = true;
            if (dateFilter !== 'all') {
                const noteDate = new Date(note.createdAt);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);
                
                const last7Days = new Date(today);
                last7Days.setDate(last7Days.getDate() - 7);
                
                const last30Days = new Date(today);
                last30Days.setDate(last30Days.getDate() - 30);
                
                switch (dateFilter) {
                    case 'today':
                        dateMatch = noteDate >= today;
                        break;
                    case 'yesterday':
                        dateMatch = noteDate >= yesterday && noteDate < today;
                        break;
                    case 'last7days':
                        dateMatch = noteDate >= last7Days;
                        break;
                    case 'last30days':
                        dateMatch = noteDate >= last30Days;
                        break;
                }
            }
            
            return searchMatch && moodMatch && userMatch && dateMatch;
        });
        
        // Reset to first page when filters change
        currentPage = 1;
        displayNotes(filteredNotes);
        renderPagination(filteredNotes);
    }
    
    // Display notes in the UI
    function displayNotes(notes) {
        const notesContainer = document.getElementById('notes-container');
        
        if (notes.length === 0) {
            notesContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                    <div style="font-size: 3rem; color: var(--light-gray); margin-bottom: 1rem;">
                        <i class="fas fa-search"></i>
                    </div>
                    <h3>No matching notes found</h3>
                    <p style="color: var(--medium-gray);">Try adjusting your search or filters.</p>
                </div>
            `;
            document.getElementById('pagination-container').innerHTML = '';
            return;
        }
        
        // Paginate notes
        const startIndex = (currentPage - 1) * notesPerPage;
        const paginatedNotes = notes.slice(startIndex, startIndex + notesPerPage);
        
        const generateNotePromises = paginatedNotes.map(async note => {
            let userName = await fetchUserDisplayName(note.userId);
            
            return `
                <div class="note-card" data-id="${note.noteId}">
                    <div class="note-header">
                        <div class="note-emoji">${note.emoji}</div>
                        <h3 class="note-title">${stripHtmlTags(note.title)}</h3>
                    </div>
                    <div class="note-content">
                        ${stripHtmlTags(note.description)}
                    </div>
                    <div class="note-footer">
                        <div class="note-meta">
                            <span><i class="fas fa-calendar"></i> ${note.date}</span>
                            <span><i class="fas fa-clock"></i> ${note.time}</span>
                            <span><i class="fas fa-user"></i> ${userName}</span>
                        </div>
                    </div>
                </div>
            `;
        });
        
        Promise.all(generateNotePromises).then(noteCards => {
            notesContainer.innerHTML = noteCards.join('');
        });
    }
    
    // Render pagination controls
    function renderPagination(notes) {
        const paginationContainer = document.createElement('div');
        paginationContainer.id = 'pagination-container';
        paginationContainer.className = 'pagination';
        
        if (notes.length <= notesPerPage) {
            // Don't show pagination if all notes fit on one page
            const existingPagination = document.getElementById('pagination-container');
            if (existingPagination) {
                existingPagination.remove();
            }
            return;
        }
        
        const totalPages = Math.ceil(notes.length / notesPerPage);
        
        // Previous button
        const prevBtn = document.createElement('button');
        prevBtn.className = 'page-btn';
        prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevBtn.disabled = currentPage === 1;
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                displayNotes(notes);
                renderPagination(notes);
            }
        });
        paginationContainer.appendChild(prevBtn);
        
        // Page buttons
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        
        if (endPage - startPage < 4 && startPage > 1) {
            startPage = Math.max(1, endPage - 4);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => {
                currentPage = i;
                displayNotes(notes);
                renderPagination(notes);
            });
            paginationContainer.appendChild(pageBtn);
        }
        
        // Next button
        const nextBtn = document.createElement('button');
        nextBtn.className = 'page-btn';
        nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                displayNotes(notes);
                renderPagination(notes);
            }
        });
        paginationContainer.appendChild(nextBtn);
        
        // Replace existing pagination or append to container
        const existingPagination = document.getElementById('pagination-container');
        const notesContainer = document.getElementById('notes-container');
        
        if (existingPagination && notesContainer) {
            existingPagination.replaceWith(paginationContainer);
        } else if (notesContainer) {
            notesContainer.after(paginationContainer);
        }
    }
    
    // Add a new note
    saveAddNoteBtn.addEventListener('click', async function() {
        if (!validateForm(addNoteForm)) {
            return;
        }
        
        saveAddNoteBtn.disabled = true;
        saveAddNoteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        
        try {
            const title = `<p dir="ltr">${document.getElementById('add-note-title').value}</p>`;
            const description = `<p dir="ltr">${document.getElementById('add-note-description').value}</p>`;
            const emoji = document.getElementById('add-note-emoji').value;
            const mood = document.getElementById('add-note-mood').value;
            const userId = document.getElementById('add-note-user').value;
            
            // Generate timestamp
            const now = new Date();
            const createdAt = now.getTime();
            const date = now.toLocaleDateString('en-GB');
            const time = now.toLocaleTimeString('en-US');
            
            // Get next note ID
            const db = firebase.firestore();
            let nextNoteId = 1;
            
            const notesSnapshot = await db.collection('notes').orderBy('noteId', 'desc').limit(1).get();
            if (!notesSnapshot.empty) {
                const lastNote = notesSnapshot.docs[0].data();
                nextNoteId = lastNote.noteId + 1;
            }
            
            // Create new note
            await db.collection('notes').add({
                title,
                description,
                emoji,
                mood,
                userId,
                createdAt,
                date,
                time,
                noteId: nextNoteId
            });
            
            // Log the action
            logAction('Note created', `Created note: ${stripHtmlTags(title)}`);
            
            showToast('Note added successfully');
            closeAddModal();
            loadNotes();
        } catch (error) {
            console.error('Error adding note:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            saveAddNoteBtn.disabled = false;
            saveAddNoteBtn.innerHTML = '<i class="fas fa-save"></i> Save Note';
        }
    });
    
    // Update an existing note
    saveUpdateNoteBtn.addEventListener('click', async function() {
        if (!validateForm(updateNoteForm)) {
            return;
        }
        
        saveUpdateNoteBtn.disabled = true;
        saveUpdateNoteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
        
        try {
            const noteId = parseInt(document.getElementById('update-note-id').value);
            const title = `<p dir="ltr">${document.getElementById('update-note-title').value}</p>`;
            const description = `<p dir="ltr">${document.getElementById('update-note-description').value}</p>`;
            const emoji = document.getElementById('update-note-emoji').value;
            const mood = document.getElementById('update-note-mood').value;
            
            const db = firebase.firestore();
            const notesRef = db.collection('notes');
            
            // Find the note with the matching noteId
            const noteQuery = await notesRef.where('noteId', '==', noteId).get();
            
            if (noteQuery.empty) {
                showToast('Note not found', 'error');
                return;
            }
            
            const noteDoc = noteQuery.docs[0];
            
            // Update the note
            await noteDoc.ref.update({
                title,
                description,
                emoji,
                mood
            });
            
            // Log the action
            logAction('Note updated', `Updated note: ${stripHtmlTags(title)}`);
            
            showToast('Note updated successfully');
            closeUpdateModal();
            loadNotes();
        } catch (error) {
            console.error('Error updating note:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            saveUpdateNoteBtn.disabled = false;
            saveUpdateNoteBtn.innerHTML = '<i class="fas fa-save"></i> Update Note';
        }
    });
    
    // Delete a note
    confirmDeleteBtn.addEventListener('click', async function() {
        if (!noteToDelete) {
            closeDeleteModal();
            return;
        }
        
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
        
        try {
            const noteId = parseInt(noteToDelete);
            const db = firebase.firestore();
            const notesRef = db.collection('notes');
            
            // Find the note with the matching noteId
            const noteQuery = await notesRef.where('noteId', '==', noteId).get();
            
            if (noteQuery.empty) {
                showToast('Note not found', 'error');
                return;
            }
            
            const noteDoc = noteQuery.docs[0];
            const noteData = noteDoc.data();
            
            // Delete the note
            await noteDoc.ref.delete();
            
            // Log the action
            logAction('Note deleted', `Deleted note: ${stripHtmlTags(noteData.title)}`);
            
            showToast('Note deleted successfully');
            closeDeleteModal();
            loadNotes();
        } catch (error) {
            console.error('Error deleting note:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i> Delete Permanently';
        }
    });
    
    // Log actions to audit log
    async function logAction(action, details) {
        try {
            if (typeof logAuditAction === 'function') {
                await logAuditAction(action, details);
            }
        } catch (error) {
            console.error('Error logging action:', error);
        }
    }
}); 