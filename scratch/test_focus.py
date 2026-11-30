import sys
import ctypes

def restore_scholarai_focus():
    if sys.platform != "win32":
        return
    try:
        user32 = ctypes.windll.user32
        matched = []

        def enum_windows_callback(hwnd, extra):
            if user32.IsWindowVisible(hwnd):
                length = user32.GetWindowTextLengthW(hwnd)
                if length > 0:
                    buff = ctypes.create_unicode_buffer(length + 1)
                    user32.GetWindowTextW(hwnd, buff, length + 1)
                    title = buff.value
                    if any(key in title.lower() for key in ["newbeg", "scholarai", "localhost:5173", "5173", "chrome", "edge"]):
                        matched.append((hwnd, title))
            return True

        WNDENUMPROC = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
        user32.EnumWindows(WNDENUMPROC(enum_windows_callback), 0)
        print(f"Matched windows: {len(matched)}")
        for h, t in matched[:5]:
            print(f"  hwnd={h}: '{t}'")
        if matched:
            user32.SetForegroundWindow(matched[0][0])
            print("Successfully brought foreground window!")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    restore_scholarai_focus()

