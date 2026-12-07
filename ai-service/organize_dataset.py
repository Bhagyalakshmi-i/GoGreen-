
from pathlib import Path
import shutil

BASE = Path(__file__).resolve().parent

SOURCE = BASE / "dataset/downloads/garbage/garbage_classification"
DESTINATION = BASE / "dataset/raw"

mapping = {
    "plastic": "plastic",
    "paper": "paper",
    "cardboard": "paper",
    "metal": "metal",
    "green-glass": "glass",
    "white-glass": "glass",
    "brown-glass": "glass",
    "biological": "organic",
    "battery": "ewaste",
    "trash": "general"
}

extensions = {".jpg", ".jpeg", ".png"}

for source_category, target_category in mapping.items():

    source_folder = SOURCE / source_category
    target_folder = DESTINATION / target_category

    target_folder.mkdir(parents=True, exist_ok=True)

    if not source_folder.exists():
        print(f"Missing folder: {source_category}")
        continue

    count = 0

    for image in source_folder.iterdir():

        if image.is_file() and image.suffix.lower() in extensions:

            new_name = f"{source_category}_{image.name}"

            shutil.copy2(
                image,
                target_folder / new_name
            )

            count += 1

    print(f"{source_category} -> {target_category}: {count} images")

print("\n--- FINAL DATASET SUMMARY ---")

total = 0

for folder in sorted(DESTINATION.iterdir()):

    if folder.is_dir():

        count = sum(
            1 for image in folder.iterdir()
            if image.is_file()
            and image.suffix.lower() in extensions
        )

        total += count

        print(f"{folder.name}: {count} images")

print(f"\nTotal images: {total}")
print("Dataset organization completed!")
