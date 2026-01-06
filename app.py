import os
import re
import uuid
from flask import Flask, render_template, request, jsonify
from PyPDF2 import PdfReader
from deep_translator import GoogleTranslator

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

def sanitize_extracted_text(text):
    """Normalizes typography (curly quotes, dashes) to keyboard-standard symbols."""
    # Mapping for special characters to standard keyboard keys
    replacements = {
        # Curly single quotes / apostrophes
        '‘': "'", '’': "'", '`': "'",
        # Curly double quotes
        '“': '"', '”': '"',
        # Dashes
        '–': '-', '—': '-',
        # Ligatures (keeping your existing ones)
        'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl'
    }
    
    for char, rep in replacements.items():
        text = text.replace(char, rep)
    
    # Standardize De-kerning
    text = re.sub(r'(?<=\b\w) (?=\w\b)', '', text)
    
    # Standardize Punctuation Snapping
    text = re.sub(r'\s+([,.!?;:])', r'\1', text)
    
    # Standardize whitespace (Convert newlines/tabs to single space)
    text = re.sub(r'\s+', ' ', text)
    
    return text.strip()
def split_into_chapters(text):
    """
    Advanced segmenter for novels using word-based numbering (ONE, TWO)
    and Roman Numerals (IV, X), while capturing front-matter.
    """
    # Expanded Pattern: CHAPTER 1, Chapter One, or just "ONE" at the start of lines
    # This covers digits, Roman numerals, and words up to THIRTY-SIX
    num_words = "ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|THIRTEEN|FOURTEEN|FIFTEEN|SIXTEEN|SEVENTEEN|EIGHTEEN|NINETEEN|TWENTY|THIRTY|FORTY|FIFTY"
    pattern = rf'(?i)(?:\b(?:CHAPTER|BOOK|PART|SECTION)\b\s+(?:\d+|[IVXLCDM]+|{num_words})|^\s*(?:{num_words})\s*$)'
    
    markers = list(re.finditer(pattern, text, re.MULTILINE))
    chapters = []
    
    # 1. Capture Everything before the first detected marker
    first_marker_pos = markers[0].start() if markers else len(text)
    if first_marker_pos > 50:
        chapters.append({
            "title": "Introduction / Front Matter",
            "content": text[:first_marker_pos].strip()
        })

    if not markers:
        # Fallback for books with no headers
        return [{"title": f"Section {i//8000 + 1}", "content": text[i:i+8000]} 
                for i in range(0, len(text), 8000)]

    # 2. Iterate through markers
    for i in range(len(markers)):
        start = markers[i].start()
        end = markers[i+1].start() if i+1 < len(markers) else len(text)
        
        title = markers[i].group().strip().upper()
        content = text[start:end].strip()
        
        # 3. Table of Contents Protection
        # If the content is very short (e.g., < 500 chars), it's likely a TOC entry.
        # We append TOC entries to the "Front Matter" rather than making them chapters.
        if len(content) < 500:
            if chapters:
                chapters[0]["content"] += "\n" + content
            continue
            
        chapters.append({"title": title, "content": content})

    return chapters

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload():
    file = request.files.get('file')
    if not file: return jsonify({'error': 'No file'}), 400
    
    book_id = str(uuid.uuid4())
    path = os.path.join(app.config['UPLOAD_FOLDER'], f"{book_id}.pdf")
    file.save(path)
    
    try:
        reader = PdfReader(path)
        # Extract and clean the entire book as one string
        full_text = " ".join([p.extract_text() or "" for p in reader.pages])
        clean_text = sanitize_extracted_text(full_text)
        
        os.remove(path)
        # We send back 'content' as a single string, not a list of chapters
        return jsonify({
            'id': book_id, 
            'title': file.filename.rsplit('.', 1)[0], 
            'content': clean_text 
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/translate', methods=['POST'])
def translate():
    data = request.json
    try:
        res = GoogleTranslator(source='auto', target=data.get('target', 'en')).translate(data.get('word', ''))
        return jsonify({'translated': res})
    except:
        return jsonify({'translated': 'Error'})

if __name__ == '__main__':
    app.run(debug=True, port=5000, threaded=True)