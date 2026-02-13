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

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ Server: http://localhost:${PORT}`));
