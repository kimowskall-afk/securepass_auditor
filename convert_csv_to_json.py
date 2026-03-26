import csv
import json
from urllib.parse import urlparse

input_file = "passwords.csv"
output_file = "accounts.json"

records = []

with open(input_file, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        url = row.get("url", "").strip()
        username = row.get("username", "").strip()
        password = row.get("password", "").strip()

        domain = urlparse(url).netloc or url
        if domain.startswith("www."):
            domain = domain[4:]

        records.append({
            "site": domain,
            "username": username,
            "category": "Imported",
            "password": password
        })

with open(output_file, "w", encoding="utf-8") as f:
    json.dump(records, f, indent=2)

print(f"Saved {len(records)} records to {output_file}")