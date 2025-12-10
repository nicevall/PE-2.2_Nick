// ===================================
// DATA
// ===================================

const articlesData = [
    {
        id: 1,
        title: "El Bosque Amazónico: Pulmón del Planeta",
        description: "Descubre la increíble biodiversidad del Amazonas y su importancia crucial para el equilibrio ecológico mundial.",
        imageColor: "linear-gradient(135deg, #1e4d2b 0%, #2d6a4f 100%)",
        emoji: "🌳",
        likes: 42
    },
    {
        id: 2,
        title: "Arrecifes de Coral: Ciudades Submarinas",
        description: "Explora los vibrantes ecosistemas de coral y las miles de especies que dependen de ellos para sobrevivir.",
        imageColor: "linear-gradient(135deg, #0077be 0%, #00b4d8 100%)",
        emoji: "🐠",
        likes: 38
    },
    {
        id: 3,
        title: "La Migración de las Mariposas Monarca",
        description: "Un viaje extraordinario de miles de kilómetros que estas delicadas criaturas realizan cada año.",
        imageColor: "linear-gradient(135deg, #ff6b35 0%, #f7931e 100%)",
        emoji: "🦋",
        likes: 56
    }
];

// ===================================
// STATE MANAGEMENT
// ===================================

let appState = {
    articles: [],
    comments: [],
    likedArticles: new Set(),
    isLoading: false,
    hasError: false,
    undoAction: null
};

// ===================================
// DOM ELEMENTS
// ===================================

const elements = {
    skeletonContainer: document.getElementById('skeletonContainer'),
    articlesContainer: document.getElementById('articlesContainer'),
    emptyState: document.getElementById('emptyState'),
    errorState: document.getElementById('errorState'),
    errorMessage: document.getElementById('errorMessage'),
    retryBtn: document.getElementById('retryBtn'),
    loadFromEmptyBtn: document.getElementById('loadFromEmptyBtn'),
    commentForm: document.getElementById('commentForm'),
    commentInput: document.getElementById('commentInput'),
    commentsList: document.getElementById('commentsList'),
    undoToast: document.getElementById('undoToast'),
    undoMessage: document.getElementById('undoMessage'),
    undoBtn: document.getElementById('undoBtn')
};

// ===================================
// UTILITY FUNCTIONS
// ===================================

// Simulate async operation with random success/failure
function simulateAsyncOperation(duration = 2000, failureRate = 0.3) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (Math.random() < failureRate) {
                reject(new Error('Error de conexión con el servidor'));
            } else {
                resolve();
            }
        }, duration);
    });
}

// Show/hide elements
function showElement(element) {
    if (element) element.style.display = 'block';
}

function hideElement(element) {
    if (element) element.style.display = 'none';
}

// ===================================
// SKELETON LOADERS
// ===================================

function showSkeletonLoaders() {
    hideElement(elements.articlesContainer);
    hideElement(elements.emptyState);
    hideElement(elements.errorState);
    elements.skeletonContainer.style.display = 'grid';
}

function hideSkeletonLoaders() {
    hideElement(elements.skeletonContainer);
}

// ===================================
// ARTICLES LOADING
// ===================================

async function loadArticles() {
    if (appState.isLoading) return;

    appState.isLoading = true;
    appState.hasError = false;

    // Show skeleton loaders
    showSkeletonLoaders();

    try {
        // Simulate async operation (1.5 seconds for Lighthouse, 10% failure rate)
        await simulateAsyncOperation(1500, 0.1);

        // Success: load articles
        appState.articles = [...articlesData];
        renderArticles();

        appState.isLoading = false;

    } catch (error) {
        // Error: show error state
        appState.hasError = true;
        appState.isLoading = false;
        showErrorState(error.message);
    }
}

function renderArticles() {
    hideSkeletonLoaders();
    hideElement(elements.emptyState);
    hideElement(elements.errorState);

    if (appState.articles.length === 0) {
        showElement(elements.emptyState);
        return;
    }

    elements.articlesContainer.innerHTML = '';
    elements.articlesContainer.style.display = 'grid';

    appState.articles.forEach(article => {
        const articleCard = createArticleCard(article);
        elements.articlesContainer.appendChild(articleCard);
    });
}

