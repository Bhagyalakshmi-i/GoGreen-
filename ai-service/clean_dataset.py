
from pathlib import Path
from collections import Counter
import json
import shutil

BASE = Path(__file__).resolve().parent

RAW = BASE / "dataset/raw"
CLEANED = BASE / "dataset/cleaned"
REPORT = BASE / "dataset/inspection_report.json"

with open(REPORT) as file:
    report = json.load(file)

if CLEANED.exists() and any(CLEANED.iterdir()):
    raise SystemExit(
        "Cleaned folder is not empty. "
        "Inspect it before running again."
    )

excluded = set(report["small_images"])

for item in report["corrupted"]:
    excluded.add(item["file"])

# Exclude images with conflicting labels
for group in report["conflicting_labels"]:
    excluded.update(group)

# Preserve original E-waste split priority
def priority(path):
    name = Path(path).name

    if name.startswith("electronic_test_"):
        return 0

    if name.startswith("electronic_val_"):
        return 1

    if name.startswith("electronic_train_"):
        return 2

    return 3

# Keep only one valid copy of each duplicate
for group in report["duplicate_groups"]:

    valid = [
        path for path in group
        if path not in excluded
    ]

    if not valid:
        continue

    valid.sort(key=lambda p: (priority(p), p))

    excluded.update(valid[1:])

extensions = {".jpg", ".jpeg", ".png"}

counts = Counter()
removed = 0

for category in sorted(RAW.iterdir()):

    if not category.is_dir():
        continue

    destination = CLEANED / category.name
    destination.mkdir(parents=True, exist_ok=True)

    for image in sorted(category.iterdir()):

        if not image.is_file():
            continue

        if image.suffix.lower() not in extensions:
            continue

        relative_path = str(image.relative_to(BASE))

        if relative_path in excluded:
            removed += 1
            continue

        shutil.copy2(
            image,
            destination / image.name
        )

        counts[category.name] += 1

print("\n--- CLEANED DATASET SUMMARY ---")

for category, count in sorted(counts.items()):
    print(f"{category}: {count} images")

print(f"\nOriginal images: {report['total_images']}")
print(f"Excluded images: {removed}")
print(f"Cleaned images: {sum(counts.values())}")

with open(BASE / "dataset/cleaning_report.json", "w") as file:
    json.dump({
        "excluded": sorted(excluded),
        "category_counts": dict(counts),
        "total_cleaned": sum(counts.values())
    }, file, indent=2)

print("\nOriginal dataset preserved.")
print("Dataset cleaning completed!")
