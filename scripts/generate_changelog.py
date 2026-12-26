#!/usr/bin/env python3
"""Validate docs/releases.json and generate docs/changelog.md.

Single-source-of-truth pipeline for CraftingBlueprints release metadata:
- docs/releases.json is published at https://cb.xztotal.com/releases.json and
  consumed by the plugin's update checker.
- docs/changelog.md is generated deterministically from docs/releases.json.

Usage:
    python scripts/generate_changelog.py          # Validate and write docs/changelog.md
    python scripts/generate_changelog.py --check  # Validate and fail if docs/changelog.md is out of date
"""

from __future__ import annotations

import argparse
import datetime
import json
import pathlib
import re
import sys
from typing import Any

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST_PATH = REPO_ROOT / "docs" / "releases.json"
CHANGELOG_PATH = REPO_ROOT / "docs" / "changelog.md"

SEMVER_RE = re.compile(
    r"^(?P<major>0|[1-9]\d*)\.(?P<minor>0|[1-9]\d*)\.(?P<patch>0|[1-9]\d*)"
    r"(?:-(?P<prerelease>[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
    r"(?:\+(?P<build>[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$"
)
ALLOWED_PRIORITIES = {"normal", "recommended", "critical"}
SECTION_ORDER = [
    ("security", "Security"),
    ("added", "Added"),
    ("changed", "Changed"),
    ("fixed", "Fixed"),
    ("deprecated", "Deprecated"),
    ("removed", "Removed"),
]
FORBIDDEN_TERMS = [
    "/cb testing",
    "Plugwright",
    "DevStudio",
    "VirtualChestGui",
    "MockPlayer",
]
PLATFORM_LABELS = {
    "modrinth": "Modrinth",
    "curseforge": "CurseForge",
    "hangar": "Hangar",
    "spigot": "SpigotMC",
    "spigotmc": "SpigotMC",
    "builtbybit": "BuiltByBit",
    "polymart": "Polymart",
    "github": "GitHub",
}


def format_platform_name(key: str) -> str:
    cleaned = key.strip()
    return PLATFORM_LABELS.get(cleaned.lower(), cleaned.replace("_", " ").replace("-", " ").title())


def validate_downloads(raw_downloads: Any, path: str, errors: list[str]) -> None:
    if raw_downloads is None:
        return
    if not isinstance(raw_downloads, dict):
        errors.append(f"{path}: must be a JSON object mapping platform names to https:// URLs.")
        return
    for platform, url in raw_downloads.items():
        if not isinstance(platform, str) or not platform.strip():
            errors.append(f"{path}: platform key must be a non-empty string.")
            continue
        if not isinstance(url, str) or not url.startswith("https://") or any(
            ch.isspace() or ch in "'\"<>" for ch in url
        ):
            errors.append(f"{path}.{platform}: download URL must be a valid https:// URL without spaces or quotes.")


def parse_semver(version: str) -> tuple[int, int, int, int, tuple[tuple[int, int | str], ...]]:
    """Return a sortable SemVer key where stable > prerelease."""
    match = SEMVER_RE.match(version)
    if not match:
        raise ValueError(f"Invalid SemVer version: '{version}'")
    major = int(match.group("major"))
    minor = int(match.group("minor"))
    patch = int(match.group("patch"))
    prerelease = match.group("prerelease")
    if prerelease is None:
        return (major, minor, patch, 1, ())
    parts: list[tuple[int, int | str]] = []
    for ident in prerelease.split("."):
        if ident.isdigit():
            parts.append((0, int(ident)))
        else:
            parts.append((1, ident))
    return (major, minor, patch, 0, tuple(parts))


def is_prerelease(version: str) -> bool:
    match = SEMVER_RE.match(version)
    return bool(match and match.group("prerelease") is not None)


