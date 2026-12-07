
import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"

import setuptools
import distutils
import tensorflow as tf
import numpy as np
import json

from pathlib import Path
from PIL import Image, ImageOps

BASE = Path(__file__).resolve().parent
MODELS = BASE / "models"

with open(MODELS / "class_names.json") as file:
    classes = json.load(file)

# Load original model
original = tf.keras.models.load_model(
    MODELS / "final_model.keras",
    compile=False
)

# Load lightweight model
interpreter = tf.lite.Interpreter(
    model_path=str(MODELS / "final_model.tflite"),
    num_threads=1
)

interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

total = 0
matched = 0
max_difference = 0.0

print("\nGoGreen Model Comparison")
print("=" * 50)

for path in sorted((BASE / "test_images").iterdir()):

    if path.suffix.lower() not in {
        ".jpg", ".jpeg", ".png", ".webp"
    }:
        continue

    with Image.open(path) as image:
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image = image.resize(
            (224, 224),
            Image.Resampling.BILINEAR
        )

        data = np.expand_dims(
            np.asarray(image, dtype=np.float32),
            axis=0
        )

    # Original prediction
    p1 = original(data, training=False).numpy()[0]

    # TFLite prediction
    interpreter.set_tensor(
        input_details[0]["index"], data
    )

    interpreter.invoke()

    p2 = interpreter.get_tensor(
        output_details[0]["index"]
    )[0]

    i1 = int(np.argmax(p1))
    i2 = int(np.argmax(p2))

    same = i1 == i2

    total += 1
    matched += int(same)

    difference = float(np.max(np.abs(p1 - p2)))
    max_difference = max(max_difference, difference)

    print(f"\nImage: {path.name}")

    print(
        f"Original: {classes[i1]} "
        f"({p1[i1] * 100:.2f}%)"
    )

    print(
        f"TFLite:   {classes[i2]} "
        f"({p2[i2] * 100:.2f}%)"
    )

    print("Result:", "MATCH" if same else "MISMATCH")

print("\n" + "=" * 50)

print(f"Matching predictions: {matched}/{total}")

if total:
    print(f"Agreement: {matched / total * 100:.2f}%")

print(f"Maximum probability difference: {max_difference:.8f}")
