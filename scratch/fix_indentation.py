path = 'D:/sriramajayam/newbeg/backend/app/agent/google_verification_agent.py'
with open(path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

in_block = False
new_lines = []
for i, line in enumerate(lines):
    # Detect start of context block that had 16 spaces
    if 'context = browser.new_context(' in line and line.startswith('            context = browser.new_context('):
        in_block = True
    elif in_block and line.startswith('        except Exception as b_err:'):
        in_block = False

    if in_block:
        # If line starts with 16 spaces (or more), dedent by 4 spaces
        if line.startswith('                '):
            line = line[4:]
        elif line.startswith('            ') and not line.strip().startswith('context ='):
            pass # Keep as is

    new_lines.append(line)

with open(path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print("Indentation fixed successfully!")

