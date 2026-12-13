
// Get HTML elements
const medicineImage = document.getElementById("medicineImage");
const preview = document.getElementById("preview");
const scanButton = document.getElementById("scanButton");

const scanCount = document.getElementById("scanCount");
const medicineCount = document.getElementById("medicineCount");
const reportCount = document.getElementById("reportCount");

let totalScans = Number(localStorage.getItem("totalScans")) || 0;
let totalRecords = Number(localStorage.getItem("totalRecords")) || 0;
let totalReports = Number(localStorage.getItem("totalReports")) || 0;
// DISPLAY SAVED DASHBOARD STATISTICS
scanCount.textContent = totalScans;
medicineCount.textContent = totalRecords;
reportCount.textContent = totalReports;

// Update image preview and scan counter
medicineImage.addEventListener("change", function () {
    preview.innerHTML = "";

    const files = Array.from(this.files);

    const validImages = files.filter(file =>
        file.type.startsWith("image/")
    );

    scanCount.textContent = totalScans + validImages.length;

    if (validImages.length === 0) {
        preview.textContent = "No valid images selected.";
        return;
    }

    validImages.forEach(file => {
        const reader = new FileReader();

        reader.onload = function (event) {
            const image = document.createElement("img");

            image.src = event.target.result;
            image.alt = "Selected medicine package";

            preview.appendChild(image);
        };

        reader.readAsDataURL(file);
    });
});


// Analyze button - connect to Python backend
scanButton.addEventListener("click", async function () {
    const files = Array.from(medicineImage.files);

    const validImages = files.filter(file =>
        file.type.startsWith("image/")
    );

    if (validImages.length === 0) {
        alert("Please upload a valid medicine image first.");
        return;
    }

    scanButton.disabled = true;
    scanButton.textContent = "Uploading...";

    try {
        
let allExtractedText = [];

for (const file of validImages) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
        "http://127.0.0.1:8000/analyze",
        {
            method: "POST",
            body: formData
        }
    );

    const data = await response.json();

    if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Image analysis failed.");
    }

    allExtractedText.push({
    filename: file.name,
    text: data.extracted_text || [],
    confidence: data.average_confidence || 0
});
}
// UPDATE DASHBOARD STATISTICS
totalScans += validImages.length;
totalRecords++;

scanCount.textContent = totalScans;
medicineCount.textContent = totalRecords;
localStorage.setItem("totalScans", totalScans);
localStorage.setItem("totalRecords", totalRecords);
       const ocrText = document.getElementById("ocrText");

ocrText.textContent = allExtractedText.map(item => {
    const extracted = item.text
        .map(result => typeof result === "string" ? result : result.text || "")
        .filter(text => text.trim() !== "");

    return "Image: " + item.filename + "\n" +
        (extracted.length
            ? extracted.join("\n")
            : "No readable text found.");
}).join("\n\n--------------------\n\n");

// CALCULATE AVERAGE OCR CONFIDENCE
const averageOCRConfidence = allExtractedText.length
    ? allExtractedText.reduce(
        (total, item) => total + item.confidence, 0
      ) / allExtractedText.length
    : 0;

document.getElementById("ocrConfidence").textContent =
    (averageOCRConfidence * 100).toFixed(1) + "%";

// ORGANIZE RECOGNITION REPORT DETAILS

const combinedOCRText = allExtractedText.map(item =>
    item.text.map(result =>
        typeof result === "string" ? result : result.text || ""
    ).join(" ")
).join(" ");

const strengthMatch = combinedOCRText.match(
    /\b\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|IU)\b/i
);

const batchMatch = combinedOCRText.match(
    /\b(?:batch|b\.?\s*no\.?|lot)\s*[:#\-]?\s*([A-Z0-9\-\/]+)/i
);

const expiryMatch = combinedOCRText.match(
    /\bexp(?:iry)?\.?\s*(?:date)?\s*[:\-]?\s*(\d{1,2}[\/\-]\d{2,4})/i
);

document.getElementById("medicineName").textContent =
    "Not confirmed - verify package";

document.getElementById("medicineStrength").textContent =
    strengthMatch ? strengthMatch[0] : "Not detected";

document.getElementById("batchNumber").textContent =
    batchMatch ? batchMatch[1] : "Not detected";

document.getElementById("expiryDate").textContent =
    expiryMatch ? expiryMatch[1] : "Not detected";
    // UPDATE MEDICINE INFORMATION SECTION

document.getElementById("infoMedicineName").textContent =
    document.getElementById("medicineName").textContent;

document.getElementById("infoMedicineStrength").textContent =
    document.getElementById("medicineStrength").textContent;

document.getElementById("infoBatchNumber").textContent =
    document.getElementById("batchNumber").textContent;

document.getElementById("infoExpiryDate").textContent =
    document.getElementById("expiryDate").textContent;
        const results = document.getElementById("analysisResults");
        results.style.display = "block";
        results.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
        // GENERATE MEDISCAN REPORT

const reportContainer = document.querySelector(
    "#reports .report-container"
);
// UPDATE SAFETY REPORT COUNTER
totalReports++;
reportCount.textContent = totalReports;
localStorage.setItem("totalReports", totalReports);

const reportText = `
MEDISCAN AI - MEDICINE ANALYSIS REPORT

Date: ${new Date().toLocaleString()}

Medicine Name: ${document.getElementById("medicineName").textContent}
Strength: ${document.getElementById("medicineStrength").textContent}
Batch Number: ${document.getElementById("batchNumber").textContent}
Expiry Date: ${document.getElementById("expiryDate").textContent}
OCR Confidence: ${document.getElementById("ocrConfidence").textContent}

UPLOADED IMAGES AND EXTRACTED TEXT:

${allExtractedText.map(item => `
Image: ${item.filename}
OCR Confidence: ${(item.confidence * 100).toFixed(1)}%

Extracted Text:
${item.text.map(result =>
    typeof result === "string" ? result : result.text || ""
).join("\n")}
`).join("\n----------------------\n")}

NOTE: OCR results are unverified. Check all details against
the original medicine packaging. This report is not medical advice.
`;

reportContainer.innerHTML = `
    <div class="report-icon">✓</div>
    <h3>Report Generated Successfully!</h3>
    <p>Your medicine analysis report is ready.</p>
    <button id="downloadReportButton" class="analyze-button">
        Download Report ↓
    </button>
`;

document.getElementById("downloadReportButton")
    .addEventListener("click", function () {
        const blob = new Blob([reportText], {
            type: "text/plain"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "MediScan_Analysis_Report.txt";
        link.click();

        URL.revokeObjectURL(url);
    });

    } catch (error) {
        console.error(error);
        alert("Backend connection failed. Check your server.");
    } finally {
        scanButton.disabled = false;
        scanButton.textContent = "Analyze Medicine";
    }
});
// CLEAR DASHBOARD DATA

document.getElementById("resetDashboard")
    .addEventListener("click", function () {

        totalScans = 0;
        totalRecords = 0;
        totalReports = 0;

        localStorage.removeItem("totalScans");
        localStorage.removeItem("totalRecords");
        localStorage.removeItem("totalReports");

        scanCount.textContent = 0;
        medicineCount.textContent = 0;
        reportCount.textContent = 0;

        alert("Dashboard data cleared successfully!");
    });