function createArticleCard(article) {
    const card = document.createElement('div');
    card.className = 'article-card';
    card.dataset.articleId = article.id;

    const isLiked = appState.likedArticles.has(article.id);

    card.innerHTML = `
        <div class="article-image" style="background: ${article.imageColor}; display: flex; align-items: center; justify-content: center; font-size: 5rem;">
            ${article.emoji}
        </div>
        <div class="article-content">
            <h3 class="article-title">${article.title}</h3>
            <p class="article-description">${article.description}</p>
            <div class="article-footer">
                <button class="like-btn ${isLiked ? 'liked' : ''}" data-article-id="${article.id}">
                    ${isLiked ? '❤️' : '🤍'} ${article.likes}
                </button>
            </div>
        </div>
    `;

    // Add like button event listener
    const likeBtn = card.querySelector('.like-btn');
    likeBtn.addEventListener('click', () => handleLike(article.id));

    return card;
}

// ===================================
// OPTIMISTIC UI - LIKES
// ===================================

async function handleLike(articleId) {
    const article = appState.articles.find(a => a.id === articleId);
    if (!article) return;

    const wasLiked = appState.likedArticles.has(articleId);
    const previousLikes = article.likes;

    // OPTIMISTIC UPDATE: Update UI immediately
    if (wasLiked) {
        appState.likedArticles.delete(articleId);
        article.likes--;
    } else {
        appState.likedArticles.add(articleId);
        article.likes++;
    }

    // Update UI with optimistic state
    updateLikeButton(articleId, !wasLiked, article.likes);

    // Store undo action
    const undoAction = {
        type: 'like',
        articleId,
        wasLiked,
        previousLikes
    };

    // Show undo toast
    showUndoToast(
        wasLiked ? 'Me gusta eliminado' : 'Me gusta añadido',
        undoAction
    );

    try {
        // Simulate server request (1 second, 10% failure rate)
        await simulateAsyncOperation(1000, 0.1);

        // Success: keep the optimistic update
        console.log('Like guardado en el servidor');

    } catch (error) {
        // Error: revert the optimistic update
        console.error('Error al guardar like:', error);

        if (wasLiked) {
            appState.likedArticles.add(articleId);
            article.likes = previousLikes;
        } else {
            appState.likedArticles.delete(articleId);
            article.likes = previousLikes;
        }

        updateLikeButton(articleId, wasLiked, previousLikes);

        // Show error message
        showTemporaryMessage('Error al guardar. Se revirtió el cambio.', 'error');
    }
}

function updateLikeButton(articleId, isLiked, likesCount) {
    const likeBtn = document.querySelector(`.like-btn[data-article-id="${articleId}"]`);
    if (!likeBtn) return;

    likeBtn.classList.toggle('liked', isLiked);
    likeBtn.classList.add('optimistic');
    likeBtn.innerHTML = `${isLiked ? '❤️' : '🤍'} ${likesCount}`;

    setTimeout(() => {
        likeBtn.classList.remove('optimistic');
    }, 500);
}

// ===================================
// OPTIMISTIC UI - COMMENTS
// ===================================

let commentIdCounter = 1;

