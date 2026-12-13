
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps, ImageEnhance
from io import BytesIO
import easyocr
import numpy as np

app = FastAPI(title="MediScan AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load OCR model only when the first image is analyzed
ocr_reader = None


@app.get("/")
def home():
    return {
        "message": "Welcome to MediScan AI Backend!",
        "status": "Running"
    }


@app.post("/analyze")
async def analyze_medicine(file: UploadFile = File(...)):
    global ocr_reader

    if not file.content_type or not file.content_type.startswith("image/"):
        return {
            "status": "error",
            "message": "Please upload a valid image."
        }

    image_data = await file.read()

    try:
        image = Image.open(
            BytesIO(image_data)
        ).convert("RGB")

        # Image preprocessing
        image = ImageOps.grayscale(image)
        image = ImageOps.autocontrast(image)
        image = ImageEnhance.Contrast(image).enhance(1.5)
        image = ImageEnhance.Sharpness(image).enhance(1.5)

        image_array = np.array(image)

    except Exception:
        return {
            "status": "error",
            "message": "The uploaded file is not a valid image."
        }

    try:
        if ocr_reader is None:
            ocr_reader = easyocr.Reader(["en"], gpu=False)

        results = ocr_reader.readtext(image_array)

        extracted_text = [
            {
                "text": text,
                "confidence": round(float(confidence), 3)
            }
            for (coordinates, text, confidence) in results
        ]

        average_confidence = (
            round(
                sum(item["confidence"] for item in extracted_text)
                / len(extracted_text),
                3
            )
            if extracted_text else 0
        )

        return {
            "status": "success",
            "message": "Image analyzed successfully!",
            "filename": file.filename,
            "extracted_text": extracted_text,
            "average_confidence": average_confidence,
            "note": "OCR results are unverified. Check all details against the original packaging."
        }

    except Exception as error:
        return {
            "status": "error",
            "message": "OCR processing failed.",
            "details": str(error)
        }
