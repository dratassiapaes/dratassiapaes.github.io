#!/usr/bin/env python3
"""Versão de teste, com pacientes inventados, para publicar em OUTRO endereço (nunca no do app em uso: os dados do navegador seriam os mesmos).
Uso: python3 teste/montar.py <pasta_de_saida>"""
import sys, pathlib, subprocess, json
A = pathlib.Path(__file__).resolve().parent; R = A.parent; out = pathlib.Path(sys.argv[1]).resolve(); assert out != R
subprocess.run([sys.executable, '-X', 'utf8', str(R/'build.py'), str(out)], check=True)
le = lambda p: p.read_text(encoding='utf-8')
h = le(out/'index.html'); marca = '/* ======================= Nova versão do app ======================= */'
def troca(h, a, b): assert h.count(a) == 1, a; return h.replace(a, b)
h = troca(h, marca, le(A/'98-teste.js') + marca); i = h.index('</style>'); h = h[:i] + le(A/'98-teste.css') + h[i:]
h = troca(h, '<title>Dra. Tássia Paes Leão</title>', '<meta name="robots" content="noindex,nofollow"><title>TESTE Dra. Tássia</title>')
h = troca(h, 'name="apple-mobile-web-app-title" content="Dra. Tássia"', 'name="apple-mobile-web-app-title" content="TESTE Tássia"')
(out/'index.html').write_text(h, encoding='utf-8')
m = json.loads(le(out/'manifest.webmanifest')); m.update(name='TESTE Dra. Tássia (pacientes inventados)', short_name='TESTE Tássia'); (out/'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding='utf-8')
(out/'robots.txt').write_text('User-agent: *\nDisallow: /\n', encoding='utf-8'); print('teste ok', out)
