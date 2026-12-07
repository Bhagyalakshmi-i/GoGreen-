
from pathlib import Path
from PIL import Image
from collections import defaultdict
import imagehash
import json

BASE = Path(__file__).resolve().parent
DATASET = BASE / "dataset/cleaned"

extensions = {".jpg", ".jpeg", ".png"}

hash_groups = defaultdict(list)

total = 0

for category in sorted(DATASET.iterdir()):

    if not category.is_dir():
        continue

    count = 0

    for path in sorted(category.iterdir()):

        if not path.is_file():
            continue

        if path.suffix.lower() not in extensions:
            continue

        with Image.open(path) as image:

            perceptual_hash = str(
                imagehash.phash(image.convert("RGB"))
            )

        hash_groups[perceptual_hash].append(
            str(path.relative_to(BASE))
        )

        count += 1
        total += 1

    print(f"{category.name}: {count} images inspected")

similar_groups = [
    paths for paths in hash_groups.values()
    if len(paths) > 1
]

extra_copies = sum(
    len(group) - 1 for group in similar_groups
)

conflicting_groups = [
    group for group in similar_groups
    if len({Path(p).parent.name for p in group}) > 1
]

report = {
    "total_images": total,
    "similar_groups": similar_groups,
    "extra_copies": extra_copies,
    "conflicting_groups": conflicting_groups
}

report_path = BASE / "dataset/near_duplicate_report.json"

with open(report_path, "w") as file:
    json.dump(report, file, indent=2)

print("\n--- PERCEPTUAL HASH REPORT ---")

print(f"Total images: {total}")
print(f"Similar image groups: {len(similar_groups)}")
print(f"Potential extra copies: {extra_copies}")
print(f"Conflicting category groups: {len(conflicting_groups)}")

print(f"\nReport saved to: {report_path}")
print("Inspection completed!")
