/**
 * TypeZen Core Engine - Linear Sliding Window Version
 * Features: Absolute character tracking, 5000-char render chunks, 
 * and persistent global progress.
 */

// DOM Elements
const dashboard = document.getElementById('dashboard');
const reader = document.getElementById('reader');
const bookList = document.getElementById('book-list');
const textStream = document.getElementById('text-stream');
const hiddenInput = document.getElementById('hidden-input');
const uploadInput = document.getElementById('pdf-upload');

// Global State
let currentBook = null;
let globalOffset = 0;   // Where the current "window" starts in the book
let charIndexInWindow = 0; // Where the user is inside the current 5000-char chunk
let mistakes = 0;
let sessionStartTime = null;
let isTyping = false;

const WINDOW_SIZE = 5000; // Optimal for performance and DOM stability

// --- INITIALIZATION ---
window.onload = async () => {
    await renderLibrary();
    document.addEventListener('click', (e) => {
        if (!reader.classList.contains('hidden') && e.target.id !== 'back-to-lib') {
            hiddenInput.focus();
        }
    });
};

// --- LIBRARY MANAGEMENT ---
async function renderLibrary() {
    const books = await getAllBooks();
    if (books.length === 0) {
        bookList.innerHTML = '<div class="empty-state">Your library is empty. Upload a PDF to begin.</div>';
        return;
    }

    bookList.innerHTML = books.map(book => {
        // Simple linear percentage calculation
        const totalChars = book.content.length;
        const currentProgress = (book.globalIndex || 0);
        const percent = ((currentProgress / totalChars) * 100).toFixed(1);

        return `
            <div class="book-card" onclick="startBook('${book.id}')">
                <div class="book-info">
                    <h3>${book.title}</h3>
                    <p>${(totalChars / 1000).toFixed(0)}k characters</p>
                </div>
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${percent}%"></div>
                    <span>${percent}%</span>
                </div>
                <button class="delete-btn" onclick="event.stopPropagation(); removeBook('${book.id}')">Delete</button>
            </div>
        `;
    }).join('');
}

// --- UPLOAD HANDLER ---
uploadInput.addEventListener('change', async () => {
    const file = uploadInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    const btnLabel = document.querySelector('.primary-btn[for="pdf-upload"]');
    btnLabel.innerText = "Processing Text...";

    try {
        const response = await fetch('/upload', { method: 'POST', body: formData });
        const data = await response.json();

        if (data.content) {
            // Save the entire string as 'content'
            await saveBook(data.id, data.title, data.content, 0);
            await renderLibrary();
            startBook(data.id);
        } else {
            alert("Error: " + data.error);
        }
    } catch (err) {
        alert("Server connection failed.");
    } finally {
        btnLabel.innerText = "Add New Book";
    }
});

// --- LINEAR SLIDING WINDOW ENGINE ---
async function startBook(bookId) {
    const books = await getAllBooks();
    currentBook = books.find(b => b.id === bookId);
    
    // Resume global index
    const totalSavedProgress = currentBook.globalIndex || 0;
    
    // Calculate which window we were in
    globalOffset = Math.floor(totalSavedProgress / WINDOW_SIZE) * WINDOW_SIZE;
    charIndexInWindow = totalSavedProgress % WINDOW_SIZE;
    
    mistakes = 0;
    isTyping = false;
    sessionStartTime = null;

    dashboard.classList.add('hidden');
    reader.classList.remove('hidden');
    
    renderCurrentWindow();
}

function renderCurrentWindow() {
    textStream.innerHTML = "";
    
    // Get the specific chunk of the book
    const chunk = currentBook.content.substring(globalOffset, globalOffset + WINDOW_SIZE);
    
    // Update Percentage UI
    const totalPercent = (( (globalOffset + charIndexInWindow) / currentBook.content.length) * 100).toFixed(2);
    document.getElementById('live-progress').innerText = `${totalPercent}%`;

    const fragment = document.createDocumentFragment();
    chunk.split('').forEach((char, i) => {
        const span = document.createElement('span');
        span.innerText = char;
        // Mark characters already typed in this window as correct
        if (i < charIndexInWindow) span.className = 'correct';
        fragment.appendChild(span);
    });
    
    textStream.appendChild(fragment);
    updateCaret();
    hiddenInput.value = "";
    hiddenInput.focus();
}

