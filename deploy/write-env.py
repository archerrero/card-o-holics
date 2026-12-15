#!/usr/bin/env python3
"""Write the droplet env file from the process environment."""

import os
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

destination = Path(sys.argv[1])
required = ("POSTGRES_PASSWORD", "DATABASE_URL", "APP_URL")
optional = ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET")

missing = [key for key in required if not os.environ.get(key, "").strip()]
if missing:
    sys.exit("Missing environment values: " + ", ".join(missing))

values = {key: os.environ[key].strip() for key in required}
for key in optional:
    values[key] = os.environ.get(key, "").strip()

for key, value in values.items():
    if "\n" in value or "\r" in value:
        sys.exit(f"{key} must be a single line")

password = values["POSTGRES_PASSWORD"]
if any(character in password for character in " $\t`'\"\\#"):
    sys.exit(
        "POSTGRES_PASSWORD must be a hex token. Generate one with: openssl rand -hex 24"
    )

app = urlparse(values["APP_URL"])
if app.scheme != "https" or not app.hostname or any(character.isspace() for character in values["APP_URL"]):
    sys.exit("APP_URL must be an https URL with a hostname")

database = urlparse(values["DATABASE_URL"])
database_name = database.path.lstrip("/").split("/")[0]
if database.scheme not in {"postgresql", "postgres"}:
    sys.exit("DATABASE_URL must be a postgresql URL")
if database.hostname not in {"127.0.0.1", "localhost"}:
    sys.exit("DATABASE_URL host must be 127.0.0.1")
if database.username != "cardoholics":
    sys.exit("DATABASE_URL user must be cardoholics")
if database_name != "cardoholics":
    sys.exit("DATABASE_URL database name must be cardoholics")
if unquote(database.password or "") != password:
    sys.exit("DATABASE_URL password and POSTGRES_PASSWORD must match")

lines = ["PORT=3000"]
for key in (
    "POSTGRES_PASSWORD",
    "DATABASE_URL",
    "APP_URL",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
):
    lines.append(f"{key}={values[key]}")

destination.write_text("\n".join(lines) + "\n")
os.chmod(destination, 0o600)
