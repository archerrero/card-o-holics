#!/usr/bin/env python3
"""Install one release archive from stdin and restart the API.

sshd runs this as the deploy user through a forced command. The key cannot
open a shell. The archive is the only input.
"""

from __future__ import annotations

import fcntl
import os
import secrets
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path("/opt/card-o-holics")
MAX_BYTES = 2 * 1024 * 1024 * 1024
REQUIRED_FILES = (
    "apps/api/dist/main.js",
    "apps/web/dist/index.html",
    "apps/api/drizzle.config.ts",
    "apps/api/src/infrastructure/database/schema.ts",
)


def assert_deploy_channel(command: str) -> None:
    if command.strip():
        raise SystemExit("This key only accepts a release archive on stdin.")


def copy_limited(source, destination, limit: int) -> None:
    total = 0
    while True:
        chunk = source.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > limit:
            raise SystemExit("Release archive is too large.")
        destination.write(chunk)
    if total == 0:
        raise SystemExit("Release archive is empty.")


def member_name_is_safe(name: str) -> bool:
    if not name or name.startswith("/") or name.startswith("\\"):
        return False
    parts = Path(name).parts
    if ".." in parts:
        return False
    for part in parts:
        if part in {".env", ".ssh"} or part.startswith(".env."):
            return False
    return True


def link_target_is_safe(name: str, linkname: str) -> bool:
    if not linkname or linkname.startswith("/") or linkname.startswith("\\"):
        return False
    combined = os.path.normpath(str(Path(name).parent / linkname))
    return member_name_is_safe(combined) and not combined.startswith("..")


def validate_member(member: tarfile.TarInfo) -> None:
    if not member_name_is_safe(member.name):
        raise SystemExit(f"Refusing unsafe archive path {member.name}.")
    if member.issym() or member.islnk():
        if not link_target_is_safe(member.name, member.linkname):
            raise SystemExit(f"Refusing unsafe link {member.name}.")
        return
    if member.isdir() or member.isfile():
        return
    raise SystemExit(f"Refusing special file {member.name}.")


def extract_archive(archive: tarfile.TarFile, destination: Path) -> None:
    members = archive.getmembers()
    expanded = sum(member.size for member in members if member.isfile())
    if expanded > MAX_BYTES:
        raise SystemExit("Release archive expands too far.")
    for member in members:
        validate_member(member)

    destination.mkdir(parents=True, exist_ok=True)
    files_and_directories = [member for member in members if member.isdir() or member.isfile()]
    links = [member for member in members if member.issym() or member.islnk()]
    for member in files_and_directories:
        try:
            archive.extract(member, destination, set_attrs=False, filter="data")
        except TypeError:
            archive.extract(member, destination)
        path = destination / member.name
        if path.is_symlink():
            raise SystemExit(f"Refusing to replace {member.name} through a link.")
        mode = (member.mode & 0o755) | (0o755 if member.isdir() else 0o644)
        os.chmod(path, mode)
    for member in links:
        path = destination / member.name
        if path.exists() or path.is_symlink():
            raise SystemExit(f"Refusing to overwrite {member.name} with a link.")
        if member.issym():
            path.symlink_to(member.linkname)
        else:
            os.link(destination / member.linkname, path)


def make_readable(root: Path) -> None:
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        current = Path(dirpath)
        dirnames[:] = [name for name in dirnames if not (current / name).is_symlink()]
        os.chmod(current, (current.stat().st_mode & 0o755) | 0o755)
        for name in filenames:
            path = current / name
            if path.is_symlink():
                continue
            os.chmod(path, (path.stat().st_mode & 0o755) | 0o644)


def require_release_layout(release: Path) -> None:
    for relative in REQUIRED_FILES:
        path = release / relative
        if path.is_symlink() or not path.is_file():
            raise SystemExit(f"Release is missing {relative}.")
    drizzle_kit = (
        release / "node_modules/drizzle-kit/bin.cjs",
        release / "apps/api/node_modules/drizzle-kit/bin.cjs",
    )
    if not any(path.is_file() and not path.is_symlink() for path in drizzle_kit):
        raise SystemExit("Release is missing drizzle-kit.")


def activate(root: Path, release: Path) -> Path | None:
    current = root / "current"
    previous = current.resolve() if current.is_symlink() else None
    temporary = root / f".current-{secrets.token_hex(4)}"
    temporary.symlink_to(release)
    os.replace(temporary, current)
    return previous


def prune(root: Path, keep: set[Path]) -> None:
    releases = root / "releases"
    if not releases.is_dir():
        return
    kept = {path.resolve() for path in keep}
    for child in releases.iterdir():
        if child.is_symlink() or not child.is_dir():
            continue
        if child.resolve() in kept:
            continue
        shutil.rmtree(child)


def wait_until_healthy(probe, attempts: int = 30) -> bool:
    for _ in range(attempts):
        status = probe()
        if 100 <= status < 500:
            return True
        time.sleep(1)
    return False


def graphql_status() -> int:
    try:
        with urllib.request.urlopen("http://127.0.0.1:3000/graphql", timeout=2) as response:
            return int(response.status)
    except urllib.error.HTTPError as error:
        return int(error.code)
    except (urllib.error.URLError, TimeoutError, OSError):
        return 0


def restart_api() -> None:
    subprocess.run(
        ["sudo", "-n", "/usr/bin/systemctl", "restart", "card-o-holics-api"],
        check=True,
    )


def deploy_archive(root: Path, archive_path: Path, restart, probe, attempts: int = 30) -> None:
    releases = root / "releases"
    releases.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    release = releases / f"{stamp}-{secrets.token_hex(4)}"
    try:
        with tarfile.open(archive_path, "r:gz") as archive:
            extract_archive(archive, release)
        make_readable(release)
        require_release_layout(release)
    except (Exception, SystemExit):
        shutil.rmtree(release, ignore_errors=True)
        raise

    previous = activate(root, release)
    try:
        restart()
    except subprocess.CalledProcessError:
        if previous is not None:
            activate(root, previous)
            restart()
        shutil.rmtree(release, ignore_errors=True)
        raise SystemExit("Could not restart the API. The deploy user can only restart that service.")

    if wait_until_healthy(probe, attempts):
        keep = {release}
        if previous is not None:
            keep.add(previous)
        prune(root, keep)
        print(f"Deployed {release.name}.")
        return

    if previous is not None:
        activate(root, previous)
        restart()
        shutil.rmtree(release, ignore_errors=True)
        raise SystemExit("The new release did not answer. Restored the previous release.")

    raise SystemExit("The new release did not answer.")


def main() -> None:
    assert_deploy_channel(os.environ.get("SSH_ORIGINAL_COMMAND", ""))
    os.umask(0o022)
    if not ROOT.is_dir():
        raise SystemExit("Run deploy/bootstrap.sh as root before the first deploy.")
    lock_path = ROOT / "deploy.lock"
    lock_file = open(lock_path, "a", encoding="utf-8")
    try:
        fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit("Another deploy is still running.")
    spool_path = ROOT / f".incoming-{secrets.token_hex(4)}.tar.gz"
    try:
        with open(spool_path, "wb") as spool:
            copy_limited(sys.stdin.buffer, spool, MAX_BYTES)
        deploy_archive(ROOT, spool_path, restart_api, graphql_status)
    finally:
        spool_path.unlink(missing_ok=True)
        lock_file.close()


if __name__ == "__main__":
    main()
