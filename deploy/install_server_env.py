#!/usr/bin/env python3
"""Write root-owned API and Postgres env files. Prints paths, never secret values."""

from __future__ import annotations

import grp
import os
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse


def configured(path: Path) -> bool:
    if not path.is_file():
        return False
    return bool(parse_env(path).get("DATABASE_URL", "").strip())


def parse_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for raw in path.read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key] = value
    return values


def require_single_line(key: str, value: str) -> str:
    if "\n" in value or "\r" in value or "\x00" in value:
        sys.exit(f"{key} must be a single line")
    return value


def validate_database_url(database_url: str, password: str) -> None:
    parsed = urlparse(database_url)
    name = parsed.path.lstrip("/").split("/")[0]
    if parsed.scheme not in {"postgresql", "postgres"}:
        sys.exit("DATABASE_URL must be a postgresql URL")
    if parsed.hostname not in {"127.0.0.1", "localhost"}:
        sys.exit("DATABASE_URL host must be 127.0.0.1")
    if parsed.username != "cardoholics":
        sys.exit("DATABASE_URL user must be cardoholics")
    if name != "cardoholics":
        sys.exit("DATABASE_URL database name must be cardoholics")
    if unquote(parsed.password or "") != password:
        sys.exit("DATABASE_URL password and POSTGRES_PASSWORD must match")


def validate_app_url(app_url: str, domain: str) -> None:
    parsed = urlparse(app_url)
    if parsed.scheme != "https" or parsed.hostname != domain:
        sys.exit("APP_URL must be https:// followed by APP_DOMAIN")


def write_files(directory: Path, values: dict[str, str]) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    os.chmod(directory, 0o755)
    api_env = directory / "api.env"
    postgres_env = directory / "postgres.env"
    api_body = "\n".join(
        [
            "PORT=3000",
            f"DATABASE_URL={values['DATABASE_URL']}",
            f"APP_URL={values['APP_URL']}",
            f"GOOGLE_CLIENT_ID={values['GOOGLE_CLIENT_ID']}",
            f"GOOGLE_CLIENT_SECRET={values['GOOGLE_CLIENT_SECRET']}",
            "",
        ]
    )
    postgres_body = "\n".join(
        [
            "POSTGRES_USER=cardoholics",
            f"POSTGRES_PASSWORD={values['POSTGRES_PASSWORD']}",
            "POSTGRES_DB=cardoholics",
            "",
        ]
    )
    api_env.write_text(api_body)
    postgres_env.write_text(postgres_body)
    if os.geteuid() == 0:
        try:
            api_group = grp.getgrnam("api").gr_gid
        except KeyError:
            sys.exit("Create the api user before writing the environment files.")
        os.chown(directory, 0, 0)
        os.chown(api_env, 0, api_group)
        os.chown(postgres_env, 0, 0)
        os.chmod(api_env, 0o640)
        os.chmod(postgres_env, 0o600)
    else:
        os.chmod(api_env, 0o600)
        os.chmod(postgres_env, 0o600)


def values_from_environment() -> dict[str, str]:
    domain = require_single_line("APP_DOMAIN", os.environ.get("APP_DOMAIN", "").strip())
    password = require_single_line(
        "POSTGRES_PASSWORD", os.environ.get("POSTGRES_PASSWORD", "").strip()
    )
    if not domain or any(character in domain for character in " $/\\'\"") or "." not in domain:
        sys.exit("APP_DOMAIN must be a hostname")
    if not password or any(character in password for character in " $\t`'\"\\#"):
        sys.exit("POSTGRES_PASSWORD must be a hex token")
    app_url = f"https://{domain}"
    database_url = f"postgresql://cardoholics:{password}@127.0.0.1:5432/cardoholics"
    google_id = require_single_line(
        "GOOGLE_CLIENT_ID", os.environ.get("GOOGLE_CLIENT_ID", "").strip()
    )
    google_secret = require_single_line(
        "GOOGLE_CLIENT_SECRET", os.environ.get("GOOGLE_CLIENT_SECRET", "").strip()
    )
    if bool(google_id) != bool(google_secret):
        sys.exit("Set both Google client values, or leave both empty")
    validate_app_url(app_url, domain)
    validate_database_url(database_url, password)
    return {
        "APP_URL": app_url,
        "DATABASE_URL": database_url,
        "GOOGLE_CLIENT_ID": google_id,
        "GOOGLE_CLIENT_SECRET": google_secret,
        "POSTGRES_PASSWORD": password,
    }


def values_from_legacy(path: Path) -> dict[str, str]:
    parsed = parse_env(path)
    database_url = require_single_line("DATABASE_URL", parsed.get("DATABASE_URL", "").strip())
    app_url = require_single_line("APP_URL", parsed.get("APP_URL", "").strip())
    password = require_single_line(
        "POSTGRES_PASSWORD", parsed.get("POSTGRES_PASSWORD", "").strip()
    )
    domain = urlparse(app_url).hostname or ""
    validate_app_url(app_url, domain)
    validate_database_url(database_url, password)
    return {
        "APP_URL": app_url,
        "DATABASE_URL": database_url,
        "GOOGLE_CLIENT_ID": require_single_line(
            "GOOGLE_CLIENT_ID", parsed.get("GOOGLE_CLIENT_ID", "").strip()
        ),
        "GOOGLE_CLIENT_SECRET": require_single_line(
            "GOOGLE_CLIENT_SECRET", parsed.get("GOOGLE_CLIENT_SECRET", "").strip()
        ),
        "POSTGRES_PASSWORD": password,
    }


def install(directory: Path, legacy: Path | None) -> str:
    api_env = directory / "api.env"
    if configured(api_env):
        return "kept"
    if legacy is not None and legacy.is_file() and configured(legacy):
        write_files(directory, values_from_legacy(legacy))
        legacy.unlink()
        return "moved"
    write_files(directory, values_from_environment())
    return "created"


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Usage: install_server_env.py DIRECTORY [LEGACY_ENV]")
    directory = Path(sys.argv[1])
    legacy = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    result = install(directory, legacy)
    if result == "kept":
        print(f"Keeping the existing environment files in {directory}.")
    elif result == "moved":
        print(f"Moved the old environment file into {directory} and removed the old copy.")
    else:
        print(f"Wrote environment files in {directory}.")


if __name__ == "__main__":
    main()
