import os
import sys
import tempfile
import shutil
import time
from playwright.sync_api import sync_playwright

print("[TEST] Testing Playwright isolated visible browser launch and safe closure...")

temp_profile = tempfile.mkdtemp(prefix="scholarai_test_rpa_")
print(f"[TEST] Created isolated temp profile: {temp_profile}")

try:
    with sync_playwright() as p:
        browser = None
        context = None
        try:
            print("[TEST] Launching visible browser with isolated context...")
            browser = p.chromium.launch(
                headless=False,
                args=[
                    "--start-maximized",
                    "--disable-blink-features=AutomationControlled",
                    "--no-sandbox"
                ]
            )
            context = browser.new_context(no_viewport=True)
            page = context.new_page()
            print("[TEST] Navigating to Google...")
            page.goto("https://www.google.com", timeout=15000)
            print(f"[TEST] Successfully navigated! Page title: {page.title()}")
            time.sleep(2)
        finally:
            print("[TEST] Executing cleanup in finally block...")
            if context:
                try:
                    context.close()
                    print("[TEST] Context closed.")
                except Exception as ce:
                    print(f"[TEST] Context close error: {ce}")
            if browser:
                try:
                    browser.close()
                    print("[TEST] Browser closed.")
                except Exception as be:
                    print(f"[TEST] Browser close error: {be}")
finally:
    try:
        shutil.rmtree(temp_profile, ignore_errors=True)
        print("[TEST] Temp profile cleaned up.")
    except Exception:
        pass

print("[TEST] Lifecycle test completed successfully!")

