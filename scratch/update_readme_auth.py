
with open('D:/sriramajayam/newbeg/README.md', 'r', encoding='utf-8') as f:
    content = f.read()

target = "        └─── MISMATCH ──► Increment attempts counter. If attempts >= 5, invalidate code immediately.\n```"

replacement = """        └─── MISMATCH ──► Increment attempts counter. If attempts >= 5, invalidate code immediately.
```

#### 🔐 Dual-Path Authentication Rules:
* **Google Direct Sign-In**: Bypasses the 2FA OTP verification code because Google OAuth has already authenticated and verified the student's email. `is_email_verified` is automatically set to `True`, and the student is routed directly into the dashboard with an "Email Verified" status badge and zero OTP prompts.
* **Email & Password Sign-In**: When logging in manually via email and password, the system strictly enforces the 6-digit verification code (OTP) via Brevo, protecting student accounts against credential stuffing and unauthorized access."""

if target in content:
    content = content.replace(target, replacement, 1)
    with open('D:/sriramajayam/newbeg/README.md', 'w', encoding='utf-8') as f:
        f.write(content)
    print("Updated successfully (LF)")
else:
    target_crlf = target.replace("\n", "\r\n")
    if target_crlf in content:
        content = content.replace(target_crlf, replacement.replace("\n", "\r\n"), 1)
        with open('D:/sriramajayam/newbeg/README.md', 'w', encoding='utf-8') as f:
            f.write(content)
        print("Updated successfully (CRLF)")
    else:
        print("Target not found")

