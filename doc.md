# 📄 Project: AI Resume Analyzer with Node.js & Gemini

This guide will walk you through building a professional Resume Analyzer. The app will take a PDF, extract the text (even from images), and use Gemini AI to provide an ATS score and improvement tips.

---

## **1. Prerequisite: The "Brain" of the Project**

Before coding, you must enable the Google Gemini API.

1.  **Enable the API:** Go to the [Google Cloud Console API Library](https://console.cloud.google.com/apis/library).
2.  **Project:** Select or create a project (e.g., `demoapp`).
3.  **Search & Enable:** Search for **"Generative Language API"** and click **Enable**.
4.  **Get Key:** Go to [Google AI Studio](https://aistudio.google.com/), click "Get API Key," and "Create API key in existing project" (select your `demoapp`).

## Guide: Setting Up Your Gemini API Key (2026 Edition)

Follow these steps to generate a working API key for your Node.js or Python projects. This method ensures your project is correctly registered on Google Cloud to avoid "Model Not Found" (404) errors.

### Step 1: Enable the API on Google Cloud

Before going to AI Studio, you must activate the "brain" of the project in the Google Cloud Console.

1.  **Open the API Library:** Go to [Google Cloud Console API Library](https://console.cloud.google.com/apis/library).
2.  **Select/Create Project:** \* In the top-left dropdown, select an existing project (like `demoapp`) or click **"New Project"**.
3.  **Enable the Service:**
    - Search for **"Generative Language API"**.
    - Click on it and click the **"Enable"** button.
    - _Note: If it’s already enabled, you’re good to go._

### Step 2: Choose Your Model

Google updates models frequently. Always check which model is currently the best for performance versus cost.

1.  **Check Models:** Visit the [Gemini Model List](https://ai.google.dev/gemini-api/docs/models).
2.  **Current Recommendation:** For students, **`gemini-2.5-flash`** is currently the best "all-rounder" (fast, free tier available, and very smart).
3.  **Note:** Older models like `gemini-1.5-flash` are now deprecated and will return errors.

### Step 3: Generate the Key in AI Studio

Now that the Cloud project is ready, we link it to AI Studio to get the key.

1.  **Go to AI Studio:** Open [aistudio.google.com](https://aistudio.google.com/).
2.  **Click "Get API key":** Found on the left-hand sidebar.
3.  **Import Your Project:** \* Click **"Create API key"**.
    - Choose the option **"Create API key in existing project"**.
    - Search for and select the project you enabled in Step 1 (e.g., `demoapp`).
4.  **Copy Your Key:** Save this key in a secure place (like a `.env` file). **Never share this key publicly.**

### Step 4: Simple Node.js Test

Create `.env` file:

```plaintext
GEMINI_API_KEY=your_actual_api_key_here
```

Use this snippet to verify your setup:

```javascript
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// const genAI = new GoogleGenerativeAI("YOUR_NEW_API_KEY");
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function test() {
  try {
    // Using the 'latest' alias often solves the 404 issue
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(
      "Respond with 'Key is working!'",
    );
    console.log(result.response.text());
  } catch (error) {
    console.error("Getting an error:", error.message);
    // If it still says 404, the API might take 3-5 minutes to propagate
    // to the AI Studio key after enabling it in Cloud Console.
  }
}

test();
```

---

## **2. Installation Guide**

Create project

```bash
mkdir resume-analyser-project
cd resume-analyser-project
```

Folder structure

```plaintext
resume-analyser-project/
├── node_modules/
├── public/
│   └── index.html    <-- Your Frontend
├── .env              <-- Your API Key
├── package.json
└── server.js         <-- Your Backend
```

Run these commands one by one in your project terminal to install the necessary tools.

```bash
# Initialize the project
npm init -y

# Web framework to handle the server and routes
npm i express

# Allows your frontend to talk to this backend
npm i cors

# Loads your API key safely from a .env file
npm i dotenv

# Middleware for handling PDF file uploads
npm i multer

# Extracts raw text from digital PDF files
npm i pdf-parse

# OCR tool to read text from scanned or image-based PDFs
npm i tesseract.js

# The official SDK to connect to Google Gemini AI
npm i @google/generative-ai
```

Open your package.json file and add `"type": "module"`

## **3. Environment Setup**

Create a `.env` File

```.env
GEMINI_API_KEY=your_actual_api_key_here
PORT=3000
```

## **4. Create the Server (`server.js)`**

server.js

```javascript
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import pdfParse from "pdf-parse";
import Tesseract from "tesseract.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();
const app = express();
app.use(cors(), express.json(), express.static("public"));

// ✅ Multer (Memory Storage) & Gemini Setup
const upload = multer({ storage: multer.memoryStorage() });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ✅ OCR Function: For scanned PDFs or images
async function extractTextFromImage(imageBuffer) {
  console.log("📸 Scanned PDF detected. Attempting OCR...");
  const {
    data: { text },
  } = await Tesseract.recognize(imageBuffer, "eng");
  return text;
}

// ✅ Gemini AI Function: Ensures we get structured JSON data
async function askGeminiForJSON(prompt) {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent(
    `Return ONLY valid JSON. No markdown.\n${prompt}`,
  );
  const raw = result.response.text();
  try {
    return JSON.parse(raw);
  } catch {
    // Fallback if AI includes extra text
    return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  }
}

app.get("/", (req, res) => res.send("Resume Analyzer is Online 🚀"));

app.post("/resume/upload", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file || req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "Please upload a PDF file." });
    }

    const targetRole = req.body.targetRole || "Software Developer";
    console.log("📄 Processing Resume...");

    // ✅ Step 1: Extract Text
    let resumeText = (await pdfParse(req.file.buffer)).text?.trim() || "";

    // ✅ Step 2: Fallback to OCR if PDF is empty/scanned
    if (resumeText.length < 50) {
      resumeText = await extractTextFromImage(req.file.buffer);
    }

    if (resumeText.length < 50)
      throw new Error("Could not read resume content.");

    // ✅ Step 3: AI Analysis
    const prompt = `
      Act as an ATS Expert. Analyze this resume for a "${targetRole}" position.
      Return JSON with these keys: 
      atsScore (0-100), strengths[], weakAreas[], missingSkills[], projectGaps[], quickFixes[], oneLineVerdict.
      
      Resume Content: ${resumeText}
    `;

    const analysis = await askGeminiForJSON(prompt);

    // ✅ Step 4: Send results back to student
    res.json({
      success: true,
      targetRole,
      fileName: req.file.originalname,
      analysis,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server: http://localhost:${PORT}`));
```

## **6. Student Challenges**

- The "Usage Monitor": Create a variable to count how many resumes the class has analyzed since the server started.
- The "Safety Filter": Update Multer to reject any file that is larger than 5MB.

## **5. Frontend**

Create `public/index.html` file

```html
<!DOCTYPE html>
<html>
  <head>
    <title>Resume AI - Student Version</title>
    <style>
      body {
        font-family: sans-serif;
        max-width: 600px;
        margin: 20px auto;
        line-height: 1.6;
      }
      .box {
        border: 1px solid #ccc;
        padding: 20px;
        border-radius: 8px;
      }
      #result {
        display: none;
        background: #f4f4f4;
        padding: 15px;
        margin-top: 20px;
      }
      .error {
        color: red;
        font-weight: bold;
      }
    </style>
  </head>
  <body>
    <div class="box">
      <h1>Resume Analyzer</h1>
      <form id="uploadForm">
        <input type="file" id="resume" accept=".pdf" required /><br /><br />
        <input
          type="text"
          id="targetRole"
          placeholder="Target Role (e.g. Java Developer)"
          value="Software Developer"
        /><br /><br />
        <button type="submit" id="btn">Analyze Now</button>
      </form>

      <p id="status"></p>

      <div id="result">
        <h2>ATS Score: <span id="score"></span>/100</h2>
        <p><strong>Verdict:</strong> <span id="verdict"></span></p>
        <h3>Suggestions:</h3>
        <ul id="suggestions"></ul>
      </div>
    </div>

    <script>
      const form = document.getElementById("uploadForm");

      form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const file = document.getElementById("resume").files[0];
        const role = document.getElementById("targetRole").value;
        const status = document.getElementById("status");
        const resultDiv = document.getElementById("result");

        // 1. Prepare Data
        const formData = new FormData();
        formData.append("resume", file);
        formData.append("targetRole", role);

        status.innerText = "Processing... please wait.";
        resultDiv.style.display = "none";

        try {
          // 2. Call API
          const response = await fetch("/resume/upload", {
            method: "POST",
            body: formData,
          });

          const data = await response.json();
          if (!response.ok) throw new Error(data.error);

          // 3. Display Data
          document.getElementById("score").innerText = data.analysis.atsScore;
          document.getElementById("verdict").innerText =
            data.analysis.oneLineVerdict;

          const list = document.getElementById("suggestions");
          list.innerHTML = data.analysis.quickFixes
            .map((item) => `<li>${item}</li>`)
            .join("");

          resultDiv.style.display = "block";
          status.innerText = "Success!";
        } catch (err) {
          status.innerHTML = `<span class="error">Error: ${err.message}</span>`;
        }
      });
    </script>
  </body>
</html>
```
