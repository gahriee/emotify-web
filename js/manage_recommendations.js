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
    
    const addModalOverlay = document.getElementById('add-recommendation-modal-overlay');
    const updateModalOverlay = document.getElementById('update-recommendation-modal-overlay');
    const deleteModalOverlay = document.getElementById('delete-confirm-modal-overlay');
    const addModalClose = document.getElementById('add-modal-close');
    const updateModalClose = document.getElementById('update-modal-close');
    const deleteModalClose = document.getElementById('delete-modal-close');
    const addCancelBtn = document.getElementById('add-cancel-btn');
    const updateCancelBtn = document.getElementById('update-cancel-btn');
    const deleteCancelBtn = document.getElementById('delete-cancel-btn');
    const addRecommendationBtn = document.getElementById('add-recommendation-btn');
    const saveAddRecommendationBtn = document.getElementById('save-add-recommendation-btn');
    const saveUpdateRecommendationBtn = document.getElementById('save-update-recommendation-btn');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    const addRecommendationForm = document.getElementById('add-recommendation-form');
    const updateRecommendationForm = document.getElementById('update-recommendation-form');
    let recommendationToDelete = null;
    let currentFilter = 'all';
    let availableEmotions = [];
    
    function openAddModal() {
        addRecommendationForm.reset();
        addModalOverlay.classList.add('active');
        document.getElementById('add-recommendation-title').focus();
    }
    
    function openUpdateModal(recommendationData) {
        if (!recommendationData) return;
        
        document.getElementById('update-recommendation-id').value = recommendationData.id;
        document.getElementById('update-recommendation-title').value = recommendationData.title;
        document.getElementById('update-recommendation-emotion').value = recommendationData.emotionId;
        document.getElementById('update-recommendation-text').value = recommendationData.text;
        
        updateModalOverlay.classList.add('active');
        document.getElementById('update-recommendation-title').focus();
    }
    
    function openDeleteModal(recommendationId, recommendationTitle) {
        recommendationToDelete = recommendationId;
        document.getElementById('delete-recommendation-id').value = recommendationId;
        document.getElementById('delete-recommendation-title').textContent = recommendationTitle || 'this recommendation';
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
        recommendationToDelete = null;
    }
    
    addRecommendationBtn.addEventListener('click', openAddModal);
    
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
    
    document.querySelectorAll('.form-control, .form-select').forEach(input => {
        input.addEventListener('input', function() {
            this.classList.remove('is-invalid');
        });
    });
    
    async function loadEmotions() {
        try {
            const db = firebase.firestore();
            const emotionsRef = db.collection('emotions');
            const snapshot = await emotionsRef.get();
            
            if (!snapshot.empty) {
                availableEmotions = [];
                const addSelect = document.getElementById('add-recommendation-emotion');
                const updateSelect = document.getElementById('update-recommendation-emotion');
                const emotionFilters = document.getElementById('emotion-filters');
                
                addSelect.innerHTML = '<option value="">Select an emotion</option>';
                updateSelect.innerHTML = '<option value="">Select an emotion</option>';
                
                const allFiltersHtml = '<div class="emotion-pill active" data-emotion="all">All Emotions</div>';
                let filtersHtml = '';
                
                snapshot.forEach(doc => {
                    const emotion = doc.data();
                    const emotionId = doc.id;
                    
                    availableEmotions.push({
                        id: emotionId,
                        name: emotion.name,
                        icon: emotion.icon
                    });
                    
                    addSelect.innerHTML += `<option value="${emotionId}">${emotion.icon} ${emotion.name}</option>`;
                    updateSelect.innerHTML += `<option value="${emotionId}">${emotion.icon} ${emotion.name}</option>`;
                    
                    const emotionClass = `emotion-${emotion.name.toLowerCase()}`;
                    filtersHtml += `
                        <div class="emotion-pill ${emotionClass}" data-emotion="${emotionId}">
                            ${emotion.icon} ${emotion.name}
                        </div>
                    `;
                });
                
                emotionFilters.innerHTML = allFiltersHtml + filtersHtml;
                
                document.querySelectorAll('.emotion-pill').forEach(pill => {
                    pill.addEventListener('click', function() {
                        document.querySelectorAll('.emotion-pill').forEach(p => {
                            p.classList.remove('active');
                        });
                        
                        this.classList.add('active');
                        currentFilter = this.getAttribute('data-emotion');
                        loadRecommendations();
                    });
                });
                
                await loadRecommendations();
            } else {
                showToast('No emotions found. Please add emotions first before adding recommendations.', 'error');
                
                const recommendationsContainer = document.getElementById('recommendations-container');
                recommendationsContainer.innerHTML = `
                    <div style="text-align: center; padding: 2rem;">
                        <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: var(--warning); margin-bottom: 1rem;"></i>
                        <h3>No Emotions Available</h3>
                        <p>Please add emotions in the <a href="manage_emotions.html">Manage Emotions</a> section before adding recommendations.</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error loading emotions:', error);
            showToast(`Error loading emotions: ${error.message}`, 'error');
        }
    }
    
    async function loadRecommendations() {
        const recommendationsContainer = document.getElementById('recommendations-container');
        recommendationsContainer.innerHTML = '<p style="text-align: center;">Loading recommendations...</p>';
        
        try {
            const db = firebase.firestore();
            let recommendationsRef = db.collection('recommendations');
            let snapshot;
            
            if (currentFilter !== 'all') {
                snapshot = await recommendationsRef.where('emotionId', '==', currentFilter).get();
            } else {
                snapshot = await recommendationsRef.get();
            }
            
            if (snapshot.empty) {
                if (currentFilter !== 'all') {
                    const emotion = availableEmotions.find(e => e.id === currentFilter);
                    const emotionName = emotion ? emotion.name : 'this emotion';
                    recommendationsContainer.innerHTML = `
                        <div style="text-align: center; padding: 2rem;">
                            <h3>No Recommendations Found</h3>
                            <p>There are no recommendations for ${emotionName} yet.</p>
                            <button class="btn btn-primary" id="empty-add-btn">
                                <i class="fas fa-plus"></i> Add Recommendation
                            </button>
                        </div>
                    `;
                } else {
                    recommendationsContainer.innerHTML = `
                        <div style="text-align: center; padding: 2rem;">
                            <h3>No Recommendations Found</h3>
                            <p>There are no recommendations in the system yet. Add your first recommendation to get started.</p>
                            <button class="btn btn-primary" id="empty-add-btn">
                                <i class="fas fa-plus"></i> Add Recommendation
                            </button>
                        </div>
                    `;
                }
                
                document.getElementById('empty-add-btn').addEventListener('click', openAddModal);
            } else {
                let recommendationCards = '';
                
                snapshot.forEach(doc => {
                    const recommendation = doc.data();
                    const recommendationId = doc.id;
                    
                    const emotion = availableEmotions.find(e => e.id === recommendation.emotionId);
                    const emotionName = emotion ? emotion.name : 'Unknown';
                    const emotionIcon = emotion ? emotion.icon : '❓';
                    const emotionClass = emotion ? `emotion-${emotionName.toLowerCase()}` : '';
                    
                    recommendationCards += `
                        <div class="recommendation-card" data-id="${recommendationId}" data-emotion="${recommendation.emotionId}">
                            <div class="recommendation-header">
                                <h3 class="recommendation-title">${recommendation.title}</h3>
                                <span class="recommendation-emotion ${emotionClass}">
                                    ${emotionIcon} ${emotionName}
                                </span>
                            </div>
                            <div class="recommendation-content">
                                <p class="recommendation-text">${recommendation.text}</p>
                            </div>
                            <div class="recommendation-footer">
                                <button class="btn btn-sm btn-edit" data-id="${recommendationId}" title="Edit recommendation">
                                    <i class="fas fa-pencil-alt"></i> Edit
                                </button>
                                <button class="btn btn-sm btn-delete" data-id="${recommendationId}" title="Delete recommendation">
                                    <i class="fas fa-trash-alt"></i> Delete
                                </button>
                            </div>
                        </div>
                    `;
                });
                
                recommendationsContainer.innerHTML = recommendationCards;
                
                document.querySelectorAll('.btn-edit').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const recommendationId = this.getAttribute('data-id');
                        editRecommendation(recommendationId);
                    });
                });
                
                document.querySelectorAll('.btn-delete').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const recommendationId = this.getAttribute('data-id');
                        const recommendationTitle = this.closest('.recommendation-card').querySelector('.recommendation-title').textContent;
                        openDeleteModal(recommendationId, recommendationTitle);
                    });
                });
            }
        } catch (error) {
            console.error('Error loading recommendations:', error);
            recommendationsContainer.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--danger);">
                    <i class="fas fa-exclamation-triangle"></i> Error loading recommendations: ${error.message}
                </div>
            `;
        }
    }
    
    async function editRecommendation(recommendationId) {
        try {
            const db = firebase.firestore();
            const docRef = db.collection('recommendations').doc(recommendationId);
            const doc = await docRef.get();
            
            if (doc.exists) {
                const recommendation = doc.data();
                openUpdateModal({...recommendation, id: recommendationId});
            } else {
                showToast('Recommendation not found', 'error');
            }
        } catch (error) {
            console.error('Error getting recommendation:', error);
            showToast(`Error: ${error.message}`, 'error');
        }
    }
    
    saveAddRecommendationBtn.addEventListener('click', async function() {
        if (!validateForm(addRecommendationForm)) {
            return;
        }
        
        saveAddRecommendationBtn.disabled = true;
        saveAddRecommendationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        
        try {
            const title = document.getElementById('add-recommendation-title').value;
            const emotionId = document.getElementById('add-recommendation-emotion').value;
            const text = document.getElementById('add-recommendation-text').value;
            
            const emotion = availableEmotions.find(e => e.id === emotionId);
            const emotionName = emotion ? emotion.name : 'Unknown emotion';
            
            const recommendationData = {
                title,
                emotionId,
                text,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const db = firebase.firestore();
            const docRef = await db.collection('recommendations').add(recommendationData);
            
            await auditLogger.logRecommendationCreated(docRef.id, title, emotionName, {
                emotionId: emotionId,
                text: text
            });
            
            await loadRecommendations();
            
            showToast('Recommendation added successfully');
            
            closeAddModal();
        } catch (error) {
            console.error('Error adding recommendation:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            saveAddRecommendationBtn.disabled = false;
            saveAddRecommendationBtn.innerHTML = '<i class="fas fa-save"></i> Save Recommendation';
        }
    });
    
    saveUpdateRecommendationBtn.addEventListener('click', async function() {
        if (!validateForm(updateRecommendationForm)) {
            return;
        }
        
        saveUpdateRecommendationBtn.disabled = true;
        saveUpdateRecommendationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
        
        try {
            const recommendationId = document.getElementById('update-recommendation-id').value;
            const title = document.getElementById('update-recommendation-title').value;
            const emotionId = document.getElementById('update-recommendation-emotion').value;
            const text = document.getElementById('update-recommendation-text').value;
            
            const emotion = availableEmotions.find(e => e.id === emotionId);
            const emotionName = emotion ? emotion.name : 'Unknown emotion';
            
            const recommendationData = {
                title,
                emotionId,
                text,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const db = firebase.firestore();
            await db.collection('recommendations').doc(recommendationId).update(recommendationData);
            
            await auditLogger.logRecommendationUpdated(recommendationId, title, emotionName, {
                emotionId: emotionId,
                text: text
            });
            
            await loadRecommendations();
            
            showToast('Recommendation updated successfully');
            
            closeUpdateModal();
        } catch (error) {
            console.error('Error updating recommendation:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            saveUpdateRecommendationBtn.disabled = false;
            saveUpdateRecommendationBtn.innerHTML = '<i class="fas fa-save"></i> Update Recommendation';
        }
    });
    
    confirmDeleteBtn.addEventListener('click', async function() {
        if (!recommendationToDelete) return;
        
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
        
        try {
            const db = firebase.firestore();
            
            const recommendationRef = db.collection('recommendations').doc(recommendationToDelete);
            const recommendationDoc = await recommendationRef.get();
            const recommendationData = recommendationDoc.data();
            const title = recommendationData.title || 'Unknown recommendation';
            
            await recommendationRef.delete();
            
            await auditLogger.logRecommendationDeleted(recommendationToDelete, title, {
                emotionId: recommendationData.emotionId
            });
            
            await loadRecommendations();
            
            showToast('Recommendation deleted successfully');
            
            closeDeleteModal();
        } catch (error) {
            console.error('Error deleting recommendation:', error);
            showToast(`Error: ${error.message}`, 'error');
        } finally {
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i> Delete Permanently';
        }
    });
}); 