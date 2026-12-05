import sys, pathlib
# Repariert doppelt kodierte Dateien (UTF-8 -> cp1252 -> UTF-8). Bereits korrekte Dateien bleiben unveraendert.
root = pathlib.Path(__file__).resolve().parent.parent
files = [p for p in root.rglob('*') if p.suffix in ('.js', '.html', '.md', '.json', '.py') and 'vendor' not in p.parts]
for p in files:
    t = p.read_text(encoding='utf-8')
    try:
        f = t.encode('cp1252').decode('utf-8')
    except Exception:
        continue
    if f != t:
        p.write_text(f, encoding='utf-8')
        print('repariert', p.relative_to(root))
