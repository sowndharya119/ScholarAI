file_path = 'D:/sriramajayam\newbeg\README.md'
with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# Replace corrupted tab/escape characters in LaTeX formulas
fixes = [
    ('\text', '\\text'),
    ('\times', '\\times'),
    ('\frac', '\\frac'),
    ('\alpha', '\\alpha'),
    ('\to', '\\to'),
    ('\right', '\\right'),
    ('\le', '\\le'),
    ('\ge', '\\ge'),
]

# Specifically fix the section 22 region
s22_idx = text.find('## 22. 📊 Task 2:')
if s22_idx != -1:
    before = text[:s22_idx]
    after = text[s22_idx:]
    after = after.replace('\t', '    ') # convert any tab to spaces
    # Fix corrupted math
    after = after.replace('    ext{', '\\text{')
    after = after.replace('    imes', '\\times')
    after = after.replace('    o ', '\\to ')
    after = after.replace('    o', '\\to')
    after = after.replace('rac{', '\\frac{')
    after = after.replace(' lpha', '\\alpha')
    after = after.replace('ight)', '\\right)')
    after = after.replace('ight]', '\\right]')
    after = after.replace('	ext{', '\\text{')
    after = after.replace('	imes', '\\times')
    after = after.replace('	o', '\\to')
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(before + after)
    print('Math formulas sanitized in Section 22')
else:
    print('Section 22 not found')