def version_anchor(version: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", version.lower()).strip("-")
    return f"v{slug}"


def normalize_cves(raw_cve: Any) -> list[str]:
    if raw_cve is None:
        return []
    if isinstance(raw_cve, str):
        val = raw_cve.strip()
        return [val] if val else []
    if isinstance(raw_cve, list):
        out: list[str] = []
        for item in raw_cve:
            if not isinstance(item, str) or not item.strip():
                raise ValueError(f"Invalid CVE entry: {item!r}")
            out.append(item.strip())
        return out
    raise ValueError(f"'cve' must be null, string, or array of strings; got {type(raw_cve).__name__}")


def validate_manifest(data: Any, raw_text: str) -> list[str]:
    errors: list[str] = []

    for term in FORBIDDEN_TERMS:
        if term in raw_text:
            errors.append(f"docs/releases.json contains forbidden internal term '{term}'")

    if not isinstance(data, dict):
        return errors + ["Root JSON value must be an object."]

    if data.get("schema_version") != 1:
        errors.append(f"schema_version must be 1, got {data.get('schema_version')!r}")

    changelog_url = data.get("changelog_url")
    if not isinstance(changelog_url, str) or not changelog_url.startswith("https://"):
        errors.append("changelog_url must be a valid https:// URL.")

    validate_downloads(data.get("downloads"), "downloads", errors)

    latest = data.get("latest")
    if not isinstance(latest, str) or not SEMVER_RE.match(latest):
        errors.append(f"'latest' must be a valid SemVer string, got {latest!r}")

    releases = data.get("releases")
    if not isinstance(releases, list) or not releases:
        errors.append("'releases' must be a non-empty array.")
        return errors

    seen_versions: set[str] = set()
    prev_key: tuple[Any, ...] | None = None
    highest_stable: tuple[tuple[Any, ...], str] | None = None

    for idx, rel in enumerate(releases):
        prefix = f"releases[{idx}]"
        if not isinstance(rel, dict):
            errors.append(f"{prefix}: entry must be a JSON object.")
            continue

        ver = rel.get("version")
        if not isinstance(ver, str) or not SEMVER_RE.match(ver):
            errors.append(f"{prefix}.version: invalid SemVer {ver!r}")
            continue

        if ver in seen_versions:
            errors.append(f"{prefix}.version: duplicate version '{ver}'")
        seen_versions.add(ver)

        ver_key = parse_semver(ver)
        if prev_key is not None and ver_key >= prev_key:
            errors.append(
                f"{prefix}.version: releases must be sorted strictly descending by SemVer ('{ver}' is out of order)"
            )
        prev_key = ver_key

        if not is_prerelease(ver):
            if highest_stable is None or ver_key > highest_stable[0]:
                highest_stable = (ver_key, ver)

        date_str = rel.get("date")
        if not isinstance(date_str, str):
            errors.append(f"{prefix}.date: must be an ISO YYYY-MM-DD string.")
        else:
            try:
                datetime.date.fromisoformat(date_str)
            except ValueError:
                errors.append(f"{prefix}.date: invalid ISO date '{date_str}'")

        priority = rel.get("priority")
        if priority not in ALLOWED_PRIORITIES:
            errors.append(
                f"{prefix}.priority: must be one of {sorted(ALLOWED_PRIORITIES)}, got {priority!r}"
            )

        summary = rel.get("summary")
        if not isinstance(summary, str) or not summary.strip():
            errors.append(f"{prefix}.summary: must be a non-empty string.")

        name = rel.get("name")
        if name is not None and not isinstance(name, str):
            errors.append(f"{prefix}.name: must be a string or null.")

        advisory = rel.get("advisory")
        if advisory is not None and not isinstance(advisory, str):
            errors.append(f"{prefix}.advisory: must be a string or null.")
        if priority == "critical" and (not isinstance(advisory, str) or not advisory.strip()):
            errors.append(f"{prefix}.advisory: critical releases must include a non-empty advisory message.")

        try:
            normalize_cves(rel.get("cve"))
        except ValueError as exc:
            errors.append(f"{prefix}.cve: {exc}")

        validate_downloads(rel.get("downloads"), f"{prefix}.downloads", errors)

        highlights = rel.get("highlights")
        if highlights is not None:
            if not isinstance(highlights, list) or any(
                not isinstance(h, str) or not h.strip() for h in highlights
            ):
                errors.append(f"{prefix}.highlights: must be an array of non-empty strings.")

        sections = rel.get("sections")
        if sections is not None:
            if not isinstance(sections, dict):
                errors.append(f"{prefix}.sections: must be an object.")
            else:
                known_keys = {k for k, _ in SECTION_ORDER}
                for key, items in sections.items():
                    if key not in known_keys:
                        errors.append(f"{prefix}.sections.{key}: unsupported section key.")
                    elif not isinstance(items, list) or any(
                        not isinstance(item, str) or not item.strip() for item in items
                    ):
                        errors.append(
                            f"{prefix}.sections.{key}: must be an array of non-empty strings."
                        )

    if isinstance(latest, str) and latest not in seen_versions:
        errors.append(f"'latest' version '{latest}' does not exist in 'releases'.")
    if highest_stable is not None and isinstance(latest, str) and latest != highest_stable[1]:
        errors.append(
            f"'latest' must match the highest stable release '{highest_stable[1]}', got '{latest}'."
        )

    return errors


def render_changelog(data: dict[str, Any]) -> str:
    lines: list[str] = [
        "<!-- AUTO-GENERATED FROM docs/releases.json BY scripts/generate_changelog.py. DO NOT EDIT MANUALLY. -->",
        "",
        "# Changelog",
        "",
        "Release history, security advisories, and update notes for **CraftingBlueprints**. "
        "The plugin update checker reads this release list automatically from [`releases.json`](releases.json).",
        "",
        f"**Latest stable version:** `v{data['latest']}`",
        "",
        "---",
        "",
    ]

    for rel in data["releases"]:
        ver = rel["version"]
        anchor = version_anchor(ver)
        name = (rel.get("name") or "").strip()
        heading_title = f"v{ver} — {name}" if name else f"v{ver}"
        lines.append(f"## {heading_title} {{ #{anchor} }}")
        lines.append("")

        priority = rel["priority"]
        meta_parts = [f"**Released:** `{rel['date']}`"]
        if priority == "critical":
            meta_parts.append("**Priority:** `CRITICAL`")
        elif priority == "recommended":
            meta_parts.append("**Priority:** `RECOMMENDED`")
        else:
            meta_parts.append("**Priority:** `NORMAL`")

        min_mc = (rel.get("min_mc_version") or "").strip()
        max_mc = (rel.get("max_mc_version") or "").strip()
        if min_mc and max_mc:
            meta_parts.append(f"**Minecraft:** `{min_mc}` – `{max_mc}`")
        elif min_mc:
            meta_parts.append(f"**Minecraft:** `{min_mc}+`")

        cves = normalize_cves(rel.get("cve"))
        if cves:
            cve_badges = ", ".join(f"`{c}`" for c in cves)
            meta_parts.append(f"**Security ID:** {cve_badges}")

        lines.append(" | ".join(meta_parts))
        lines.append("")

        advisory = (rel.get("advisory") or "").strip()
        if priority == "critical":
            lines.append('!!! danger "Critical Security Update"')
            if cves:
                lines.append(f"    **Advisory ID:** {', '.join(f'`{c}`' for c in cves)}")
                lines.append("")
            lines.append(f"    {advisory}")
            lines.append("")
        elif priority == "recommended" and advisory:
            lines.append('!!! warning "Recommended Update"')
            lines.append(f"    {advisory}")
            lines.append("")
        elif advisory:
            lines.append('!!! note "Release Note"')
            lines.append(f"    {advisory}")
            lines.append("")

        lines.append(rel["summary"].strip())
        lines.append("")

        downloads = rel.get("downloads") or data.get("downloads") or {}
        if downloads:
            download_links = " · ".join(
                f"[{format_platform_name(platform)}]({url})"
                for platform, url in downloads.items()
            )
            lines.append(f"**Downloads:** {download_links}")
            lines.append("")

        sections = rel.get("sections") or {}
        for sec_key, sec_label in SECTION_ORDER:
            entries = sections.get(sec_key) or []
            if not entries:
                continue
            lines.append(f"### {sec_label}")
            lines.append("")
            for entry in entries:
                lines.append(f"- {entry.strip()}")
            lines.append("")

        lines.append("---")
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate releases.json and generate docs/changelog.md.")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Do not write docs/changelog.md; exit non-zero if validation fails or changelog is out of sync.",
    )
    args = parser.parse_args()

    if not MANIFEST_PATH.exists():
        print(f"ERROR: Missing manifest file: {MANIFEST_PATH}", file=sys.stderr)
        return 1

    raw_text = MANIFEST_PATH.read_text(encoding="utf-8")
    try:
        data = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        print(f"ERROR: Invalid JSON in {MANIFEST_PATH}: {exc}", file=sys.stderr)
        return 1

    errors = validate_manifest(data, raw_text)
    if errors:
        print("Validation failed for docs/releases.json:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    expected = render_changelog(data)
    if args.check:
        if not CHANGELOG_PATH.exists():
            print(f"ERROR: {CHANGELOG_PATH} does not exist. Run: python scripts/generate_changelog.py", file=sys.stderr)
            return 1
        actual = CHANGELOG_PATH.read_text(encoding="utf-8").replace("\r\n", "\n")
        if actual != expected:
            print(
                "ERROR: docs/changelog.md is out of sync with docs/releases.json. "
                "Run: python scripts/generate_changelog.py",
                file=sys.stderr,
            )
            return 1
        print(f"OK: docs/releases.json valid and docs/changelog.md is in sync (latest: v{data['latest']}).")
        return 0

    CHANGELOG_PATH.write_text(expected, encoding="utf-8", newline="\n")
    print(f"Generated {CHANGELOG_PATH} from {MANIFEST_PATH} (latest: v{data['latest']}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