// --- CORE TYPING LOGIC ---
hiddenInput.addEventListener('keydown', async (e) => {
    const spans = textStream.querySelectorAll('span');
    
    if (!isTyping && e.key.length === 1) {
        isTyping = true;
        sessionStartTime = new Date();
    }

    if (e.key === 'Backspace') {
        if (charIndexInWindow > 0) {
            charIndexInWindow--;
            spans[charIndexInWindow].className = '';
            updateCaret();
        }
        return;
    }

    if (e.key.length !== 1) return;

    if (charIndexInWindow < spans.length) {
        if (e.key === spans[charIndexInWindow].innerText) {
            spans[charIndexInWindow].className = 'correct';
        } else {
            spans[charIndexInWindow].className = 'incorrect';
            mistakes++;
        }
        charIndexInWindow++;
        updateCaret();
        
        // Save absolute position every 20 characters
        if (charIndexInWindow % 20 === 0) persistProgress();

        // Check if window is complete
        if (charIndexInWindow >= spans.length) {
            handleWindowComplete();
        }
    }
});

async function handleWindowComplete() {
    globalOffset += WINDOW_SIZE;
    charIndexInWindow = 0;
    
    if (globalOffset < currentBook.content.length) {
        await persistProgress();
        renderCurrentWindow();
    } else {
        alert("Congratulations! You have finished the book.");
        goBackToLibrary();
    }
}

function updateCaret() {
    const spans = textStream.querySelectorAll('span');
    if (charIndexInWindow < spans.length) {
        const activeSpan = spans[charIndexInWindow];
        document.querySelectorAll('.active-char').forEach(el => el.classList.remove('active-char'));
        activeSpan.classList.add('active-char');
        activeSpan.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

async function persistProgress() {
    if (currentBook) {
        // Save total characters typed (globalOffset + charIndexInWindow)
        await saveBook(
            currentBook.id, 
            currentBook.title, 
            currentBook.content, 
            globalOffset + charIndexInWindow
        );
    }
}

// --- STATISTICS ENGINE ---
setInterval(() => {
    if (!isTyping || !sessionStartTime) return;
    const timeElapsed = (new Date() - sessionStartTime) / 60000; 
    const wpm = Math.round(((globalOffset + charIndexInWindow) / 5) / timeElapsed);
    const accuracy = (globalOffset + charIndexInWindow) > 0 ? 
        Math.round((( (globalOffset + charIndexInWindow) - mistakes) / (globalOffset + charIndexInWindow)) * 100) : 100;
    
    document.getElementById('live-wpm').innerText = wpm;
    document.getElementById('live-acc').innerText = accuracy + "%";
}, 1000);

// --- NAVIGATION & TRANSLATION ---
function goBackToLibrary() {
    persistProgress().then(() => {
        location.reload(); 
    });
}

document.getElementById('back-to-lib').onclick = goBackToLibrary;

async function removeBook(id) {
    if (confirm("Permanently remove this book?")) {
        await deleteBook(id);
        await renderLibrary();
    }
}

textStream.addEventListener('dblclick', async () => {
    const selection = window.getSelection().toString().trim();
    if (!selection) return;
    const popup = document.getElementById('translator-popup');
    const range = window.getSelection().getRangeAt(0);
    const rect = range.getBoundingClientRect();
    popup.style.top = `${rect.top + window.scrollY - 100}px`;
    popup.style.left = `${rect.left + window.scrollX}px`;
    popup.classList.remove('hidden');
    document.getElementById('word-orig').innerText = selection;
    document.getElementById('word-trans').innerText = "Translating...";
    const response = await fetch('/translate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ word: selection, target: 'en' }) 
    });
    const data = await response.json();
    document.getElementById('word-trans').innerText = data.translated;
});

document.addEventListener('mousedown', (e) => {
    const popup = document.getElementById('translator-popup');
    if (!popup.contains(e.target)) popup.classList.add('hidden');
});