
import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"

import setuptools
import distutils

import tensorflow as tf
from tensorflow import keras

import numpy as np
from pathlib import Path
import json

BASE = Path(__file__).resolve().parent
MODELS = BASE / "models"
TEST_IMAGES = BASE / "test_images"

IMG_SIZE = (224, 224)

# Temporary confidence threshold
THRESHOLD = 0.85

with open(MODELS / "class_names.json") as file:
    CLASS_NAMES = json.load(file)

model = keras.models.load_model(
    MODELS / "final_model.keras",
    compile=False
)

print("GoGreen AI model loaded successfully!")

extensions = {".jpg", ".jpeg", ".png", ".webp"}

def predict_image(path):

    image = keras.utils.load_img(
    path,
    target_size=IMG_SIZE,
    color_mode="rgb",
    interpolation="bilinear"
)
    image_array = keras.utils.img_to_array(image)

    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    probabilities = model.predict(
        image_array,
        verbose=0
    )[0]

    top_indices = np.argsort(probabilities)[::-1][:3]

    best_index = top_indices[0]

    category = CLASS_NAMES[best_index]
    confidence = float(probabilities[best_index])

    print("\n" + "=" * 45)

    print("Image:", path.name)

    print("Predicted category:", category)

    print(f"Confidence: {confidence * 100:.2f}%")

    print("\nTop 3 predictions:")

    for index in top_indices:

        print(
            f"  {CLASS_NAMES[index]}: "
            f"{probabilities[index] * 100:.2f}%"
        )

    if confidence < THRESHOLD:

        print("Status: Uncertain - manual review")

    else:

        print("Status: Category suggested - pending review")


images = sorted([
    path for path in TEST_IMAGES.iterdir()
    if path.is_file()
    and path.suffix.lower() in extensions
])

if not images:

    print("No images found in test_images folder.")

else:

    for path in images:

        try:

            predict_image(path)

        except Exception as error:

            print(f"Unable to process {path.name}: {error}")

    print("\n" + "=" * 45)

    print(f"Images tested: {len(images)}")

    print("Prediction testing completed!")