elements.commentForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const commentText = elements.commentInput.value.trim();
    if (!commentText) return;

    const tempId = `temp-${Date.now()}-${commentIdCounter++}`;
    const newComment = {
        id: tempId,
        text: commentText,
        author: 'Tú',
        timestamp: new Date().toISOString(),
        isPending: true,
        hasError: false
    };

    // Store the input value for undo
    const inputValue = commentText;

    // Clear input immediately
    elements.commentInput.value = '';

    // OPTIMISTIC UPDATE: Add comment to UI immediately
    appState.comments.unshift(newComment);
    renderComments();

    // Store undo action
    const undoAction = {
        type: 'comment',
        commentId: tempId,
        commentText: inputValue
    };

    // Show undo toast
    showUndoToast('Comentario publicado', undoAction);

    try {
        // Simulate server request (1 second, 10% failure rate)
        await simulateAsyncOperation(1000, 0.1);

        // Success: confirm comment
        const comment = appState.comments.find(c => c.id === tempId);
        if (comment) {
            comment.isPending = false;
            const newId = `comment-${Date.now()}`;
            comment.id = newId;
            updateCommentInDOM(tempId, newId, 'success');
        }

        console.log('Comentario guardado en el servidor');

    } catch (error) {
        // Error: mark comment as failed
        console.error('Error al publicar comentario:', error);

        const comment = appState.comments.find(c => c.id === tempId);
        if (comment) {
            comment.hasError = true;
            comment.isPending = false;
            updateCommentInDOM(tempId, tempId, 'error');
        }

        showTemporaryMessage('Error al publicar comentario. Puedes eliminarlo o reintentar.', 'error');
    }
});

function renderComments() {
    elements.commentsList.innerHTML = '';

    if (appState.comments.length === 0) {
        elements.commentsList.innerHTML = `
            <div class="empty-state" style="padding: 40px 20px;">
                <p style="color: var(--text-light); font-size: 1.1rem;">No hay comentarios aún. ¡Sé el primero en comentar!</p>
            </div>
        `;
        return;
    }

    appState.comments.forEach(comment => {
        const commentElement = createCommentElement(comment);
        elements.commentsList.appendChild(commentElement);
    });
}

function createCommentElement(comment) {
    const div = document.createElement('div');
    div.className = `comment-item ${comment.isPending ? 'optimistic' : ''} ${comment.hasError ? 'error' : ''}`;
    div.dataset.commentId = comment.id;

    let statusText = '';
    if (comment.isPending) {
        statusText = '⏳ Enviando...';
    } else if (comment.hasError) {
        statusText = '❌ Error al enviar';
    } else {
        statusText = '✓ Publicado';
    }

    div.innerHTML = `
        <div class="comment-header">
            <span class="comment-author">${comment.author}</span>
            <span class="comment-status">${statusText}</span>
        </div>
        <p class="comment-text">${comment.text}</p>
        <button class="delete-btn" data-comment-id="${comment.id}">Eliminar</button>
    `;

    // Add delete button event listener
    const deleteBtn = div.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => handleDeleteComment(comment.id));

    return div;
}

function updateCommentInDOM(oldId, newId, status) {
    const commentElement = document.querySelector(`.comment-item[data-comment-id="${oldId}"]`);
    if (!commentElement) return;

    commentElement.dataset.commentId = newId;
    commentElement.classList.remove('optimistic', 'error');

    const statusElement = commentElement.querySelector('.comment-status');

    if (status === 'error') {
        commentElement.classList.add('error');
        statusElement.textContent = '❌ Error al enviar';
    } else {
        statusElement.textContent = '✓ Publicado';
    }

    const deleteBtn = commentElement.querySelector('.delete-btn');
    deleteBtn.dataset.commentId = newId;
}

async function handleDeleteComment(commentId) {
    const commentIndex = appState.comments.findIndex(c => c.id === commentId);
    if (commentIndex === -1) return;

    const deletedComment = { ...appState.comments[commentIndex] };

    // OPTIMISTIC UPDATE: Remove from UI immediately
    const commentElement = document.querySelector(`.comment-item[data-comment-id="${commentId}"]`);
    if (commentElement) {
        commentElement.classList.add('removing');
    }

    setTimeout(() => {
        appState.comments.splice(commentIndex, 1);
        renderComments();
    }, 400);

    // Store undo action
    const undoAction = {
        type: 'deleteComment',
        comment: deletedComment,
        index: commentIndex
    };

    // Show undo toast
    showUndoToast('Comentario eliminado', undoAction);

    try {
        // Simulate server request
        await simulateAsyncOperation(800, 0.1);

        console.log('Comentario eliminado del servidor');

    } catch (error) {
        // Error: restore comment
        appState.comments.splice(commentIndex, 0, deletedComment);
        renderComments();
        showTemporaryMessage('Error al eliminar. Se restauró el comentario.', 'error');
    }
}

