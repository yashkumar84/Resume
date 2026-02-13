# Resume Analyzer - Setup Instructions

## Quick Start

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Set Gemini API Key:**

   ```bash
   export GEMINI_API_KEY="your_api_key_here"
   ```

   Get your free API key from: https://ai.google.dev/

3. **Run the server:**

   ```bash
   npm start
   ```

4. **Open in browser:**
   ```
   http://localhost:3000
   ```

## Features

- ✅ Upload resume (TXT, PDF, DOC, DOCX)
- ✅ AI-powered analysis using Gemini
- ✅ ATS Score calculation
- ✅ Project extraction
- ✅ Skills identification
- ✅ Improvement suggestions

## Project Structure

```
server.js       - Express backend (31 lines)
public/index.html - Frontend (HTML+CSS+JS - 75 lines)
package.json    - Dependencies
```

**Total: ~110 lines of code!**
