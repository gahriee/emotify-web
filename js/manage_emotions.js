document.addEventListener('DOMContentLoaded', function() {
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            showPage();
            loadEmotions();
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
    
    const addModalOverlay = document.getElementById('add-emotion-modal-overlay');
    const updateModalOverlay = document.getElementById('update-emotion-modal-overlay');
    const deleteModalOverlay = document.getElementById('delete-confirm-modal-overlay');
    const addModalClose = document.getElementById('add-modal-close');
    const updateModalClose = document.getElementById('update-modal-close');
    const deleteModalClose = document.getElementById('delete-modal-close');
    const addCancelBtn = document.getElementById('add-cancel-btn');
    const updateCancelBtn = document.getElementById('update-cancel-btn');
    const deleteCancelBtn = document.getElementById('delete-cancel-btn');
    const addEmotionBtn = document.getElementById('add-emotion-btn');
    const saveAddEmotionBtn = document.getElementById('save-add-emotion-btn');
    const saveUpdateEmotionBtn = document.getElementById('save-update-emotion-btn');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    const addEmotionForm = document.getElementById('add-emotion-form');
    const updateEmotionForm = document.getElementById('update-emotion-form');
    let emotionToDelete = null;
    
    function openAddModal() {
        addEmotionForm.reset();
        addModalOverlay.classList.add('active');
        document.getElementById('add-emotion-name').focus();
    }
    
    function openUpdateModal(emotionData) {
        if (!emotionData) return;
        
        document.getElementById('update-emotion-id').value = emotionData.id;
        document.getElementById('update-emotion-name').value = emotionData.name;
        document.getElementById('update-emotion-icon').value = emotionData.icon;
        document.getElementById('update-emotion-description').value = emotionData.description;
        
        updateModalOverlay.classList.add('active');
        document.getElementById('update-emotion-name').focus();
    }
    
    function openDeleteModal(emotionId, emotionName) {
        emotionToDelete = emotionId;
        document.getElementById('delete-emotion-id').value = emotionId;
        document.getElementById('delete-emotion-name').textContent = emotionName || 'this emotion';
        deleteModalOverlay.classList.add('active');
    }
    
    function closeAddModal() {
        addModalOverlay.classList.remove('active');
    }
    
    function closeUpdateModal() {
        updateModalOverlay.classList.remove('active');
    }
    
    function closeDeleteModal() {
        deleteModalOverlay.classList.remove('active');
        emotionToDelete = null;
    }
    
    addEmotionBtn.addEventListener('click', openAddModal);
    
    addModalClose.addEventListener('click', closeAddModal);
    updateModalClose.addEventListener('click', closeUpdateModal);
    deleteModalClose.addEventListener('click', closeDeleteModal);
    
    addCancelBtn.addEventListener('click', closeAddModal);
    updateCancelBtn.addEventListener('click', closeUpdateModal);
    deleteCancelBtn.addEventListener('click', closeDeleteModal);
    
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
    
    document.querySelectorAll('.form-control').forEach(input => {
        input.addEventListener('input', function() {
            this.classList.remove('is-invalid');
        });
    });
    
    async function loadEmotions() {
        const emotionsContainer = document.getElementById('emotions-container');
        emotionsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">Loading emotions...</p>';
        
        try {
            const db = firebase.firestore();
            const emotionsRef = db.collection('emotions');
            const snapshot = await emotionsRef.get();
            
            if (snapshot.empty) {
                emotionsContainer.innerHTML = `
                    <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 3rem 0;">
                        <div style="font-size: 3rem; color: var(--light-gray); margin-bottom: 1rem;">
                            <i class="fas fa-smile"></i>
                        </div>
                        <h3>No Emotions Found</h3>
                        <p style="color: var(--medium-gray); margin-bottom: 1.5rem;">There are no emotions in the system yet. Add your first emotion to get started.</p>
                        <button class="btn btn-primary" id="empty-add-btn">
                            <i class="fas fa-plus"></i> Add Emotion
                        </button>
                    </div>
                `;
                
                document.getElementById('empty-add-btn').addEventListener('click', openAddModal);
            } else {
                let emotionCards = '';
                
                snapshot.forEach(doc => {
                    const emotion = doc.data();
                    const emotionId = doc.id;
                    
                    emotionCards += `
                        <div class="emotion-card" data-id="${emotionId}">
                            <div class="emotion-icon">
                                <span>${emotion.icon || '😊'}</span>
                            </div>
                            <div class="emotion-details">
                                <h3 class="emotion-name">${emotion.name}</h3>
                                <p class="emotion-description">${emotion.description || 'No description provided'}</p>
                                <div class="emotion-actions">
                                    <button class="btn btn-sm btn-edit" data-id="${emotionId}" title="Edit emotion">
                                        <i class="fas fa-pencil-alt"></i> Edit
                                    </button>
                                    <button class="btn btn-sm btn-delete" data-id="${emotionId}" title="Delete emotion">
                                        <i class="fas fa-trash-alt"></i> Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                });
                
                emotionsContainer.innerHTML = emotionCards;
                
                document.querySelectorAll('.btn-edit').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const emotionId = this.getAttribute('data-id');
                        editEmotion(emotionId);
                    });
                });
                
                document.querySelectorAll('.btn-delete').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const emotionId = this.getAttribute('data-id');
                        const emotionName = this.closest('.emotion-card').querySelector('.emotion-name').textContent;
                        openDeleteModal(emotionId, emotionName);
                    });
                });
            }
        } catch (error) {
            console.error('Error loading emotions:', error);
            emotionsContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: var(--danger);">
                    <i class="fas fa-exclamation-triangle"></i> Error loading emotions: ${error.message}
                </div>
            `;
        }
    }
    
    async function editEmotion(emotionId) {
        try {
            const db = firebase.firestore();
            const docRef = db.collection('emotions').doc(emotionId);
            const doc = await docRef.get();
            
            if (doc.exists) {
                const emotion = doc.data();
                openUpdateModal({...emotion, id: emotionId});
            } else {
                showToast('Emotion not found', 'error');
            }
        } catch (error) {
            console.error('Error getting emotion:', error);
            showToast(`Error: ${error.message}`, 'error');
        }
    }
    
    saveAddEmotionBtn.addEventListener('click', async function() {
        if (!validateForm(addEmotionForm)) {
            return;
        }
        
        saveAddEmotionBtn.disabled = true;
        saveAddEmotionBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        
        try {
            const name = document.getElementById('add-emotion-name').value;
            const icon = document.getElementById('add-emotion-icon').value;
            const description = document.getElementById('add-emotion-description').value;
            
            const emotionData = {
                name,
                icon,
                description,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const db = firebase.firestore();
            await db.collection('emotions').add(emotionData);
            
            await auditLogger.logEmotionCreated(emotionData.name, emotionData.name, {
                icon: icon,
                description: description
            });
            
            await loadEmotions();
            
            showToast('Emotion added successfully');
            
            closeAddModal();
        } catch (error) {
            console.error('Error adding emotion:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            saveAddEmotionBtn.disabled = false;
            saveAddEmotionBtn.innerHTML = '<i class="fas fa-save"></i> Save Emotion';
        }
    });
    
    saveUpdateEmotionBtn.addEventListener('click', async function() {
        if (!validateForm(updateEmotionForm)) {
            return;
        }
        
        saveUpdateEmotionBtn.disabled = true;
        saveUpdateEmotionBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
        
        try {
            const emotionId = document.getElementById('update-emotion-id').value;
            const name = document.getElementById('update-emotion-name').value;
            const icon = document.getElementById('update-emotion-icon').value;
            const description = document.getElementById('update-emotion-description').value;
            
            const emotionData = {
                name,
                icon,
                description,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const db = firebase.firestore();
            await db.collection('emotions').doc(emotionId).update(emotionData);
            
            await auditLogger.logEmotionUpdated(emotionId, name, {
                icon: icon,
                description: description
            });
            
            await loadEmotions();
            
            showToast('Emotion updated successfully');
            
            closeUpdateModal();
        } catch (error) {
            console.error('Error updating emotion:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            saveUpdateEmotionBtn.disabled = false;
            saveUpdateEmotionBtn.innerHTML = '<i class="fas fa-save"></i> Update Emotion';
        }
    });
    
    confirmDeleteBtn.addEventListener('click', async function() {
        if (!emotionToDelete) return;
        
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
        
        try {
            const db = firebase.firestore();
            
            const emotionDoc = await db.collection('emotions').doc(emotionToDelete).get();
            const emotionData = emotionDoc.data();
            
            await db.collection('emotions').doc(emotionToDelete).delete();
            
            await auditLogger.logEmotionDeleted(emotionToDelete, emotionData.name, {
                icon: emotionData.icon,
                description: emotionData.description
            });
            
            await loadEmotions();
            
            showToast('Emotion deleted successfully');
            
            closeDeleteModal();
        } catch (error) {
            console.error('Error deleting emotion:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i> Delete Permanently';
        }
    });
}); 