#!/usr/bin/env python3
"""Security checks for the release installer and the server env files."""

import io
import os
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path

import accept_release
import install_server_env


REQUIRED = (
    "apps/api/dist/main.js",
    "apps/web/dist/index.html",
    "apps/api/drizzle.config.ts",
    "apps/api/src/infrastructure/database/schema.ts",
    "node_modules/drizzle-kit/bin.cjs",
)


def fill_archive(archive: tarfile.TarFile) -> None:
    for relative in REQUIRED:
        payload = b"release\n"
        info = tarfile.TarInfo(relative)
        info.size = len(payload)
        info.mode = 0o644
        archive.addfile(info, io.BytesIO(payload))


def write_archive(path: Path, mutate) -> None:
    with tarfile.open(path, "w:gz") as archive:
        fill_archive(archive)
        mutate(archive)


class AcceptReleaseTest(unittest.TestCase):
    def test_rejects_a_remote_command(self) -> None:
        with self.assertRaises(SystemExit):
            accept_release.assert_deploy_channel("rm -rf /")

    def test_allows_stdin_only(self) -> None:
        accept_release.assert_deploy_channel("")

    def test_rejects_path_escape(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            archive_path = root / "escape.tar.gz"
            with tarfile.open(archive_path, "w:gz") as archive:
                info = tarfile.TarInfo("../escape")
                payload = b"nope"
                info.size = len(payload)
                archive.addfile(info, io.BytesIO(payload))
            with tarfile.open(archive_path, "r:gz") as archive:
                with self.assertRaises(SystemExit):
                    accept_release.extract_archive(archive, root / "out")
            self.assertFalse((root / "escape").exists())

    def test_rejects_a_symlink_outside_the_release(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            archive_path = root / "link.tar.gz"
            with tarfile.open(archive_path, "w:gz") as archive:
                info = tarfile.TarInfo("apps/api/dist/main.js")
                info.type = tarfile.SYMTYPE
                info.linkname = "/tmp/outside"
                archive.addfile(info)
            with tarfile.open(archive_path, "r:gz") as archive:
                with self.assertRaises(SystemExit):
                    accept_release.extract_archive(archive, root / "out")
            self.assertFalse((root / "out" / "apps/api/dist/main.js").exists())

    def test_installs_a_release_and_rolls_back_when_it_does_not_answer(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "releases").mkdir()
            previous = root / "releases" / "previous"
            previous.mkdir()
            (root / "current").symlink_to(previous)
            archive_path = root / "good.tar.gz"
            write_archive(archive_path, lambda _archive: None)
            restarts: list[str] = []

            with self.assertRaises(SystemExit):
                accept_release.deploy_archive(
                    root,
                    archive_path,
                    lambda: restarts.append("restart"),
                    lambda: 0,
                    attempts=1,
                )

            self.assertEqual(restarts, ["restart", "restart"])
            self.assertEqual(root.joinpath("current").resolve(), previous.resolve())
            self.assertEqual([path.name for path in (root / "releases").iterdir()], ["previous"])

    def test_keeps_a_healthy_release(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            archive_path = root / "good.tar.gz"
            write_archive(archive_path, lambda _archive: None)
            accept_release.deploy_archive(root, archive_path, lambda: None, lambda: 200)
            current = root.joinpath("current").resolve()
            self.assertTrue((current / "apps/api/dist/main.js").is_file())
            self.assertFalse((current / "apps/api/dist/main.js").is_symlink())


class InstallServerEnvTest(unittest.TestCase):
    def test_writes_private_files_without_printing_the_password(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            env = os.environ.copy()
            env.update(
                {
                    "APP_DOMAIN": "cards.example",
                    "POSTGRES_PASSWORD": "abc123secret",
                    "GOOGLE_CLIENT_ID": "",
                    "GOOGLE_CLIENT_SECRET": "",
                }
            )
            completed = subprocess.run(
                ["python3", "deploy/install_server_env.py", str(directory)],
                check=True,
                capture_output=True,
                text=True,
                env=env,
                cwd=Path(__file__).resolve().parents[1],
            )
            self.assertNotIn("abc123secret", completed.stdout)
            self.assertNotIn("abc123secret", completed.stderr)
            api_env = (directory / "api.env").read_text()
            self.assertIn(
                "DATABASE_URL=postgresql://cardoholics:abc123secret@127.0.0.1:5432/cardoholics",
                api_env,
            )
            self.assertIn("APP_URL=https://cards.example", api_env)
            self.assertEqual((directory / "api.env").stat().st_mode & 0o007, 0)
            self.assertEqual((directory / "postgres.env").stat().st_mode & 0o007, 0)

    def test_keeps_an_existing_environment(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            api_env = directory / "api.env"
            api_env.write_text("DATABASE_URL=postgresql://cardoholics:kept@127.0.0.1:5432/cardoholics\n")
            result = install_server_env.install(directory, None)
            self.assertEqual(result, "kept")
            self.assertIn("kept", api_env.read_text())

    def test_moves_a_legacy_env_file_out_of_the_deploy_tree(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            legacy = root / "old.env"
            legacy.write_text(
                "\n".join(
                    [
                        "POSTGRES_PASSWORD=abc123secret",
                        "DATABASE_URL=postgresql://cardoholics:abc123secret@127.0.0.1:5432/cardoholics",
                        "APP_URL=https://cards.example",
                        "GOOGLE_CLIENT_ID=",
                        "GOOGLE_CLIENT_SECRET=",
                        "",
                    ]
                )
            )
            destination = root / "etc"
            result = install_server_env.install(destination, legacy)
            self.assertEqual(result, "moved")
            self.assertFalse(legacy.exists())
            self.assertIn("abc123secret", (destination / "postgres.env").read_text())


if __name__ == "__main__":
    unittest.main()
