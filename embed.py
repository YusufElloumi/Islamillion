#!/usr/bin/env python3
"""Copy prompts.json into index.html's fallback <script> so the page also works
when opened straight from disk (file://). Run after editing prompts.json."""
import json, re, pathlib
root = pathlib.Path(__file__).parent
data = json.loads((root / "prompts.json").read_text(encoding="utf-8"))  # validates JSON
blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
html = (root / "index.html").read_text(encoding="utf-8")
pattern = re.compile(r'(<script type="application/json" id="prompts-fallback">)(.*?)(</script>)', re.S)
if not pattern.search(html):
    raise SystemExit("fallback <script> not found in index.html")
html = pattern.sub(lambda m: m.group(1) + blob + m.group(3), html, count=1)
(root / "index.html").write_text(html, encoding="utf-8")
print(f"Embedded {len(data['prompts'])} prompts + {len(data.get('dummy', []))} test prompts into index.html")