// ===================================
// UNDO FUNCTIONALITY
// ===================================

let undoTimeout;

function showUndoToast(message, undoAction) {
    appState.undoAction = undoAction;
    elements.undoMessage.textContent = message;
    elements.undoToast.classList.remove('hiding');
    showElement(elements.undoToast);

    // Clear previous timeout
    if (undoTimeout) {
        clearTimeout(undoTimeout);
    }

    // Hide after 4 seconds
    undoTimeout = setTimeout(() => {
        hideUndoToast();
    }, 4000);
}

function hideUndoToast() {
    elements.undoToast.classList.add('hiding');
    setTimeout(() => {
        hideElement(elements.undoToast);
        elements.undoToast.classList.remove('hiding');
        appState.undoAction = null;
    }, 300);
}

elements.undoBtn.addEventListener('click', () => {
    if (!appState.undoAction) return;

    const action = appState.undoAction;

    if (action.type === 'like') {
        // Undo like
        const article = appState.articles.find(a => a.id === action.articleId);
        if (article) {
            if (action.wasLiked) {
                appState.likedArticles.add(action.articleId);
            } else {
                appState.likedArticles.delete(action.articleId);
            }
            article.likes = action.previousLikes;
            updateLikeButton(action.articleId, action.wasLiked, action.previousLikes);
        }
    } else if (action.type === 'comment') {
        // Undo comment
        const commentIndex = appState.comments.findIndex(c => c.id === action.commentId);
        if (commentIndex !== -1) {
            appState.comments.splice(commentIndex, 1);
            renderComments();
        }
        // Restore input value
        elements.commentInput.value = action.commentText;
    } else if (action.type === 'deleteComment') {
        // Undo delete comment
        appState.comments.splice(action.index, 0, action.comment);
        renderComments();
    }

    hideUndoToast();
    showTemporaryMessage('Acción deshecha', 'success');
});

// ===================================
// ERROR STATE
// ===================================

function showErrorState(message) {
    hideSkeletonLoaders();
    hideElement(elements.articlesContainer);
    hideElement(elements.emptyState);

    elements.errorMessage.textContent = message;
    showElement(elements.errorState);
}

// ===================================
// TEMPORARY MESSAGES
// ===================================

function showTemporaryMessage(message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? 'var(--error-color)' : 'var(--success-color)'};
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        z-index: 1000;
        animation: slideInRight 0.3s ease;
        font-weight: 600;
    `;
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);

    setTimeout(() => {
        messageDiv.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (document.body.contains(messageDiv)) {
                document.body.removeChild(messageDiv);
            }
        }, 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOutRight {
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// ===================================
// EVENT LISTENERS
// ===================================

elements.retryBtn.addEventListener('click', loadArticles);
elements.loadFromEmptyBtn.addEventListener('click', loadArticles);

// ===================================
// INITIALIZATION
// ===================================

function init() {
    // Hide all states initially
    hideElement(elements.emptyState);
    hideElement(elements.articlesContainer);
    hideElement(elements.errorState);
    hideElement(elements.skeletonContainer);

    // Render empty comments
    renderComments();

    console.log('%c🌿 NatureBlog Inicializado', 'color: #2d6a4f; font-size: 16px; font-weight: bold;');
    console.log('%cCaracterísticas implementadas:', 'color: #52b788; font-weight: bold;');
    console.log('✓ Skeleton Loaders con animación shimmer');
    console.log('✓ Optimistic UI para likes y comentarios');
    console.log('✓ Estados vacíos con CTA');
    console.log('✓ Manejo de errores con retry');
    console.log('✓ Funcionalidad de deshacer (4 segundos)');
    console.log('%cCargando artículos automáticamente...', 'color: #95d5b2; font-style: italic;');

    // Auto-load articles on page load
    loadArticles();
}

// Start the application
init();
