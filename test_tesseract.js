import Tesseract from "tesseract.js";

async function testOCR() {
    console.log("Testing Tesseract.js...");
    try {
        // We'll use a very small dummy buffer or just try to initialize
        // Since we don't have a real image, we just check if it can load the worker/engine
        const worker = await Tesseract.createWorker('eng');
        console.log("Tesseract Worker initialized successfully!");
        await worker.terminate();
    } catch (error) {
        console.error("Tesseract test failed:", error);
        process.exit(1);
    }
}

testOCR();
