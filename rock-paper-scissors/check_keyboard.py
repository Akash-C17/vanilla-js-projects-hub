"""Regression check: the Rock / Paper / Scissors choices must be real buttons.

Run from anywhere:  python3 rock-paper-scissors/check_keyboard.py
Exits 0 when every choice is a keyboard-operable <button type="button">
with an accessible name and a :focus-visible style, otherwise exits 1.
"""
import os
import sys
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(HERE, "index.html")
CSS = os.path.join(HERE, "style.css")
CHOICE_IDS = ["Rock", "Paper", "Scissors"]


class ChoiceParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = {}  # id -> (tag, attrs dict)
        self.stack = []     # open tags, used to detect <p> inside a choice

        self.choice_children = {cid: [] for cid in CHOICE_IDS}
        self.open_choice = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id") in CHOICE_IDS:
            self.elements[attrs["id"]] = (tag, attrs)
            self.open_choice = attrs["id"]
        elif self.open_choice is not None:
            self.choice_children[self.open_choice].append(tag)
        if tag not in ("img", "br", "input", "meta", "link"):
            self.stack.append((tag, self.open_choice))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                _, owner = self.stack.pop(i)
                if owner is not None and self.elements.get(owner, ("", {}))[0] == tag:
                    self.open_choice = None
                break


def main():
    failures = []

    with open(INDEX, encoding="utf-8") as fh:
        parser = ChoiceParser()
        parser.feed(fh.read())

    for cid in CHOICE_IDS:
        if cid not in parser.elements:
            failures.append(f"FAIL: #{cid} not found in index.html")
            continue
        tag, attrs = parser.elements[cid]
        if tag != "button":
            failures.append(f"FAIL: #{cid} is <{tag}>, expected <button>")
            continue
        if attrs.get("type") != "button":
            failures.append(f"FAIL: #{cid} has type={attrs.get('type')!r}, expected type=\"button\"")
        if not attrs.get("aria-label"):
            failures.append(f"FAIL: #{cid} has no aria-label")
        if "p" in parser.choice_children[cid]:
            failures.append(f"FAIL: #{cid} contains <p>, which is not valid inside <button>")

    with open(CSS, encoding="utf-8") as fh:
        css = fh.read()
    if ":focus-visible" not in css:
        failures.append("FAIL: style.css has no :focus-visible rule for the choices")

    if failures:
        for line in failures:
            print(line)
        return 1

    print("OK: Rock, Paper and Scissors are keyboard-operable buttons with labels and focus style")
    return 0


if __name__ == "__main__":
    sys.exit(main())
