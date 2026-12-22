#!/usr/bin/env python3
"""Monta o app: junta src/css/*.css e src/js/*.js (ordem alfabética) num único index.html.
Uso: python3 build.py [pasta_de_saida]   (padrão: raiz do repositório)"""
import sys, pathlib, shutil, time
R = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else R
out.mkdir(parents=True, exist_ok=True)
css = '\n'.join(p.read_text() for p in sorted((R/'src/css').glob('*.css')))
js = "'use strict';\n" + '\n'.join(p.read_text() for p in sorted((R/'src/js').glob('*.js')))
assert '</script' not in js, "'</script' literal quebra o HTML: use '<\\/script'"
html = (R/'src/index.html').read_text().replace('/*__CSS__*/', css).replace('/*__JS__*/', js)
(out/'index.html').write_text(html)
(out/'sw.js').write_text((R/'src/sw.js').read_text().replace('__V__', str(int(time.time()))))
for f in (R/'src/static').iterdir(): shutil.copy(f, out/f.name)
print('ok', out, len(html)//1024, 'KB')
