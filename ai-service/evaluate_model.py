
import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"

import setuptools
import distutils

import tensorflow as tf
from tensorflow import keras

import numpy as np
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay,
    accuracy_score,
    balanced_accuracy_score
)

from pathlib import Path
import json

BASE = Path(__file__).resolve().parent

DATASET = BASE / "dataset/processed"
MODELS = BASE / "models"
RESULTS = BASE / "results"

RESULTS.mkdir(parents=True, exist_ok=True)

IMG_SIZE = (224, 224)
BATCH_SIZE = 16

# Load class names
with open(MODELS / "class_names.json") as file:
    CLASS_NAMES = json.load(file)

print("Classes:", CLASS_NAMES)

# Load final model
model = keras.models.load_model(
    MODELS / "final_model.keras"
)

print("\nFinal model loaded successfully!")

# Load independent testing dataset
test_ds = keras.utils.image_dataset_from_directory(
    DATASET / "test",
    class_names=CLASS_NAMES,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="int",
    shuffle=False
)

test_ds = test_ds.prefetch(tf.data.AUTOTUNE)

# Evaluate model
print("\n--- MODEL EVALUATION ---\n")

test_loss, test_accuracy = model.evaluate(
    test_ds,
    verbose=1
)

# Generate predictions
probabilities = model.predict(
    test_ds,
    verbose=1
)

y_pred = np.argmax(probabilities, axis=1)

y_true = np.concatenate([
    labels.numpy()
    for images, labels in test_ds
])

# Calculate evaluation metrics
accuracy = accuracy_score(y_true, y_pred)

balanced_accuracy = balanced_accuracy_score(
    y_true,
    y_pred
)

report = classification_report(
    y_true,
    y_pred,
    labels=list(range(len(CLASS_NAMES))),
    target_names=CLASS_NAMES,
    output_dict=True,
    zero_division=0
)

print("\n--- FINAL TEST RESULTS ---")

print(f"Test images: {len(y_true)}")
print(f"Test accuracy: {accuracy * 100:.2f}%")
print(f"Test loss: {test_loss:.4f}")

print(
    f"Balanced accuracy: "
    f"{balanced_accuracy * 100:.2f}%"
)

print(
    f"Macro precision: "
    f"{report['macro avg']['precision'] * 100:.2f}%"
)

print(
    f"Macro recall: "
    f"{report['macro avg']['recall'] * 100:.2f}%"
)

print(
    f"Macro F1-score: "
    f"{report['macro avg']['f1-score'] * 100:.2f}%"
)

print("\n--- CLASSIFICATION REPORT ---\n")

print(classification_report(
    y_true,
    y_pred,
    labels=list(range(len(CLASS_NAMES))),
    target_names=CLASS_NAMES,
    zero_division=0
))

# Confusion matrix
cm = confusion_matrix(
    y_true,
    y_pred,
    labels=list(range(len(CLASS_NAMES)))
)

fig, ax = plt.subplots(figsize=(10, 8))

display = ConfusionMatrixDisplay(
    confusion_matrix=cm,
    display_labels=CLASS_NAMES
)

display.plot(
    ax=ax,
    xticks_rotation=45
)

ax.set_title("GoGreen Waste Classification")

plt.tight_layout()

plt.savefig(
    RESULTS / "confusion_matrix.png",
    dpi=200
)

plt.close()

# Save evaluation results
evaluation = {
    "test_images": int(len(y_true)),
    "test_accuracy": float(accuracy),
    "test_loss": float(test_loss),
    "balanced_accuracy": float(balanced_accuracy),
    "classification_report": report,
    "confusion_matrix": cm.tolist(),
    "class_names": CLASS_NAMES
}

with open(RESULTS / "evaluation_report.json", "w") as file:
    json.dump(evaluation, file, indent=2)

print("\n--- FILES GENERATED ---")

print("results/confusion_matrix.png")
print("results/evaluation_report.json")

print("\nModel evaluation completed!")
