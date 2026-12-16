"""Settings and learning files, without a desktop session or the user's home."""
import os
from pathlib import Path
import runpy
import stat
import subprocess
import tempfile

command = Path(__file__).resolve().parents[1] / "linux/auto-hangul-en"


def cli(*args, success=True):
    result = subprocess.run([command, *args], text=True, capture_output=True, timeout=3)
    assert (result.returncode == 0) == success, (args, result)
    return result.stdout


with tempfile.TemporaryDirectory() as temp:
    os.environ.update(HOME=temp, XDG_CONFIG_HOME=temp)
    api = runpy.run_path(str(command))
    folder, settings, learned = (api[name] for name in ("folder", "settings", "learned"))
    assert "learning=off" in cli("status") and not folder.exists()
    cli("learn", "on")
    assert stat.S_IMODE(folder.stat().st_mode) == 0o700
    assert stat.S_IMODE(settings.stat().st_mode) == 0o600

    # A configuration window must not overwrite a newer CLI change.
    stale = api["Preferences"]()
    cli("word", "gksrmf", "한글")
    try:
        stale.save()
    except ValueError:
        pass
    else:
        raise AssertionError("An older preferences snapshot overwrote a new one")
    assert cli("word") == "gksrmf\t한글\n"

    learned.write_text("go\t해\ngo\t해\tko\ngood\tgood\ten\n", encoding="utf-8")
    cli("learn", "forget", "go")
    assert cli("learn", "list") == "good\tgood\ten\n"
    assert stat.S_IMODE(learned.stat().st_mode) == 0o600
    cli("learn", "clear")
    assert not learned.exists()
    settings.unlink()

    for path, args in [(learned, ("learn", "forget", "go")), (settings, ("on",))]:
        for data in (b"go\tgo\n\xff", b"go\tgo\nmode\ton\t1\x00\n", b"\n" * 65537):
            path.write_bytes(data)
            cli(*args, success=False)
            assert path.read_bytes() == data
            path.unlink()
        os.mkfifo(path)
        cli(*args, success=False)
        assert path.is_fifo()
        path.unlink()
        target = folder / "outside"
        path.symlink_to(target)
        cli(*args, success=False)
        assert path.is_symlink() and not target.exists()
        target.write_bytes(b"learning\ton\n")
        cli(*args, success=False)
        assert path.is_symlink() and target.read_bytes() == b"learning\ton\n"
        target.unlink()
        path.unlink()

    settings.write_bytes(b"\n" * 65536)
    assert "learning=off" in cli("status")
    for data in (b"learning\toff\nlearning\ton\n", b"learning\ton\nlearning\toff\n",
                 b"mode\ton\t1\nlearning\ton\n", b"learning\ton", b"learning\ton\r\n"):
        settings.write_bytes(data)
        cli("word", "custom", "사용자", success=False)
        assert settings.read_bytes() == data
    settings.unlink()
    learned.write_bytes(b"\x00")
    cli("learn", "clear")
    assert not learned.exists()

print("Settings validation, stale edits, permissions and learning files passed")
