# TypeZen: High-Performance Zen Typing Reader
TypeZen is a commercial-grade web application designed for "Active Reading" and stress-releasing. It transforms your PDFs into a focused, distraction-free typing environment, allowing you to transcribe books in real-time. This method improves typing speed, muscle memory, and deep comprehension of the text.

Built with a Nord (Arctic Ice) aesthetic, the system prioritizes eye ergonomics and high-speed performance through a custom-built "Sliding Window" rendering engine.

---------------------------------------------------------------------

## Purpose
Traditional reading is passive. TypeZen makes it active. By requiring the user to type every character of a book, it bridges the gap between a typing tutor and an e-reader. It is designed for:

Language Learners: Master spelling and syntax by transcribing foreign literature.

Speed Typists: Practice with real-world, complex prose rather than random word strings.

Students: Deeply internalize textbooks and study materials through tactile repetition.

## Key Functionalities
1. Advanced PDF Sanitization
TypeZen handles the "messy" reality of PDF text extraction:

De-kerning: Automatically fixes broken words (e.g., i n f o r m a t i o n becomes information).

Typography Normalization: Automatically converts curly quotes (“ ”), smart apostrophes (’), and various dashes (—, –) into standard keyboard-typable ASCII characters.

Ligature Correction: Resolves complex PDF characters like ﬁ and ﬂ into standard letters.

2. Linear Sliding Window Engine
To maintain 60FPS performance even with 1,000-page books, TypeZen utilizes a sliding window:

Infinite Scroll: The DOM only renders a 5,000-character "window" at a time.

Focus Mask: A vertical gradient mask fades out text at the top and bottom of the screen, keeping your eyes locked on the active center line.

State Persistence: Powered by IndexedDB, your absolute character position is saved locally. You can close your browser and resume at the exact letter you left off.

3. Integrated Translation Module
Double-click any word in the text stream to trigger an instant translation overlay. This allows readers to stay in the "flow" without switching tabs to a dictionary.

4. Real-time Analytics
WPM (Words Per Minute): Calculated based on the standard 5-character-per-word metric.

Accuracy: Tracks mistakes in real-time without interrupting the typing flow.

Progress Tracking: A visual percentage bar shows your completion relative to the entire volume.

## Tech Stack
Backend: Python (Flask)

PDF Processing: PyPDF2 + Unicodedata

Frontend: Vanilla JavaScript (ES6+), CSS3

Database: IndexedDB (Client-side browser storage)

API: Google Translator (via deep-translator)

## How to Use
Installation
Clone the repository:
```bash
git clone https://github.com/your-username/typezen.git
cd typezen
```

Install dependencies:
```bash
pip install flask pypdf2 deep-translator
```

Run the application:
```bash
python app.py
```

Access in browser: Navigate to http://127.0.0.1:5000.

## Operation
- Upload: Click "Add New Book" and select any PDF.

- Type: Once the book loads, simply start typing. The system will automatically track your focus.

- Navigate: Use the "Library" button to switch between different books. Your progress in each is saved independently.

Reset: If you wish to clear all data, you can delete the TypeZenDB in your browser's Developer Tools (Inspect -> Application -> IndexedDB).
