
import os

os.environ["OMP_NUM_THREADS"] = "1"

import numpy as np
import json
import warnings

from pathlib import Path
from io import BytesIO
from threading import Lock

from PIL import Image, ImageOps, UnidentifiedImageError
from fastapi import FastAPI, UploadFile, File, HTTPException

# Lightweight inference runtime
try:
    from ai_edge_litert.interpreter import Interpreter
    print("Using LiteRT runtime")

except ImportError:
    os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"
    os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

    import setuptools
    import distutils
    import tensorflow as tf

    Interpreter = tf.lite.Interpreter

    print("Using TensorFlow Lite runtime")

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

# Load category names
with open(MODELS / "class_names.json") as file:
    CLASS_NAMES = json.load(file)

CATEGORY_MAP = {
    "plastic": "Plastic",
    "paper": "Paper",
    "metal": "Metal",
    "glass": "Glass",
    "organic": "Organic",
    "ewaste": "E-waste",
    "general": "General"
}

# Load lightweight model
print("Loading GoGreen TFLite model...")

interpreter = Interpreter(
    model_path=str(
        MODELS / "final_model.tflite"
    ),
    num_threads=1
)

interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

prediction_lock = Lock()

print("GoGreen TFLite model loaded successfully!")

app = FastAPI(
    title="GoGreen AI Service",
    description="Lightweight AI waste classification API",
    version="2.0.0"
)


@app.get("/")
def home():
    return {
        "service": "GoGreen AI",
        "status": "running",
        "model": "MobileNetV2",
        "runtime": "LiteRT",
        "version": "2.0.0"
    }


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

            return np.expand_dims(
                np.asarray(image, dtype=np.float32),
                axis=0
            )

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

        image_array = preprocess_image(contents)

        # Lightweight inference
        with prediction_lock:

            interpreter.set_tensor(
                input_details[0]["index"],
                image_array
            )

            interpreter.invoke()

            probabilities = interpreter.get_tensor(
                output_details[0]["index"]
            )[0]

        if not np.all(np.isfinite(probabilities)):
            raise HTTPException(
                status_code=500,
                detail="Invalid model prediction"
            )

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
