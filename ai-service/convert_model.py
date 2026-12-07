
import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"

import setuptools
import distutils
import tensorflow as tf

from pathlib import Path

BASE = Path(__file__).resolve().parent

MODEL_PATH = BASE / "models" / "final_model.keras"

OUTPUT_PATH = BASE / "models" / "final_model.tflite"

print("Loading trained GoGreen model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Converting model to TensorFlow Lite...")

converter = tf.lite.TFLiteConverter.from_keras_model(
    model
)

# Preserve float32 precision
tflite_model = converter.convert()

OUTPUT_PATH.write_bytes(tflite_model)

original_size = MODEL_PATH.stat().st_size / (1024 * 1024)

converted_size = OUTPUT_PATH.stat().st_size / (1024 * 1024)

print("\nConversion successful!")
print(f"Original model: {original_size:.2f} MB")
print(f"TFLite model: {converted_size:.2f} MB")
print(f"Saved to: {OUTPUT_PATH}")
