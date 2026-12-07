
from pathlib import Path
from PIL import Image
from collections import defaultdict
import hashlib
import json

BASE = Path(__file__).resolve().parent
DATASET = BASE / "dataset/raw"

extensions = {".jpg", ".jpeg", ".png"}

hashes = defaultdict(list)
corrupted = []
small_images = []
category_counts = {}

total = 0

for category in sorted(DATASET.iterdir()):

    if not category.is_dir():
        continue

    valid = 0

    for image_path in sorted(category.iterdir()):

        if image_path.suffix.lower() not in extensions:
            continue

        total += 1

        try:
            with Image.open(image_path) as img:
                img.verify()

            with Image.open(image_path) as img:
                img.load()
                width, height = img.size

            if width < 64 or height < 64:
                small_images.append(str(image_path.relative_to(BASE)))

            image_hash = hashlib.sha256(
                image_path.read_bytes()
            ).hexdigest()

            hashes[image_hash].append(
                str(image_path.relative_to(BASE))
            )

            valid += 1

        except Exception as error:
            corrupted.append({
                "file": str(image_path.relative_to(BASE)),
                "error": str(error)
            })

    category_counts[category.name] = valid

    print(f"{category.name}: {valid} readable images")

duplicates = [
    paths for paths in hashes.values()
    if len(paths) > 1
]

duplicate_count = sum(
    len(group) - 1 for group in duplicates
)

conflicting_labels = [
    group for group in duplicates
    if len({Path(p).parent.name for p in group}) > 1
]

report = {
    "total_images": total,
    "category_counts": category_counts,
    "corrupted": corrupted,
    "small_images": small_images,
    "duplicate_groups": duplicates,
    "conflicting_labels": conflicting_labels
}

report_path = BASE / "dataset/inspection_report.json"

with open(report_path, "w") as file:
    json.dump(report, file, indent=2)

print("\n--- DATASET INSPECTION REPORT ---")

print(f"Total images: {total}")
print(f"Corrupted images: {len(corrupted)}")
print(f"Small images: {len(small_images)}")
print(f"Duplicate groups: {len(duplicates)}")
print(f"Extra duplicate copies: {duplicate_count}")
print(f"Conflicting label groups: {len(conflicting_labels)}")

print(f"\nReport saved to: {report_path}")
print("Inspection completed!")
