
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from pathlib import Path
import json

# Configuration
BASE = Path(__file__).resolve().parent

DATASET = BASE / "dataset/processed"
MODELS = BASE / "models"

MODELS.mkdir(parents=True, exist_ok=True)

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

NUM_CLASSES = len(CLASS_NAMES)

print("\nClasses:", CLASS_NAMES)
print("Class weights:", CLASS_WEIGHTS)

# Load training dataset
train_ds = keras.utils.image_dataset_from_directory(
    DATASET / "train",
    class_names=CLASS_NAMES,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="int",
    shuffle=True,
    seed=SEED
)

# Load validation dataset
val_ds = keras.utils.image_dataset_from_directory(
    DATASET / "val",
    class_names=CLASS_NAMES,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="int",
    shuffle=False
)

# Improve data loading
train_ds = train_ds.prefetch(tf.data.AUTOTUNE)
val_ds = val_ds.prefetch(tf.data.AUTOTUNE)

# Data augmentation
augmentation = keras.Sequential([
    layers.RandomFlip("horizontal"),
    layers.RandomRotation(0.1),
    layers.RandomZoom(0.1),
    layers.RandomContrast(0.1)
], name="data_augmentation")

# Load pretrained MobileNetV2
base_model = keras.applications.MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet"
)

# Freeze pretrained layers
base_model.trainable = False

# Build classification model
inputs = keras.Input(shape=(224, 224, 3))

x = augmentation(inputs)

# Normalize pixel values to -1 to 1
x = layers.Rescaling(
    scale=1.0 / 127.5,
    offset=-1
)(x)

x = base_model(x, training=False)

x = layers.GlobalAveragePooling2D()(x)

x = layers.Dense(
    128,
    activation="relu"
)(x)

x = layers.Dropout(0.3)(x)

outputs = layers.Dense(
    NUM_CLASSES,
    activation="softmax"
)(x)

model = keras.Model(
    inputs,
    outputs,
    name="GoGreen_Waste_Classifier"
)

# Compile model
model.compile(
    optimizer=keras.optimizers.Adam(
        learning_rate=0.001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

# Training callbacks
callbacks = [

    keras.callbacks.ModelCheckpoint(
        filepath=str(MODELS / "best_model.keras"),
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
        min_lr=0.000001,
        verbose=1
    ),

    keras.callbacks.CSVLogger(
        str(MODELS / "training_log.csv")
    )
]

# Train model
print("\n--- STARTING MODEL TRAINING ---\n")

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight=CLASS_WEIGHTS,
    callbacks=callbacks
)

# Save trained model
model.save(MODELS / "gogreen_model.keras")

# Save class names
with open(MODELS / "class_names.json", "w") as file:
    json.dump(CLASS_NAMES, file, indent=2)

# Save training history
with open(MODELS / "training_history.json", "w") as file:
    json.dump(history.history, file, indent=2)

print("\n--- TRAINING COMPLETED ---")

print(
    "Best validation accuracy:",
    f"{max(history.history['val_accuracy']) * 100:.2f}%"
)

print(
    "Best validation loss:",
    min(history.history["val_loss"])
)

print("Model saved successfully!")
