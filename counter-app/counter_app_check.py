#!/usr/bin/env python3
"""Regression check for issue #68 (counter-app zero-limit feedback).

Run from the repository root:
    python3 -I counter-app/counter_app_check.py

Exits 0 when the fix is in place, 1 otherwise. Uses only the standard library.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def read(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as handle:
        return handle.read()


def main():
    failures = []
    script = read("script.js")
    html = read("index.html")

    # The blocking alert must be gone from the Decrement handler.
    if re.search(r"\balert\s*\(", script):
        failures.append("script.js still calls alert() at zero")

    # The count must be announced through a live region.
    count_tag = re.search(r"<[^>]*\bid=\"Count\"[^>]*>", html)
    if not count_tag or "aria-live" not in count_tag.group(0):
        failures.append("index.html #Count is not a live region (aria-live)")

    # A non-blocking status element with role="status" must exist.
    status_tag = re.search(r"<[^>]*\bid=\"Status\"[^>]*>", html)
    if not status_tag or 'role="status"' not in status_tag.group(0):
        failures.append("index.html has no #Status element with role=\"status\"")

    # The zero-limit message must be written to the status element.
    if "Count cannot go below zero." not in script:
        failures.append("script.js does not show the zero-limit status message")

    if failures:
        for failure in failures:
            print("FAIL: " + failure)
        return 1

    print("PASS: counter-app shows zero-limit feedback in a live region")
    return 0


if __name__ == "__main__":
    sys.exit(main())
