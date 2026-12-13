"""Exercise the rules with examples that should pass and fail."""

import copy
import unittest

from check_ui import REFERENCE_FILE, TOKEN_FILE, check_manifest, load_json


class DesignCheckTests(unittest.TestCase):
    def setUp(self):
        self.tokens = load_json(TOKEN_FILE)
        self.styles = load_json(REFERENCE_FILE)

    def check(self):
        return check_manifest(self.styles, self.tokens)

    def test_reference_covers_every_light_button_variant_and_text_role(self):
        self.assertEqual(self.check(), [])
        self.assertEqual(
            {item["variant"] for item in self.styles["buttons"]},
            set(self.tokens["themes"]["light"]),
        )
        self.assertEqual(
            {item["role"] for item in self.styles["text"]} | {"button"},
            set(self.tokens["typography"]) | {"system"},
        )

    def test_rejects_wrong_variant_colors_and_dimensions(self):
        self.styles["buttons"][0].update(
            fill="#156730", text="#EFEBDF", border="#16A34A", height=48, radius=10
        )
        message = "\n".join(self.check())
        for field in ("fill", "text", "border", "visual height", "radius"):
            self.assertIn(f"Claim Food: {field}", message)

    def test_rejects_wrong_font_family_size_and_weight(self):
        self.styles["buttons"][0]["label"].update(family="Inter", size=14, weight=400)
        self.styles["text"][2]["size"] = 20
        message = "\n".join(self.check())
        for field in ("family", "size", "weight"):
            self.assertIn(f"Claim Food: label {field}", message)
        self.assertIn("Badges & rewards: size", message)

    def test_checks_touch_area_independently_from_visual_height(self):
        ghost = next(button for button in self.styles["buttons"] if button["variant"] == "ghost")
        ghost.update(touchHeight=36, touchWidth=43)
        message = "\n".join(self.check())
        self.assertIn("touchHeight must be at least 44", message)
        self.assertIn("touchWidth must be at least 44", message)
        self.assertNotIn("visual height", message)

    def test_system_family_and_unspecified_system_metrics(self):
        self.assertEqual(self.check(), [])
        self.styles["text"][-1]["family"] = "Playpen Sans"
        self.assertIn("status bar: family must be 'Inter'", self.check()[0])

    def test_rejects_unapproved_theme_and_unknown_variant(self):
        self.styles["theme"] = "dark"
        self.assertIn("has no approved button styles", self.check()[0])
        self.styles["theme"] = "light"
        self.styles["buttons"][0]["variant"] = "disabled"
        self.assertIn("unknown button variant", self.check()[0])

    def test_rejects_missing_and_duplicate_data(self):
        self.assertTrue(check_manifest({"theme": "light"}, self.tokens))
        button = self.styles["buttons"][0]
        self.styles["buttons"].append(copy.deepcopy(button))
        del button["border"]
        message = "\n".join(self.check())
        self.assertIn("border must be", message)
        self.assertIn("duplicate style name", message)


if __name__ == "__main__":
    unittest.main()
