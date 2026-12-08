import importlib.util
import json
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from urllib.parse import unquote


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("todo_sync", ROOT / "scripts" / "todo_sync.py")
sync = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(sync)


class FoundationTests(unittest.TestCase):
    def test_private_context_is_ignored_without_hiding_vendored_dist(self):
        with tempfile.TemporaryDirectory() as directory:
            fixture = Path(directory)
            (fixture / ".gitignore").write_bytes((ROOT / ".gitignore").read_bytes())
            subprocess.run(["git", "init", "--quiet", directory], check=True)
            result = subprocess.run(
                ["git", "-C", directory, "check-ignore", "--stdin", "-z"],
                input=b".agent-context/STATE.md\0public/runtimes/roslyn/dist/roslyn.js\0",
                capture_output=True, check=True,
            )
            self.assertEqual(result.stdout.split(b"\0"), [b".agent-context/STATE.md", b""])

    def test_documentation_file_links_resolve_inside_repository(self):
        documents = [ROOT / "README.md", ROOT / "AGENTS.md", *sorted((ROOT / "docs").rglob("*.md"))]
        for document in documents:
            for raw in re.findall(r"!?\[[^\]]*\]\(([^)]+)\)", document.read_text(encoding="utf-8")):
                if "://" in raw or raw.startswith("#"):
                    continue
                with self.subTest(document=document.relative_to(ROOT), target=raw):
                    target = (document.parent / unquote(raw.split("#", 1)[0])).resolve()
                    self.assertTrue(target.is_relative_to(ROOT.resolve()), "Link escapes repository")
                    self.assertTrue(target.is_file(), "Missing linked source")

    def test_adopted_workstreams_have_valid_contracts_and_dependencies(self):
        config = json.loads((ROOT / "scripts" / "todo-sync.json").read_text(encoding="utf-8"))
        sync.validate_config(config, ROOT)
        indexed = (ROOT / "TODO" / "00_INDEX.todo").read_text(encoding="utf-8")
        for identifier, entry in config["workstreams"].items():
            path = ROOT / "TODO" / entry["file"]
            with self.subTest(workstream=identifier):
                sync.parse_workstream(path, identifier, config)
                self.assertIn(entry["file"], indexed)
                text = path.read_text(encoding="utf-8")
                dependencies = re.search(r"^Dependencies: (.+)$", text, re.M)[1]
                if dependencies != "None":
                    for dependency in dependencies.split(","):
                        self.assertIn(dependency.strip(), config["workstreams"])
                        self.assertNotEqual(dependency.strip(), identifier)
        actual = {p.name for p in (ROOT / "TODO").glob("*.todo")}
        expected = {v["file"] for v in config["workstreams"].values()} | set(config["exclude"])
        self.assertEqual(actual, expected, "Review newly added workstreams for explicit adoption")


if __name__ == "__main__":
    unittest.main()
