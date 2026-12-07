
from pathlib import Path
from collections import Counter
import random
import shutil
import json

BASE = Path(__file__).resolve().parent

SOURCE = BASE / "dataset/final"
DESTINATION = BASE / "dataset/processed"

random.seed(42)

extensions = {".jpg", ".jpeg", ".png"}

splits = ["train", "val", "test"]

categories = sorted(
    folder.name
    for folder in SOURCE.iterdir()
    if folder.is_dir()
)

if DESTINATION.exists() and any(DESTINATION.iterdir()):
    raise SystemExit("Processed folder is not empty.")

counts = {
    split: Counter()
    for split in splits
}

# Create destination folders
for split in splits:
    for category in categories:
        (DESTINATION / split / category).mkdir(
            parents=True,
            exist_ok=True
        )

def copy_image(image, split, category):

    target = DESTINATION / split / category / image.name

    shutil.copy2(image, target)

    counts[split][category] += 1

# Split each waste category
for category in categories:

    images = sorted([
        image
        for image in (SOURCE / category).iterdir()
        if image.is_file()
        and image.suffix.lower() in extensions
    ])

    remaining = []

    for image in images:

        # Preserve existing E-waste splits
        if category == "ewaste":

            if image.name.startswith("electronic_train_"):
                copy_image(image, "train", category)
                continue

            if image.name.startswith("electronic_val_"):
                copy_image(image, "val", category)
                continue

            if image.name.startswith("electronic_test_"):
                copy_image(image, "test", category)
                continue

        remaining.append(image)

    random.shuffle(remaining)

    total = len(remaining)

    train_end = int(total * 0.70)

    val_end = train_end + int(total * 0.15)

    for image in remaining[:train_end]:
        copy_image(image, "train", category)

    for image in remaining[train_end:val_end]:
        copy_image(image, "val", category)

    for image in remaining[val_end:]:
        copy_image(image, "test", category)

# Display dataset distribution
print("\n--- DATASET SPLIT SUMMARY ---\n")

print(f"{'Category':<12}{'Train':>8}{'Val':>8}{'Test':>8}")

for category in categories:

    print(
        f"{category:<12}"
        f"{counts['train'][category]:>8}"
        f"{counts['val'][category]:>8}"
        f"{counts['test'][category]:>8}"
    )

train_total = sum(counts["train"].values())
val_total = sum(counts["val"].values())
test_total = sum(counts["test"].values())

print("-" * 36)

print(
    f"{'Total':<12}"
    f"{train_total:>8}"
    f"{val_total:>8}"
    f"{test_total:>8}"
)

# Calculate class weights using training data only
class_weights = {}

print("\n--- CLASS WEIGHTS ---")

for index, category in enumerate(categories):

    weight = train_total / (
        len(categories) * counts["train"][category]
    )

    class_weights[index] = weight

    print(f"{index} | {category}: {weight:.4f}")

# Save dataset configuration
config = {
    "class_names": categories,
    "class_weights": class_weights,
    "counts": {
        split: dict(counts[split])
        for split in splits
    },
    "train_total": train_total,
    "val_total": val_total,
    "test_total": test_total,
    "total_images": train_total + val_total + test_total,
    "random_seed": 42
}

with open(BASE / "dataset/dataset_config.json", "w") as file:
    json.dump(config, file, indent=2)

print("\nTotal images:", config["total_images"])

print("Configuration saved to dataset/dataset_config.json")

print("Dataset splitting completed!")
