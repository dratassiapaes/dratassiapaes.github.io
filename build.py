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
# página do paciente (ficha/): as mesmas perguntas e telas da anamnese do app, sem o resto
le = lambda p: (R/'src'/p).read_text()
dados = le('js/03-dados.js'); i = dados.index('const ANAMNESE = {'); dados = dados[i:dados.index('\n};', i) + 3]
pac = le('css/12-pacientes.css'); i = pac.index('/* ===== Anamnese ===== */'); pac = pac[i:pac.index('/* ===== iPad em pé', i)]
js = "'use strict';\n" + '\n'.join([le('js/00-nuvem.js'), le('js/01-core.js'), dados, le('ficha/10-antes.js'), le('js/13-anamnese.js'), le('ficha/20-ficha.js')])
css = '\n'.join([le('css/00-base.css'), pac, le('css/90-tema.css'), le('ficha/ficha.css')])
assert '</script' not in js
f = le('ficha/index.html').replace('/*__CSS__*/', css).replace('/*__JS__*/', js); (out/'ficha').mkdir(exist_ok=True); (out/'ficha'/'index.html').write_text(f); print('ficha', len(f)//1024, 'KB')
print('ok', out, len(html)//1024, 'KB')
