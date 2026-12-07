
from pathlib import Path
from collections import Counter
import json
import shutil

BASE = Path(__file__).resolve().parent

SOURCE = BASE / "dataset/cleaned"
DESTINATION = BASE / "dataset/final"
REPORT = BASE / "dataset/near_duplicate_report.json"

with open(REPORT) as file:
    report = json.load(file)

if DESTINATION.exists() and any(DESTINATION.iterdir()):
    raise SystemExit("Final dataset folder is not empty.")

excluded = set()

# Exclude conflicting category groups
for group in report["conflicting_groups"]:
    excluded.update(group)

# Preserve original dataset split priority
def priority(path):
    name = Path(path).name

    if name.startswith("electronic_test_"):
        return 0

    if name.startswith("electronic_val_"):
        return 1

    if name.startswith("electronic_train_"):
        return 2

    return 3

# Retain one image per matching visual hash
for group in report["similar_groups"]:

    valid = [
        path for path in group
        if path not in excluded
    ]

    if not valid:
        continue

    valid.sort(key=lambda p: (priority(p), p))

    excluded.update(valid[1:])

counts = Counter()
removed = 0

extensions = {".jpg", ".jpeg", ".png"}

for category in sorted(SOURCE.iterdir()):

    if not category.is_dir():
        continue

    target = DESTINATION / category.name
    target.mkdir(parents=True, exist_ok=True)

    for image in sorted(category.iterdir()):

        if not image.is_file():
            continue

        if image.suffix.lower() not in extensions:
            continue

        relative_path = str(image.relative_to(BASE))

        if relative_path in excluded:
            removed += 1
            continue

        shutil.copy2(image, target / image.name)

        counts[category.name] += 1

print("\n--- FINAL DATASET SUMMARY ---")

for category, count in sorted(counts.items()):
    print(f"{category}: {count} images")

print(f"\nPrevious images: {report['total_images']}")
print(f"Excluded images: {removed}")
print(f"Final images: {sum(counts.values())}")

with open(BASE / "dataset/final_report.json", "w") as file:
    json.dump({
        "excluded": sorted(excluded),
        "category_counts": dict(counts),
        "total_images": sum(counts.values())
    }, file, indent=2)

print("\nPrevious datasets preserved.")
print("Dataset finalization completed!")
