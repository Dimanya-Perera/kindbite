"""Compare observed button and text styles with KindBite's design tokens."""

import argparse
import json
import math
import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TOKEN_FILE = ROOT / "design" / "tokens.json"
REFERENCE_FILE = ROOT / "design" / "reference" / "light.json"
HEX_COLOR = re.compile(r"#[0-9a-fA-F]{6}")


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def within(value, limits):
    return (
        type(value) in (int, float)
        and limits[0] <= value <= limits[1]
        and value != math.inf
    )


def check_text(style, role, tokens):
    if not isinstance(style, dict):
        return ["text style must be an object"]
    if role == "system":
        expected = {"family": tokens["fonts"]["system"]}
    elif isinstance(role, str) and role in tokens["typography"]:
        entry = tokens["typography"][role]
        expected = {
            "family": tokens["fonts"][entry["font"]],
            "size": entry["size"],
            "weight": entry["weight"],
        }
    else:
        return [f"unknown text role {role!r}"]
    return [
        f"{field} must be {value!r}, got {style.get(field)!r}"
        for field, value in expected.items()
        if style.get(field) != value
    ]


def check_button(button, variants, tokens):
    variant = button.get("variant")
    if not isinstance(variant, str) or variant not in variants:
        return [f"unknown button variant {variant!r}"]
    rules = variants[variant]
    issues = []

    for field in ("fill", "text", "border"):
        value = button.get(field)
        if field not in button or (
            value is not None and (not isinstance(value, str) or not HEX_COLOR.fullmatch(value))
        ):
            issues.append(f"{field} must be a six-digit hex color or null")
            continue
        color = value.upper() if value is not None else None
        if field in rules:
            allowed = [tokens["palette"][key] if key else None for key in rules[field]]
            if color not in allowed:
                issues.append(f"{field} must be one of {allowed}, got {value!r}")

    width = button.get("borderWidth")
    if type(width) not in (int, float) or width not in rules["borderWidth"]:
        issues.append(f"borderWidth must be one of {rules['borderWidth']}, got {width!r}")
    elif (width == 0) != (button.get("border") is None):
        issues.append("a visible border needs both a color and a positive width")

    height = button.get("height")
    if not within(height, rules["height"]):
        issues.append(f"visual height must be in {rules['height']} px, got {height!r}")

    radius = rules.get("radius")
    if radius == "pill":
        # The wallet reference is wider than it is tall.
        limits = rules["height"]
        if within(height, limits) and not within(button.get("radius"), (height / 2, math.inf)):
            issues.append("pill radius must be at least half the visual height")
    elif radius is not None and not within(button.get("radius"), radius):
        issues.append(f"radius must be in {radius} px, got {button.get('radius')!r}")

    minimum = tokens["layout"]["minimumTouchTarget"]
    for field in ("touchWidth", "touchHeight"):
        if not within(button.get(field), (minimum, math.inf)):
            issues.append(f"{field} must be at least {minimum} px")

    issues.extend(f"label {issue}" for issue in check_text(button.get("label"), "button", tokens))
    return issues


def check_manifest(manifest, tokens):
    if not isinstance(manifest, dict):
        return ["manifest must be an object"]
    theme = manifest.get("theme")
    if not isinstance(theme, str) or theme not in tokens["themes"]:
        return [f"theme {theme!r} has no approved button styles"]

    issues = []
    seen = set()
    for group in ("buttons", "text"):
        items = manifest.get(group, [])
        if not isinstance(items, list):
            issues.append(f"{group} must be a list")
            continue
        for index, item in enumerate(items):
            name = item.get("name") if isinstance(item, dict) else None
            if not isinstance(name, str) or not name.strip():
                issues.append(f"{group}[{index}] needs a non-empty name")
                continue
            if name in seen:
                issues.append(f"duplicate style name {name!r}")
            seen.add(name)
            if group == "buttons":
                problems = check_button(item, tokens["themes"][theme], tokens)
            else:
                problems = check_text(item, item.get("role"), tokens)
            issues.extend(f"{name}: {problem}" for problem in problems)

    if not seen:
        issues.append("include at least one named button or text style")
    return issues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifests", nargs="*", type=Path, help="JSON style data to check")
    args = parser.parse_args()
    tokens = load_json(TOKEN_FILE)
    success = True
    for path in args.manifests or [REFERENCE_FILE]:
        try:
            issues = check_manifest(load_json(path), tokens)
        except (OSError, ValueError) as error:
            issues = [str(error)]
        if issues:
            success = False
            for issue in issues:
                print(f"{path}: {issue}", file=sys.stderr)
        else:
            print(f"{path}: UI styles passed")
    return 0 if success else 1


if __name__ == "__main__":
    sys.exit(main())
