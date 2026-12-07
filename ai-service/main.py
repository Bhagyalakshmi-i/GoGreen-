
import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"

import setuptools
import distutils

import tensorflow as tf
from tensorflow import keras

from fastapi import FastAPI, UploadFile, File, HTTPException

from PIL import Image, ImageOps, UnidentifiedImageError
from pathlib import Path
from io import BytesIO
from threading import Lock

import numpy as np
import json
import warnings

# Configuration
BASE = Path(__file__).resolve().parent
MODELS = BASE / "models"

IMG_SIZE = (224, 224)
THRESHOLD = 0.85

MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS

warnings.simplefilter(
    "error",
    Image.DecompressionBombWarning
)

# Load class names
with open(MODELS / "class_names.json") as file:
    CLASS_NAMES = json.load(file)

# Match GoGreen database category names
CATEGORY_MAP = {
    "plastic": "Plastic",
    "paper": "Paper",
    "metal": "Metal",
    "glass": "Glass",
    "organic": "Organic",
    "ewaste": "E-waste",
    "general": "General"
}

# Load trained AI model
print("Loading GoGreen AI model...")

model = keras.models.load_model(
    MODELS / "final_model.keras",
    compile=False
)

prediction_lock = Lock()

print("GoGreen AI model loaded successfully!")

# Initialize FastAPI
app = FastAPI(
    title="GoGreen AI Service",
    description="AI-powered waste classification API",
    version="1.0.0"
)


# Home endpoint
@app.get("/")
def home():

    return {
        "service": "GoGreen AI",
        "status": "running",
        "model": "MobileNetV2",
        "version": "1.0.0"
    }


# Health check endpoint
@app.get("/health")
def health():

    return {
        "status": "healthy",
        "modelLoaded": True,
        "categories": [
            CATEGORY_MAP[name]
            for name in CLASS_NAMES
        ],
        "confidenceThreshold": THRESHOLD
    }


# Image preprocessing
def preprocess_image(contents):

    try:

        with Image.open(BytesIO(contents)) as image:

            if image.format not in {
                "JPEG", "PNG", "WEBP"
            }:
                raise HTTPException(
                    status_code=415,
                    detail="Unsupported image format"
                )

            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="Image dimensions are too large"
                )

            image = ImageOps.exif_transpose(image)

            image = image.convert("RGB")

            image = image.resize(
                IMG_SIZE,
                Image.Resampling.BILINEAR
            )

            image_array = np.asarray(
                image,
                dtype=np.float32
            )

            image_array = np.expand_dims(
                image_array,
                axis=0
            )

            return image_array

    except (
        Image.DecompressionBombError,
        Image.DecompressionBombWarning
    ):

        raise HTTPException(
            status_code=413,
            detail="Image dimensions are too large"
        )

    except (UnidentifiedImageError, OSError, ValueError):

        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image"
        )


# Prediction endpoint
@app.post("/predict")
def predict(file: UploadFile = File(...)):

    try:

        contents = file.file.read(MAX_FILE_SIZE + 1)

        if not contents:

            raise HTTPException(
                status_code=400,
                detail="Empty image file"
            )

        if len(contents) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Maximum image size is 5 MB"
            )

        # Preprocess uploaded image
        image_array = preprocess_image(contents)

        # Generate AI prediction
        with prediction_lock:

            probabilities = model(
                image_array,
                training=False
            ).numpy()[0]

        if not np.all(np.isfinite(probabilities)):

            raise HTTPException(
                status_code=500,
                detail="Invalid model prediction"
            )

        # Get top 3 predictions
        top_indices = np.argsort(
            probabilities
        )[::-1][:3]

        best_index = int(top_indices[0])

        predicted_category = CATEGORY_MAP[
            CLASS_NAMES[best_index]
        ]

        confidence = float(
            probabilities[best_index]
        )

        uncertain = confidence < THRESHOLD

        top_predictions = [
            {
                "category": CATEGORY_MAP[
                    CLASS_NAMES[int(index)]
                ],
                "confidence": round(
                    float(probabilities[index]), 6
                )
            }
            for index in top_indices
        ]

        return {
            "success": True,
            "predictedCategory": predicted_category,
            "confidence": round(confidence, 6),
            "confidencePercentage": round(
                confidence * 100, 2
            ),
            "uncertain": uncertain,
            "requiresManualReview": True,
            "topPredictions": top_predictions,
            "model": "MobileNetV2",
            "message": (
                "Low confidence - manual verification required"
                if uncertain
                else "Category suggested - pending verification"
            )
        }

    except HTTPException:
        raise

    except Exception as error:

        print("Prediction error:", error)

        raise HTTPException(
            status_code=500,
            detail="AI prediction failed"
        )

    finally:

        file.file.close()
