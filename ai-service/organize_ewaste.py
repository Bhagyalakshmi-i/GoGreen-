
from pathlib import Path
import shutil

BASE = Path(__file__).resolve().parent

SOURCE = BASE / "dataset/downloads/ewaste/modified-dataset"
DESTINATION = BASE / "dataset/raw/ewaste"

DESTINATION.mkdir(parents=True, exist_ok=True)

extensions = {".jpg", ".jpeg", ".png"}

total = 0

for split in ["train", "val", "test"]:

    split_folder = SOURCE / split

    for category in sorted(split_folder.iterdir()):

        if not category.is_dir():
            continue

        count = 0

        for image in category.iterdir():

            if image.is_file() and image.suffix.lower() in extensions:

                category_name = category.name.lower().replace(" ", "_")

                new_name = (
                    f"electronic_{split}_{category_name}_{image.name}"
                )

                shutil.copy2(
                    image,
                    DESTINATION / new_name
                )

                count += 1

        total += count

        print(f"{split} | {category.name}: {count} images")

print("\n--- SUMMARY ---")

print(f"Additional E-waste images: {total}")

ewaste_count = sum(
    1 for image in DESTINATION.iterdir()
    if image.is_file()
    and image.suffix.lower() in extensions
)

print(f"Total E-waste images: {ewaste_count}")

print("E-waste organization completed!")
