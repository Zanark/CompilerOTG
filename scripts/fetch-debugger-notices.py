"""Explicit acquisition of upstream notices for the pinned browserified debugger."""
import hashlib
import json
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public" / "licenses" / "cpp-debugger"
# These identify original notice sources, not an asserted lockfile for the old bundle.
PACKAGES = {
    "lodash": "4.17.20", "core-js": "2.6.11", "printf": "0.6.0",
    "pegjs-util": "1.4.21", "pegjs": "0.10.0", "babel-polyfill": "6.26.0",
    "@babel/runtime": "7.12.13", "regenerator-runtime": "0.13.7", "buffer": "5.2.1", "base64-js": "1.3.1",
    "ieee754": "1.1.13", "process": "0.11.10", "process-nextick-args": "2.0.1",
    "core-util-is": "1.0.2", "inherits": "2.0.4", "isarray": "1.0.0",
    "readable-stream": "2.3.7", "safe-buffer": "5.1.2", "string_decoder": "1.1.1",
    "util": "0.10.4", "util-deprecate": "1.0.2", "events": "1.1.1",
    "stream-browserify": "2.0.2", "timers-browserify": "2.0.12",
    "is-buffer": "1.1.6", "browser-pack": "6.1.0",
}


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    receipts = []
    for package, version in PACKAGES.items():
        candidates = ["README.md"] if package in {"pegjs-util", "isarray"} else ["LICENSE", "LICENSE.txt", "LICENSE.md", "license", "license.md", "LICENSE-MIT"]
        for filename in candidates:
            url = f"https://cdn.jsdelivr.net/npm/{package}@{version}/{filename}"
            if package == "babel-polyfill":
                url = "https://raw.githubusercontent.com/babel/babel/v6.26.0/LICENSE"
            try:
                with urllib.request.urlopen(url, timeout=30) as response:
                    content = response.read()
                break
            except urllib.error.HTTPError as error:
                if error.code != 404:
                    raise
        else:
            raise RuntimeError(f"No original notice found for {package}@{version}")
        if not any(marker in content for marker in [
            b"Permission is hereby granted", b"Redistribution and use", b"Permission to use, copy",
        ]):
            raise RuntimeError(f"Unrecognized license text at {url}")
        target = ROOT / f"{package.replace('/', '-')}-LICENSE.txt"
        target.write_bytes(content)
        receipts.append({
            "component": package, "noticeSourceVersion": version, "url": url,
            "file": target.name, "bytes": len(content), "sha256": hashlib.sha256(content).hexdigest(),
        })
    (ROOT / "PROVENANCE.json").write_text(json.dumps({
        "scope": "Bundled component-family notices. Only lodash 4.17.20 and core-js 2.6.11 versions are embedded in the pinned minified bundle; other exact bundled resolutions are not asserted.",
        "notices": receipts,
    }, indent=2) + "\n", encoding="utf-8")
    print(f"Retained {len(receipts)} original component notices with source/hash receipts.")


if __name__ == "__main__":
    main()
