/**
 * TypeZen Persistence Layer - Final Production Version
 * Optimized for Sliding Window (Chapter-based) Storage
 */

const DB_NAME = "TypeZenDB";
const STORE_NAME = "books";

/**
 * Initializes the IndexedDB instance.
 */
async function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 2); // Version 2 for Chapter Schema
        
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id" });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject("IndexedDB failed to initialize.");
    });
}

/**
 * Saves or updates a book with chapter-specific progress.
 * @param {string} id - Unique UUID
 * @param {string} title - Book Title
 * @param {Array} chapters - Array of {title, content} objects
 * @param {number} currentChapter - Index of the active chapter
 * @param {number} progressInChapter - Character index within the active chapter
 */
async function saveBook(id, title, content, globalIndex = 0) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        
        const bookData = { 
            id, 
            title, 
            content, // The full text string
            globalIndex, // Absolute character position
            lastPlayed: Date.now() 
        };

        store.put(bookData);
        tx.oncomplete = () => resolve();
    });
}

/**
 * Retrieves all stored books for the Library view.
 */
async function getAllBooks() {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject("Could not retrieve library.");
    });
}

/**
 * Permanently removes a book from the local storage.
 */
async function deleteBook(id) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(id);

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject("Failed to delete book.");
    });
}