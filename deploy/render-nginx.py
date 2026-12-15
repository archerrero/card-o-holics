#!/usr/bin/env python3
"""Fill the nginx site template from APP_URL in the env file."""

import sys
from pathlib import Path
from urllib.parse import urlparse

env_path, template_path, output_path = sys.argv[1:]
app_url = ""

for raw in Path(env_path).read_text().splitlines():
    line = raw.strip()
    if not line or line.startswith("#") or "=" not in line:
        continue
    key, value = line.split("=", 1)
    if key == "APP_URL":
        app_url = value

app = urlparse(app_url)
hostname = app.hostname or ""
if app.scheme != "https" or not hostname:
    sys.exit("APP_URL in the env file must be an https URL")
if any(character in hostname for character in " $/\\'\""):
    sys.exit("APP_URL hostname is not safe for the nginx config")

rendered = Path(template_path).read_text().replace("${APP_DOMAIN}", hostname)
destination = Path(output_path)
destination.write_text(rendered)
destination.chmod(0o644)
