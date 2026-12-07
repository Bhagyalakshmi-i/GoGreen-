import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["SETUPTOOLS_USE_DISTUTILS"] = "local"

import setuptools
import distutils

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from pathlib import Path
import json

BASE = Path(__file__).resolve().parent
DATASET = BASE / "dataset/processed"
MODELS = BASE / "models"

IMG_SIZE = (224, 224)
BATCH_SIZE = 16
EPOCHS = 10
SEED = 42

keras.utils.set_random_seed(SEED)

# Load dataset configuration
with open(BASE / "dataset/dataset_config.json") as file:
    config = json.load(file)

CLASS_NAMES = config["class_names"]

CLASS_WEIGHTS = {
    int(key): value
    for key, value in config["class_weights"].items()
}

# Load training data
train_ds = keras.utils.image_dataset_from_directory(
    DATASET / "train",
    class_names=CLASS_NAMES,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="int",
    shuffle=True,
    seed=SEED
)

# Load validation data
val_ds = keras.utils.image_dataset_from_directory(
    DATASET / "val",
    class_names=CLASS_NAMES,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="int",
    shuffle=False
)

train_ds = train_ds.prefetch(tf.data.AUTOTUNE)
val_ds = val_ds.prefetch(tf.data.AUTOTUNE)

# Load the best Stage 1 model
model = keras.models.load_model(
    MODELS / "best_model.keras"
)

print("\nStage 1 model loaded successfully")

# Evaluate baseline validation performance
baseline_loss, baseline_accuracy = model.evaluate(
    val_ds,
    verbose=0
)

print(f"Baseline accuracy: {baseline_accuracy * 100:.2f}%")
print(f"Baseline loss: {baseline_loss:.4f}")

# Locate MobileNetV2
base_model = next(
    layer for layer in model.layers
    if isinstance(layer, keras.Model)
    and "mobilenet" in layer.name.lower()
)

base_model.trainable = True

# Freeze all pretrained layers
for layer in base_model.layers:
    layer.trainable = False

# Unfreeze the last 30 layers,
# except Batch Normalization
for layer in base_model.layers[-30:]:

    if not isinstance(layer, layers.BatchNormalization):
        layer.trainable = True

print("\nMobileNetV2 layers:", len(base_model.layers))

print(
    "Trainable base layers:",
    sum(layer.trainable for layer in base_model.layers)
)

# Recompile with a smaller learning rate
model.compile(
    optimizer=keras.optimizers.Adam(
        learning_rate=0.00001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

callbacks = [

    keras.callbacks.ModelCheckpoint(
        filepath=str(MODELS / "fine_tuned_best.keras"),
        monitor="val_loss",
        save_best_only=True,
        verbose=1
    ),

    keras.callbacks.EarlyStopping(
        monitor="val_loss",
        patience=3,
        restore_best_weights=True,
        verbose=1
    ),

    keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss",
        factor=0.2,
        patience=2,
        min_lr=0.0000001,
        verbose=1
    ),

    keras.callbacks.CSVLogger(
        str(MODELS / "fine_tuning_log.csv")
    )
]

print("\n--- STARTING FINE-TUNING ---\n")

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight=CLASS_WEIGHTS,
    callbacks=callbacks
)

# Save fine-tuning history
with open(MODELS / "fine_tuning_history.json", "w") as file:
    json.dump(history.history, file, indent=2)

# Compare both models using validation data
fine_tuned_model = keras.models.load_model(
    MODELS / "fine_tuned_best.keras"
)

fine_loss, fine_accuracy = fine_tuned_model.evaluate(
    val_ds,
    verbose=0
)

print("\n--- MODEL COMPARISON ---")

print(f"Stage 1 accuracy: {baseline_accuracy * 100:.2f}%")
print(f"Stage 1 loss: {baseline_loss:.4f}")

print(f"Stage 2 accuracy: {fine_accuracy * 100:.2f}%")
print(f"Stage 2 loss: {fine_loss:.4f}")

# Select the model with lower validation loss
if fine_loss < baseline_loss:

    fine_tuned_model.save(
        MODELS / "final_model.keras"
    )

    print("\nFine-tuned model selected!")

else:

    original_model = keras.models.load_model(
        MODELS / "best_model.keras"
    )

    original_model.save(
        MODELS / "final_model.keras"
    )

    print("\nOriginal Stage 1 model retained!")

print("Final model saved successfully!")
