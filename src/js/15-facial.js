/* ---------- Mapa facial e corporal (harmonização e estética) ---------- */
ICONS.desfazer = '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>';
ICONS.refazer = '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>';
ICONS.espelhar = '<path d="M12 3v18" stroke-dasharray="2.5 2.5"/><path d="M8.5 7 3 17h5.5zM15.5 7 21 17h-5.5z"/>';
ICONS.etiqueta = '<path d="M3 5.5h9l8.5 6.5-8.5 6.5H3z"/><path d="M7 12h.01"/>';

/* Desenhos originais. Todas as vistas usam a mesma área de 300 × 380 dos mapas antigos,
   por isso os pontos já gravados caem no mesmo lugar do rosto. */
const CE_TELA = { l: 'var(--ce-l)', l2: 'var(--ce-l2)', p1: 'var(--ce-p1)', p2: 'var(--ce-p2)', som: 'var(--ce-som)', cab: 'var(--ce-cab)', cab2: 'var(--ce-cab2)', lab: 'var(--ce-lab)', iris: 'var(--ce-iris)', olho: 'var(--ce-olho)', roupa: 'var(--ce-roupa)', txt: 'var(--ce-txt)', pup: 'var(--ce-pup)' };
const CE_PAPEL = { l: '#8c6a4c', l2: '#c3a486', p1: '#fffaf4', p2: '#f6e5d3', som: '#d9a67e', cab: '#cdb195', cab2: '#a5825f', lab: '#e3b3a0', iris: '#8a6a4b', olho: '#ffffff', roupa: '#e6d8c8', txt: '#6b5848', pup: '#5a4028' };
const CE_VISTAS = [['frente', 'Frente'], ['perfilD', 'Perfil direito'], ['perfilE', 'Perfil esquerdo'], ['corpoF', 'Corpo frente'], ['corpoC', 'Corpo costas']];
const CE_CAIXA = [-42, 6, 384, 390];
let ceSeq = 0;
const ceEspelho = s => s + `<g transform="matrix(-1 0 0 1 300 0)">${s}</g>`;
function ceArte(v, c = CE_TELA, { linhas = false } = {}) {
  const k = 'ce' + (++ceSeq);
  const L = (d, w = 1.25, o = 1, cor = c.l) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  const P = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
  const defs = `<defs><linearGradient id="${k}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.p1}"/><stop offset="1" stop-color="${c.p2}"/></linearGradient>
    <linearGradient id="${k}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.p2}"/><stop offset="1" stop-color="${c.p2}" stop-opacity="0"/></linearGradient>
    <linearGradient id="${k}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cab}"/><stop offset="1" stop-color="${c.cab2}"/></linearGradient>
    <radialGradient id="${k}s"><stop offset="0" stop-color="${c.som}" stop-opacity=".34"/><stop offset="1" stop-color="${c.som}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.p1}"/><stop offset=".86" stop-color="${c.p2}"/><stop offset="1" stop-color="${c.p2}" stop-opacity="0"/></linearGradient></defs>`;
  const pele = `url(#${k}p)`, sombra = (x, y, rx, ry, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${k}s)" opacity="${o}"/>`;
  if (v === 'perfilE') return defs + `<g transform="matrix(-1 0 0 1 300 0)">${perfil()}</g>`;
  if (v === 'perfilD') return defs + perfil();
  if (v === 'corpoF' || v === 'corpoC') return defs + corpo(v === 'corpoC');
  return defs + frente();

  function frente() {
    const meia = 'C 164 351 176 345 187 334 C 204 316 217 294 225 266 C 233 240 238 214 240 188 C 243 150 240 112 226 88 C 210 62 182 52 150 52';
    const rosto = `M150 351 ${meia} C 118 52 90 62 74 88 C 60 112 57 150 60 190 C 62 214 67 240 75 266 C 83 294 96 316 113 334 C 124 345 136 351 150 351 Z`;
    const lado = `${L('M202 317 C 200 344 204 362 215 373 C 230 384 256 388 286 394', 1.2, .75)}${L('M191 338 C 187 360 174 380 160 392', .9, .4)}${L('M168 394 C 190 386 226 388 262 393', .9, .35)}
      ${P('M240 166 C 248 156 259 162 258 180 C 257 200 249 220 239 217 Z', pele)}${L('M240 166 C 248 156 259 162 258 180 C 257 200 249 220 239 217', 1.2)}${L('M243 172 C 250 167 253 174 251 184 C 250 192 246 198 243 201', .8, .5)}`;
    const cabelo = 'M150 16 C 210 13 251 54 251 118 C 251 138 248 154 244 165 C 241.500 164 240 158 239 150 C 236 122 228 102 210 86 C 194 72 172 68 150 74 C 128 68 106 72 90 86 C 72 102 64 122 61 150 C 60 158 58.500 164 56 165 C 52 154 49 138 49 118 C 49 54 90 13 150 16 Z';
    const fios = [['M151 18 C 184 32 226 66 243 152', .75], ['M151 32 C 184 42 222 74 240 146', .6], ['M151 46 C 184 50 216 78 236 130', .5], ['M151 60 C 180 58 206 74 224 104', .4], ['M170 19 C 208 34 242 76 248 140', .55]];
    const feicao = `${P('M166 138.500 C 165.300 135 167 132.400 170.500 132 C 182 130.600 193 127 202 127.800 C 211 128.800 217 134 221.500 141 C 214 135.200 208 133 201 132.600 C 190 132 179 136.500 166 138.500 Z', c.cab2, .82)}
      ${L('M168 155.5 C 175 147.5 183 144.8 191 144.8 C 201 145 208.5 150 214 157.5', .9, .5)}
      <clipPath id="${k}e"><path d="M166 167 C 171 157.500 181 153 190 153 C 200 153 207 157 212 161.500 C 205.5 169 197.500 172.500 188 172.500 C 179 172.500 172 170 166 167 Z"/></clipPath>
      <g clip-path="url(#${k}e)"><rect x="160" y="146" width="58" height="32" fill="${c.olho}"/><circle cx="189" cy="159.800" r="9.200" fill="${c.iris}"/><circle cx="189" cy="159.800" r="9.200" fill="none" stroke="${c.l}" stroke-width=".9"/><circle cx="189" cy="159.800" r="3.700" fill="${c.pup}"/><circle cx="192" cy="156.800" r="1.600" fill="#fff"/><path d="M164 164 C 171 152 181 148 191 148 C 202 148 210 154 214 160 L214 164 C 206 157 199 154.500 190 154.500 C 181 154.500 173 158 164 168Z" fill="${c.l}" opacity=".18"/></g>
      ${L('M166 167 C 171 157.500 181 153 190 153 C 200 153 207 157 215 158.500', 1.9)}${L('M212 161.500 C 205.500 169 197.500 172.500 188 172.500 C 179 172.500 172 170 166 167', .9, .7)}${L('M209 157 L215 153.800 M204.500 154.800 L209.500 151 M199 153.500 L202.500 149.800', .9, .75)}
      ${L('M170 178 C 178 183 190 184 201 179', .7, .28)}
      ${L('M163.500 148 C 158 156 157.500 168 158.500 180 C 159 190 161 198 162.500 205', .9, .2)}
      ${L('M165 209 C 172.500 211 174 222 168.500 227 C 166 229 162.500 228.500 160.500 227', 1.15, .9)}${P('M154 229.600 C 156.500 225.600 163 225 166.500 227.600 C 163 230.600 157.500 231.400 154 229.600 Z', c.l, .62)}
      ${L('M155 242 C 155 248 155.600 252 156.400 257', .8, .35)}${L('M174 230 C 181 238 186 247 188 257', .9, .2)}`;
    return `${P('M98 317 C 100 344 96 362 85 373 C 70 384 44 388 14 394 L14 397 L286 397 L286 394 C 256 388 230 384 216 373 C 204 362 200 344 202 317 Z', `url(#${k}n)`)}
      ${ceEspelho(lado)}<path d="${rosto}" fill="${pele}"/><clipPath id="${k}r"><path d="${rosto}"/></clipPath><g clip-path="url(#${k}r)">${sombra(150, 332, 50, 24, .5)}${ceEspelho(sombra(206, 212, 36, 32) + sombra(226, 270, 26, 46, .8) + sombra(188, 150, 32, 22, .7) + sombra(230, 122, 24, 34, .7))}${sombra(150, 224, 24, 13, .8)}${sombra(150, 299, 26, 8, .8)}</g>
      ${L(rosto, 1.35)}${P(cabelo, `url(#${k}h)`, .92)}${L(cabelo, 1.1, .8, c.cab2)}${ceEspelho(fios.map(([d, o]) => L(d, .8, o, c.cab2)).join(''))}
      ${ceEspelho(feicao)}${L('M143.500 229.500 C 146 233.600 154 233.600 156.500 229.500', 1.1, .85)}${L('M142 217 C 145 221.500 155 221.500 158 217', .7, .25)}
      ${P('M117 275.500 C 128 268 138 262 144 261 C 147 260.700 148.600 263 150 263.400 C 151.400 263 153 260.700 156 261 C 162 262 172 268 183 275.500 C 172 288 162 293 150 293 C 138 293 128 288 117 275.500 Z', c.lab, .85)}
      ${L('M117 275.500 C 128 268 138 262 144 261 C 147 260.700 148.600 263 150 263.400 C 151.400 263 153 260.700 156 261 C 162 262 172 268 183 275.500', 1)}${L('M115.500 274.200 C 130 275.600 141 273.400 150 276.200 C 159 273.400 170 275.600 184.500 274.200', 1.35)}${L('M119 278 C 129 288 139 293 150 293 C 161 293 171 288 181 278', .95, .8)}${P('M136 284 C 144 288 156 288 164 284 C 158 290 142 290 136 284 Z', '#fff', .35)}
      ${L('M137 303 C 144 306.500 156 306.500 163 303', .9, .45)}
      ${linhas ? [96, 105, 114].map(y => L(`M108 ${y + 3} C 126 ${y - 3} 174 ${y - 3} 192 ${y + 3}`, 1, .6)).join('') + L('M146 128 C 144.500 134 145 140 146 145 M154 128 C 155.500 134 155 140 154 145', 1.1, .7) + ceEspelho(L('M217 158 L228 152 M218 163 L231 162 M216.500 168 L228 173', .9, .65) + L('M173.500 229 C 183 240 189 252 191 268', 1.2, .6)) : ''}`;
  }

  function perfil() {
    const frenteP = 'M190 55 C 212 64 226 86 229 110 C 230.500 121 230 129 231.500 137 C 232 145 227 149 227 156 C 231 171 241 190 250.500 205 C 255 212 253 219 247 220.500 C 241.500 222 236.500 223 234 227 C 232.500 233 233 239 235.500 245 C 239 248 242 252 240.500 256.500 C 239.500 260 237 261.500 234 262.500 C 238 264.500 240.500 268.500 239 273.500 C 237 278.500 231.500 280.500 230 285.500 C 229 291 233.500 297 234.500 305 C 235.500 318 228 328 215 330 C 203 331 191 327 178 325';
    const pescoco = 'C 168 332 166 346 169 360 C 172 374 180 386 192 395';
    const cab = 'M190 55 C 166 20 96 16 62 62 C 38 98 38 158 60 194 C 70 210 84 222 90 238 C 100 230 104 218 106 208 C 112 196 122 184 128 172 C 134 158 146 150 156 138 C 168 122 184 96 190 55 Z';
    return `${P(`${frenteP} ${pescoco} L 58 395 C 82 350 92 290 88 236 C 60 190 60 90 120 60 Z`, `url(#${k}b)`)}
      ${sombra(190, 214, 34, 28)}${sombra(140, 262, 30, 40, .9)}${sombra(176, 320, 50, 18, .9)}${sombra(172, 132, 26, 26, .7)}${sombra(214, 150, 22, 16, .7)}
      ${L(`${frenteP} ${pescoco}`, 1.4)}${L('M89 238 C 94 280 86 338 58 395', 1.2, .8)}${L('M120 226 C 121 250 124 270 132 284 C 146 306 172 320 200 327', 1, .5)}${L('M112 238 C 122 290 142 346 176 392', .9, .3)}
      <ellipse cx="44" cy="196" rx="25" ry="28" fill="url(#${k}h)" opacity=".92"/><ellipse cx="44" cy="196" rx="25" ry="28" fill="none" stroke="${c.cab2}" stroke-width="1.100" opacity=".8"/>${L('M28 180 C 44 172 62 184 62 204 M24 194 C 34 182 54 188 54 208 M30 212 C 34 202 44 204 46 214', .8, .6, c.cab2)}
      ${P(cab, `url(#${k}h)`, .92)}${L(cab, 1.1, .8, c.cab2)}${['M186 58 C 150 44 98 66 66 176', 'M188 66 C 156 62 106 96 72 192', 'M186 78 C 162 84 118 122 80 204', 'M180 98 C 160 112 126 150 90 216', 'M174 38 C 128 24 76 52 56 140'].map((d, i) => L(d, .8, .7 - i * .08, c.cab2)).join('')}
      ${P('M129 172 C 122 154 99 157 99 178 C 99 197 109 206 112 217 C 116 227 127 223 126 211 C 126 200 131 186 129 172 Z', pele)}${L('M129 172 C 122 154 99 157 99 178 C 99 197 109 206 112 217 C 116 227 127 223 126 211', 1.25)}${L('M122 172 C 116 162 105 166 106 179 C 107 190 113 196 116 206 M123 184 C 116 182 113 188 117 194', .85, .55)}
      ${P('M189 142 C 199 131 213 126 228 132.500 C 229 135 228 137 226 137.500 C 213 133.500 201 136 189 142 Z', c.cab2, .82)}
      ${L('M198 156.500 C 205 148.500 213 146.500 221 148.500', .9, .5)}
      ${P('M196 165.500 C 202 157 210 153 219.500 154.500 C 221.500 160 220.500 166 217 170.500 C 210 171.500 203 169.500 196 165.500 Z', c.olho)}<ellipse cx="217" cy="162" rx="3.200" ry="7.200" fill="${c.iris}"/><ellipse cx="218" cy="161.600" rx="1.700" ry="3.800" fill="${c.pup}"/>
      ${L('M195 165.500 C 202 157 210 153 220 154.500', 1.9)}${L('M220 154.500 C 222 160 221 166 217 170.500 C 210 171.500 203 169.500 196 165.500', .9, .75)}${L('M220 154.500 C 225 154.500 228 152.500 230.500 149.500 M215 153.600 C 219 152 221.500 150 223 147.500', 1, .8)}
      ${L('M235 222 C 227.500 221.500 225 212.500 230 207 C 233 204 237 205 239 208', 1.1, .85)}${P('M236.500 220 C 238.500 215.500 243.500 215 246 217.500 C 243.500 220 240 221 236.500 220 Z', c.l, .6)}
      ${P('M235.500 245 C 229 249 222 257 215.500 265 C 221 273 226 278 231.500 280.500 C 236 279.500 238 277 239 273.500 C 240.500 268.500 238 264.500 234 262.500 C 237 261.500 239.500 260 240.500 256.500 C 242 252 239 248 235.500 245 Z', c.lab, .85)}${L('M235.500 245 C 229 249 222 257 215.500 265 C 221 273 226 278 231.500 280.500', .9, .7)}${L('M213.500 266 C 221 263 228 262.600 234.500 262.500', 1.3)}
      ${L('M227 226 C 218 236 211 249 209 262', .9, .32)}
      ${linhas ? L('M192 158 L181 152 M191 164 L178 163 M193 170 L182 175', .9, .65) + L('M200 96 C 210 93 220 94 227 97 M202 108 C 211 105 221 105 228 108', 1, .6) : ''}`;
  }

  function corpo(costas) {
    const meio = 'M150 8 L163 8 C 163 22 165 30 178 35 C 196 40 214 43 221 58 C 228 76 229 102 235 128 C 241 152 249 178 256 206 C 258 214 262 224 262 232 C 262 240 254 244 250 238 C 247 230 246 220 244 210 C 234 184 224 158 216 132 C 209 114 205 98 203 82 C 203 104 194 124 191 146 C 189 160 193 174 199 190 C 207 210 208 236 204 264 C 200 302 194 334 190 384';
    const dentro = 'M168 384 C 167 336 161 284 151 238';
    const lado = `<path d="${meio} L 168 384 C 167 336 161 284 150 238 Z" fill="url(#${k}b)"/>${sombra(192, 150, 16, 40, .8)}${sombra(186, 270, 22, 60, .6)}${sombra(212, 80, 14, 34, .6)}${L(meio.replace('M150 8 L163 8', 'M163 8'), 1.35)}${L(dentro, 1.1, .8)}
      ${costas ? L('M170 60 C 184 66 190 84 184 100 C 180 108 172 108 168 104', .9, .35) + L('M152 230 C 164 240 186 238 197 222', 1.15, .6) + L('M156 190 C 158 193 159 196 159 199', 1, .5) + L('M160 262 C 172 268 188 266 199 258', .8, .22)
        : L('M158 40 C 170 43 186 44 200 47', .9, .4) + L('M191 148 C 188 156 186 160 180 166', .8, .25) + L('M196 196 C 186 212 172 226 156 236', .85, .35) + L('M172 128 C 174 144 172 160 170 176', .8, .22)}`;
    const roupa = costas ? P('M103 192 C 118 196 182 196 197 192 C 203 206 206 216 206 224 C 186 222 166 228 150 240 C 134 228 114 222 94 224 C 94 216 97 206 103 192 Z', c.roupa, .75) + P('M97 92 C 118 97 182 97 203 92 L202 104 C 182 108 118 108 98 104 Z', c.roupa, .75)
      : P('M102 194 C 118 202 182 202 198 194 C 201 200 203 206 204 212 C 186 216 164 226 150 243 C 136 226 114 216 96 212 C 97 206 99 200 102 194 Z', c.roupa, .8) + P('M97 82 C 112 70 136 72 150 86 C 164 72 188 70 203 82 C 203 94 201 102 199 110 C 186 118 162 116 150 106 C 138 116 114 118 101 110 C 99 102 97 94 97 82 Z', c.roupa, .8);
    return ceEspelho(lado) + roupa + (costas ? L('M150 36 C 151 90 149 140 150 188', 1, .4) + L('M150 200 C 149.500 212 150 226 150 238', 1.1, .6) : L('M150 116 L150 164', .8, .25) + L('M147.500 170 C 148.500 174 151.500 174 152.500 170', 1.1, .7) + L('M144 50 C 146 54 146 56 145 58 M156 50 C 154 54 154 56 155 58', .8, .3));
  }
}

/* Regiões anatômicas: [nome, x, y, raio x, raio y, par?]. "par" existe dos dois lados (D = direita do paciente). */
const CE_REG = {
  frente: [['Frontal', 150, 96, 62, 24], ['Glabela', 150, 137, 17, 15], ['Nariz', 150, 200, 17, 32], ['Lábio superior', 150, 260, 32, 11], ['Lábio inferior', 150, 286, 28, 9], ['Mento', 150, 324, 28, 21], ['Pescoço', 150, 374, 64, 20],
    ['Têmpora', 230, 124, 13, 22, 1], ['Supercílio', 193, 131, 25, 9, 1], ['Periorbicular', 223, 162, 13, 14, 1], ['Olheira', 188, 181, 22, 9, 1], ['Malar', 208, 202, 24, 15, 1], ['Bochecha', 204, 236, 17, 20, 1], ['Sulco nasogeniano', 180, 246, 9, 17, 1], ['Comissura', 186, 276, 8, 9, 1], ['Masseter', 222, 254, 11, 26, 1], ['Mandíbula', 198, 312, 20, 20, 1]],
  perfil: [['Frontal', 208, 94, 22, 26], ['Glabela', 226, 139, 9, 12], ['Supercílio', 205, 135, 14, 8], ['Têmpora', 172, 132, 22, 22], ['Periorbicular', 184, 164, 13, 14], ['Olheira', 210, 181, 14, 9], ['Malar', 184, 200, 26, 15], ['Nariz', 240, 196, 14, 26], ['Bochecha', 188, 236, 24, 21], ['Sulco nasogeniano', 220, 240, 8, 15], ['Lábio superior', 234, 250, 10, 10], ['Lábio inferior', 230, 272, 10, 9], ['Comissura', 213, 267, 7, 8], ['Mento', 220, 310, 17, 18], ['Mandíbula', 172, 306, 32, 13], ['Masseter', 140, 258, 18, 30], ['Papada', 188, 332, 22, 9], ['Pescoço', 132, 344, 42, 34]],
  corpoF: [['Colo', 150, 58, 46, 14], ['Abdome superior', 150, 138, 34, 22], ['Abdome inferior', 150, 184, 40, 20], ['Braço', 218, 96, 14, 40, 1], ['Antebraço', 238, 178, 13, 36, 1], ['Flanco', 190, 164, 12, 24, 1], ['Coxa anterior', 184, 292, 17, 58, 1], ['Coxa interna', 163, 290, 7, 50, 1], ['Culote', 204, 238, 9, 26, 1]],
  corpoC: [['Dorso superior', 150, 70, 46, 28], ['Dorso inferior', 150, 142, 34, 34], ['Braço', 218, 96, 14, 40, 1], ['Antebraço', 238, 178, 13, 36, 1], ['Flanco', 192, 164, 12, 24, 1], ['Glúteo', 176, 216, 25, 25, 1], ['Culote', 204, 244, 9, 24, 1], ['Coxa posterior', 180, 306, 20, 56, 1]],
};
const ceEhFoto = v => String(v || '').startsWith('p:');
/* Todas as regiões de uma vista, já com o lado no nome. */
function ceRegioes(v) {
  if (v === 'perfilD' || v === 'perfilE') { const e = v === 'perfilE'; return CE_REG.perfil.map(([n, x, y, rx, ry]) => ({ n: /Frontal|Glabela|Nariz|Lábio|Mento|Papada/.test(n) ? n : `${n} ${e ? 'E' : 'D'}`, x: e ? 300 - x : x, y, rx, ry })); }
  if (ceEhFoto(v)) return [];
  const costas = v === 'corpoC';
  return (CE_REG[v] || CE_REG.frente).flatMap(([n, x, y, rx, ry, par]) => par ? [{ n: `${n} ${costas ? 'D' : 'E'}`, x, y, rx, ry }, { n: `${n} ${costas ? 'E' : 'D'}`, x: 300 - x, y, rx, ry }] : [{ n, x, y, rx, ry }]);
}
function ceRegiao(v, x, y) { let m = '', d0 = 2.4; ceRegioes(v).forEach(r => { const d = ((x - r.x) / r.rx) ** 2 + ((y - r.y) / r.ry) ** 2; if (d < d0) { d0 = d; m = r.n; } }); return m; }
const CE_TODAS_REG = () => [...new Set([...CE_VISTAS.flatMap(([v]) => ceRegioes(v).map(r => r.n))])].sort((a, b) => a.localeCompare(b, 'pt-BR'));

const CE_CORES = ['#a5713a', '#3f72c4', '#2f8f62', '#a0497b', '#6a55b0', '#b4532f', '#2b8a92', '#77752c'];
const CE_UN = ['U', 'ml', 'mg', 'fio'];
const CE_PLANOS = ['Intradérmico', 'Subdérmico', 'Subcutâneo', 'Intramuscular', 'Supraperiosteal', 'Submucoso'];
const CE_TEC = ['Ponto único', 'Bolus', 'Microbolus', 'Retroinjeção linear', 'Leque', 'Trama', 'Agulha', 'Cânula'];
const ceCorMapa = pts => { const m = {}; let i = 0; pts.forEach(p => { const k = p.prod || ''; if (!(k in m)) m[k] = CE_CORES[i++ % CE_CORES.length]; }); return m; };
/* Pontos de um mapa com os valores padrão (mapas antigos: só x, y e unidades, com um produto por sessão). */
const cePts = fm => (fm?.pontos || []).map(p => { const v = p.v || 'frente'; return { ...p, id: p.id || uid(), v, u: p.u ?? '', un: p.un || 'U', prod: p.prod ?? fm.produto ?? '', lote: p.lote ?? fm.lote ?? '', reg: p.reg ?? ceRegiao(v, p.x, p.y) }; });
function ceTotais(pts) { const m = {}; pts.forEach(p => { const k = p.prod + '|' + p.un; (m[k] = m[k] || { prod: p.prod, un: p.un, total: 0, n: 0 }).total += num(p.u); m[k].n++; }); return Object.values(m).map(t => ({ ...t, total: +t.total.toFixed(3) })); }
function cePorRegiao(pts) { const m = {}; pts.forEach(p => { (m[p.reg || 'Sem região'] = m[p.reg || 'Sem região'] || []).push(p); }); return Object.entries(m).map(([reg, l]) => ({ reg, tot: ceTotais(l) })).sort((a, b) => a.reg.localeCompare(b.reg, 'pt-BR')); }
const ceQt = (v, un) => `${numBR(v)} ${un === 'fio' ? (num(v) === 1 ? 'fio' : 'fios') : un}`;
const ceTotTxt = pts => ceTotais(pts).map(t => ceQt(t.total, t.un)).join(' + ') || 'sem pontos';

const Face = {
  /* Desenho completo de uma vista com os pontos. */
  svg(pts, v = 'frente', { cores = ceCorMapa(pts), pal = CE_TELA, sel = '', nomes = false, vb = CE_CAIXA, attrs = 'class="ce-svg"' } = {}) {
    return `<svg ${attrs} viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mapa de aplicação">${this.fundo(v, pal)}<g data-nomes>${nomes ? this.nomes(v, pal) : ''}</g><g data-pts>${this.marcas(pts, v, cores, sel, vb)}</g></svg>`;
  },
  fundo: (v, pal = CE_TELA) => ceEhFoto(v) ? `<rect x="${CE_CAIXA[0]}" y="${CE_CAIXA[1]}" width="${CE_CAIXA[2]}" height="${CE_CAIXA[3]}" fill="#1c1712"/><text x="150" y="200" text-anchor="middle" fill="#a8978f" font-size="11" data-cemsg>Carregando a foto...</text><image data-ceft="${esc(v.slice(2))}" x="${CE_CAIXA[0]}" y="${CE_CAIXA[1]}" width="${CE_CAIXA[2]}" height="${CE_CAIXA[3]}" preserveAspectRatio="xMidYMid meet"/>` : ceArte(v, pal),
  marcas(pts, v, cores, sel, vb = CE_CAIXA) {
    const r = 8.4 * Math.sqrt(vb[2] / CE_CAIXA[2]);
    return pts.filter(p => p.v === v).map(p => { const t = p.u === '' ? '?' : numBR(p.u), on = p.id === sel; return `<g class="pt" data-id="${esc(p.id)}">${on ? `<circle cx="${p.x}" cy="${p.y}" r="${r * 1.55}" fill="${cores[p.prod]}" opacity=".22"/><circle cx="${p.x}" cy="${p.y}" r="${r * 1.55}" fill="none" stroke="${cores[p.prod]}" stroke-width="${r * .12}"/>` : ''}<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${cores[p.prod]}" stroke="#fff" stroke-width="${r * .17}"/><text x="${p.x}" y="${p.y + r * .37}" text-anchor="middle" font-family="-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-size="${r * (t.length > 3 ? .78 : 1.02)}" font-weight="700" fill="#fff" style="pointer-events:none">${esc(t)}</text></g>`; }).join('');
  },
  /* Nomes das regiões com linhas de chamada, no estilo de prancha de anatomia. */
  nomes(v, pal = CE_TELA) {
    if (ceEhFoto(v)) return '';
    let rs = ceRegioes(v), esq, dir;
    if (v.startsWith('perfil')) { const m = [...rs].sort((a, b) => a.y - b.y); const f = v === 'perfilD' ? 1 : -1; const cx = v === 'perfilD' ? 205 : 95; dir = m.filter(r => (r.x - cx) * f > 0); esq = m.filter(r => (r.x - cx) * f <= 0); if (f < 0) [esq, dir] = [dir, esq]; }
    else { const vistos = {}; esq = []; dir = []; const un = [...rs].sort((a, b) => a.y - b.y); let k = 0; un.forEach(r => { const b = r.n.replace(/ [DE]$/, ''); if (vistos[b]) return; vistos[b] = 1; const lado = k++ % 2 ? 1 : -1; const par = un.find(o => o.n.replace(/ [DE]$/, '') === b && Math.sign(o.x - 150) === lado) || r; (lado < 0 ? esq : dir).push({ ...par, n: b }); }); }
    const col = (l, x, anc) => { const ys = l.map(r => r.y); for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + 12.5); const sobra = ys.length ? ys[ys.length - 1] - 388 : 0; if (sobra > 0) for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], 388 - (ys.length - 1 - i) * 12.5); return l.map((r, i) => { const w = r.n.length * 4.7 + 4, xi = anc === 'start' ? x + w : x - w; return `<path d="M${xi} ${ys[i]} L${r.x} ${r.y}" stroke="${pal.txt}" stroke-width=".6" opacity=".55" fill="none"/><circle cx="${r.x}" cy="${r.y}" r="1.500" fill="${pal.txt}"/><text x="${x}" y="${ys[i] + 2.6}" text-anchor="${anc}" font-size="8" font-weight="600" fill="${pal.txt}" font-family="-apple-system,Segoe UI,Roboto,Arial,sans-serif">${esc(r.n)}</text>`; }).join(''); };
    return `<g style="pointer-events:none">${col(esq, -39, 'start')}${col(dir, 339, 'end')}</g>`;
  },
  lados: v => ceEhFoto(v) || v.startsWith('perfil') ? '' : v === 'corpoC' ? ['E', 'D'] : ['D', 'E'],
  /* Preenche as fotos usadas como base (coleção de fotos não fica na memória). */
  async fotos(raiz) {
    const els = $$('[data-ceft]', raiz); if (!els.length) return;
    const ids = [...new Set(els.map(e => e.dataset.ceft))];
    for (const id of ids) {
      const f = await DB.req(DB.db.transaction('photos').objectStore('photos').get(id));
      els.filter(e => e.dataset.ceft === id).forEach(e => { const m = e.parentNode.querySelector('[data-cemsg]'); if (f) { e.setAttribute('href', f.img); m?.remove(); } else if (m) m.textContent = 'Esta foto foi excluída'; });
    }
  },
  rascKey: pid => 'ce_rascunho_' + pid,
  rasc(pid) { try { return JSON.parse(localStorage.getItem(this.rascKey(pid)) || 'null'); } catch { return null; } },
  async descartar(pid) { const n = this.rasc(pid)?.pontos?.length || 0; if (n && !(await UI.confirm(`Apagar o mapa que você começou, com ${Op.pl(n, 'ponto marcado', 'pontos marcados')}? Não dá para recuperar.`, { danger: true, ok: 'Apagar' }))) return; localStorage.removeItem(this.rascKey(pid)); refresh(); },
  // há um mapa começado e não salvo: abrir outro apagaria os pontos dele
  outroRasc(pid, segue) {
    const r = this.rasc(pid), n = r?.pontos?.length || 0; if (!n) return false;
    UI.modal({ title: 'Há um mapa que não foi salvo', size: 'sm', body: `<p style="margin:0" data-tem-rasc>Você marcou ${Op.pl(n, 'ponto', 'pontos')}${r.quando ? ' em ' + Pront.fmtHora(r.quando) : ''}: ${esc(ceTotTxt(cePts(r)))}. Só cabe um mapa começado por paciente.</p>`, actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Apagar e abrir o outro', cls: 'danger', onClick: () => { localStorage.removeItem(this.rascKey(pid)); setTimeout(segue); } }, { label: 'Continuar o que comecei', cls: 'primary', onClick: () => { setTimeout(() => this.continuar(pid)); } }] }); return true;
  },
  continuar(pid) {
    const r = this.rasc(pid), o = r?.id && DB.get('facemaps', r.id); if (!r) return;
    if (o?.anulado) { ['id', 'baixas', 'historico', 'anulado', 'trancado', 'trancadoEm', 'trancadoPor', 'criadoEm', 'criadoPor', 'motivo'].forEach(k => delete r[k]); UI.toast('O mapa original foi anulado. Isto vai virar um mapa novo.'); return this.edit(pid, null, r); }
    if (o && Tranca.sim(o)) return this.corrigir(o.id, r);
    this.edit(pid, o ? o.id : null, r);
  },
  baixasDe(fm) { return fm.baixas || (fm.id ? DB.all('stockMoves').filter(m => m.ref === fm.id && m.tipo === 'saida' && !m.devolvido).map(m => ({ produtoId: m.produtoId, lote: m.lote, qtd: m.qtd, data: m.data, antiga: true })) : []); },
  nomeBaixa: b => b.nome || DB.get('products', b.produtoId)?.nome || 'Produto excluído', // o nome do dia vale mais que o de hoje
  baixasTxt: l => l.map(b => `${Face.nomeBaixa(b)} (${numBR(b.qtd)}${b.lote ? ', lote ' + b.lote : ''})`).join('; '),
  semLote: fm => [...new Set(cePts(fm).filter(x => x.prod && !String(x.lote).trim()).map(x => x.prod))],

  /* ---- conferência antes de salvar: serve para achar erro de digitação, não para dizer a dose ---- */
  // acima disto o app pede para conferir: [por ponto, por região, total]. No corpo os volumes são maiores
  CONFERE: { U: [10, 30, 100], ml: [1, 2, 10], mg: [50, 100, 300], fio: [5, 20, 40] },
  CONFERE_CORPO: { U: [10, 50, 200], ml: [5, 30, 60], mg: [100, 300, 600], fio: [10, 40, 60] },
  prodDe: x => (x.prodId && DB.get('products', x.prodId)) || DB.all('products').find(z => x.prod && norm(z.nome) === norm(x.prod)) || null,
  // quanto vale, na medida do mapa, uma unidade do estoque: 1 seringa de "1ml" = 1 ml; 1 frasco de "100U" = 100 U. Sem saber, null
  rende(pr, un) {
    const u = norm(pr?.unidade || '').trim(), a = { U: /^u(i|\b|$)/, ml: /^ml/, mg: /^mg/, fio: /^(fios?|unidades?)$/ }[un]; if (!pr || !a) return null; if (a.test(u)) return 1;
    const m = pr.nome.match(new RegExp('(\\d+(?:[.,]\\d+)?)\\s*' + { U: 'ui?', ml: 'ml', mg: 'mg', fio: 'fios?' }[un] + '(?![a-z])', 'i')), n = m ? +m[1].replace(',', '.') : 0; return n > 0 ? n : null;
  },
  validadeDe(pr, lote) { const nl = v => String(v || '').trim().toLowerCase(), k = nl(lote); if (!pr || !k) return ''; return (pr.lotes || []).filter(l => nl(l.lote) === k && l.validade).map(l => l.validade).sort().pop() || DB.all('stockMoves').filter(m => m.produtoId === pr.id && nl(m.lote) === k && m.validade).map(m => m.validade).sort().pop() || ''; },
  // saldo: só vale comparar com o estoque de hoje quando o mapa é de agora
  confereMapa(pts, data, { pid = '', saldo = false } = {}) {
    const av = [], neuro = pid && pts.some(x => x.un === 'U') && anamRisco(pac(pid)).neuromuscular, N = n => `<b>${esc(n || 'Produto não informado')}</b>`, com = pts.filter(x => num(x.u) > 0), corpo = x => /^corpo/.test(x.v), g = {}, vez = x => /dysport|abobot|azzalure/i.test(x.prod) ? 3 : 1;
    com.forEach(x => { const k = x.prod + '|' + x.un + '|' + corpo(x), t = g[k] = g[k] || { x, max: 0, reg: {}, tot: 0 }; const u = num(x.u); t.tot += u; const r = x.reg || 'Sem região'; t.reg[r] = (t.reg[r] || 0) + u; if (u > t.max) { t.max = u; t.onde = r; } });
    Object.values(g).forEach(({ x, max, onde, reg, tot }) => {
      const l = (corpo(x) ? this.CONFERE_CORPO : this.CONFERE)[x.un]; if (!l) return; const f = vez(x), q = v => ceQt(+v.toFixed(3), x.un), diz = [];
      if (max > l[0] * f) diz.push(`${q(max)} em um ponto só (${esc(onde)})`); const rs = Object.entries(reg).filter(([, v]) => v > l[1] * f && !(max > l[0] * f && v === max)); if (rs.length) diz.push(rs.map(([r, v]) => `${q(v)} em ${esc(r)}`).join(', ')); if (tot > l[2] * f) diz.push(`${q(tot)} no total`);
      if (diz.length) av.push(`${N(x.prod)}: ${diz.join('; ')}. É mais do que o comum. Confira a quantidade e a medida.`);
    });
    if (neuro?.v === 'S') av.unshift(`<b>A ficha registra doença neuromuscular${neuro.d ? ' (' + esc(neuro.d) + ')' : ''}.</b> É contraindicação da toxina botulínica.`);
    const lts = {}; pts.filter(x => x.prod && String(x.lote || '').trim()).forEach(x => { lts[x.prod + '|' + x.lote.trim().toLowerCase()] = x; });
    Object.values(lts).forEach(x => { const v = this.validadeDe(this.prodDe(x), x.lote); if (v && v < data) av.push(`${N(x.prod)}: o lote <b>${esc(x.lote.trim())}</b> venceu em <b>${fmtDate(v)}</b>.`); });
    if (saldo) {
      const nl = v => String(v || '').trim().toLowerCase(), ja = Pront.saiuNoDia(pid, data), s = {}; com.forEach(x => { const pr = this.prodDe(x), c = this.rende(pr, x.un); if (!c) return; const z = s[pr.id] = s[pr.id] || { pr, un: x.un, c, q: 0, lt: {} }; z.q += num(x.u) / c; const k = nl(x.lote); if (k) (z.lt[k] = z.lt[k] || { n: x.lote, q: 0 }).q += num(x.u) / c; });
      Object.values(s).forEach(({ pr, un, c, q, lt }) => {
        const saiu = f => sum(ja.filter(m => m.produtoId === pr.id && f(m)), 'qtd'), tem = Math.max(0, Stock.saldo(pr) + saiu(() => true)), fala = (v, h, de) => av.push(`<b>${esc(pr.nome)}</b>: o mapa usa ${ceQt(+(v * c).toFixed(3), un)} e ${de} só ${h > 0 ? `${esc(Op.qt(+h.toFixed(3), pr.unidade || ''))}${norm(pr.unidade || '').startsWith(norm(un)) ? '' : ` (${ceQt(+(h * c).toFixed(3), un)})`}` : 'zero'} no estoque.`);
        if (q > tem + 1e-6) return fala(q, tem, 'há'); Object.entries(lt).forEach(([k, x]) => { const l = (pr.lotes || []).filter(z => nl(z.lote) === k); if (!l.length) return; const h = sum(l, 'qtd') + saiu(m => nl(m.lote) === k); if (x.q > h + 1e-6) fala(x.q, h, `o lote ${esc(x.n)} tem`); });
      });
    }
    return av;
  },
  // o que vai ficar trancado, para ler antes de confirmar
  resumoHTML(pts, bx, ja) {
    const lt = n => [...new Set(pts.filter(x => x.prod === n).map(x => String(x.lote || '').trim() || 'não informado'))].join(', ');
    return `<div class="ce-resumo" data-resumo>${ceTotais(pts).map(t => `<div><b>${esc(t.prod || 'Produto não informado')}: ${ceQt(t.total, t.un)}</b><span>${Op.pl(t.n, 'ponto', 'pontos')} · lote ${esc(lt(t.prod))}</span><span>${cePorRegiao(pts.filter(x => x.prod === t.prod && x.un === t.un)).map(g => `${esc(g.reg)} ${g.tot.map(x => ceQt(x.total, x.un)).join(' + ')}`).join(' · ')}</span></div>`).join('')}<div><span>${bx.length ? `<b>Sai do estoque agora:</b> ${esc(this.baixasTxt(bx.map(b => ({ produtoId: b.id, qtd: b.qtd, lote: b.lote }))))}.` : ja.length ? `<b>Já saiu do estoque neste dia:</b> ${esc(Pront.saiuTxt(ja))}.` : '<b>Nada sai do estoque agora.</b> Você pode voltar e preencher a baixa, ou baixar depois, pela evolução.'}</span></div></div>`;
  },
  // de que tipo é um produto, um termo ou um modelo, para não misturar o que foi aplicado de um com o do outro
  classe(t) { t = norm(t); return /toxin|botul|botox|dysport|xeomin|nabota|prosigne/.test(t) ? 'toxina' : /bioestim|colageno|sculptra|radiesse|ellanse|elleva|polilat|hidroxiapat|policaprol/.test(t) ? 'bio' : /hialur|preench|skinbooster|rinomodela|juvederm|restylane|belotero|olheira/.test(t) ? 'preench' : /\bfios?\b|\bpdo\b/.test(t) ? 'fios' : /enzima|intraderm|lipol|papada|deoxicol/.test(t) ? 'enzima' : /peeling|microagulh/.test(t) ? 'pele' : ''; },
  // só os pontos daquele tipo. Sem saber o tipo de nada, valem todos; com tipos misturados e sem saber qual, nenhum
  pontosDe(pts, cl) {
    const c = x => { const p = this.prodDe(x); return this.classe(p?.categoria) || this.classe(p?.nome || x.prod) || (x.un === 'U' ? 'toxina' : x.un === 'fio' ? 'fios' : ''); }, tem = [...new Set(pts.map(c))]; if (!cl) return tem.length < 2 ? pts : [];
    const l = pts.filter(x => c(x) === cl); return l.length ? l : tem.every(x => !x) ? pts : [];
  },
  // baixa ligada ao mapa: guarda também de que lotes saiu, para poder devolver
  baixar(pid, prodId, qtd, lote, ref, data) {
    const lotes = () => Object.fromEntries((DB.get('products', prodId).lotes || []).map(l => [(l.lote || '') + '|' + (l.validade || ''), l.qtd])), antes = lotes(), ja = new Set(Stock.usadoEm(ref).map(x => x.id));
    Stock.saida(prodId, { qtd, lote, pacienteId: pid, motivo: 'Aplicação (mapa facial)', ref, data });
    const dep = lotes(), partes = [...new Set([...Object.keys(antes), ...Object.keys(dep)])].map(k => { const [l, v] = k.split('|'); return { lote: l, validade: v, qtd: +((antes[k] || 0) - (dep[k] || 0)).toFixed(3) }; }).filter(z => z.qtd > 0);
    return { produtoId: prodId, nome: DB.get('products', prodId).nome, qtd, lote: lote || partes.map(z => z.lote).filter(Boolean).join(', '), data, partes, movs: Stock.usadoEm(ref).filter(x => x.produtoId === prodId && !ja.has(x.id)).map(x => x.id) };
  },
  // a evolução baixa o que o mapa anotou e não tinha saído: a saída fica no mapa, uma vez só
  // mapa excluído ou anulado: sem saída de estoque de pé, a evolução deixa de citar o produto. Com a saída mantida, o produto foi usado: fica, e o app avisa
  sumiu(fm, como, tira, motivo = '') {
    if (tira) return this.refletir(fm, motivo, como); const r = DB.all('records').find(r => !r.anulado && r.pacienteId === fm.pacienteId && (r.produtos || []).some(x => x.doMapa === fm.id)); if (!r) return;
    setTimeout(() => Agenda.barra(`A evolução de ${fmtDate(r.data)} continua citando o produto do mapa ${como}, porque a saída do estoque foi mantida.`, [{ l: 'Abrir evolução', fn: () => App.editRecord(r.pacienteId, r.id) }], 15000), 500);
  },
  /* O que o mapa diz que foi aplicado contra o que saiu do estoque, por produto e lote. antes: o mapa antes da mudança (só confere o que mudou); sem ele, confere tudo.
     Devolve só o que não bate: { p, de, para (lote: quantidade), bx: baixas deste mapa, soltas: saídas do mesmo produto pela evolução ou pelo horário }.
     Seringa e afins não passam de um paciente a outro: o que sobrou conta como usado, e dose maior pede mais uma inteira. */
  acerto(fm, antes, pid, data, pula = []) {
    const nl = v => String(v || '').trim().toLowerCase(), r3 = v => +(+v).toFixed(3), perto = (a, b) => Math.abs((a || 0) - (b || 0)) < .0011, pts = cePts(fm).filter(x => num(x.u) > 0), pa = antes ? cePts(antes).filter(x => num(x.u) > 0) : null, baixas = this.baixasDe(fm);
    const doDia = DB.all('appointments').filter(a => a.pacienteId === pid && a.data === data && !['Faltou', 'Cancelado'].includes(a.status)), feito = doDia.length > 0 && doDia.every(a => a.status === 'Atendido'), // com horário ainda aberto, quem baixa é o Finalizar dele
      dia = Pront.saiuNoDia(pid, data).filter(x => x.ref !== fm.id && !DB.get('facemaps', x.ref)), out = [];
    for (const i of new Set([...pts, ...(pa || [])].map(x => this.prodDe(x)?.id).filter(Boolean))) {
      const p = DB.get('products', i), de1 = l => l.filter(x => this.prodDe(x)?.id === i), eh0 = de1(pts), era0 = pa ? de1(pa) : [], uns = new Set([...eh0, ...era0].map(x => x.un)); if (pula.includes(i) || uns.size !== 1) continue;
      const un = [...uns][0], c = norm(un) === norm(p.unidade) ? 1 : this.rende(p, un), exato = un === 'U' || !!{ ml: /^ml/, mg: /^mg/, fio: /^(fios?|unidades?)$/ }[un]?.test(norm(p.unidade || '').trim()), nome = {}, soma = (l, q, k) => { const g = {}; l.forEach(x => { const t = nl(k(x)); if (t && !nome[t]) nome[t] = String(k(x)).trim(); g[t] = r3((g[t] || 0) + q(x)); }); return g; };
      const lt = x => x.lote; let eh = soma(eh0, x => num(x.u) / (c || 1), lt), era = soma(era0, x => num(x.u) / (c || 1), lt); const igual = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => perto(a[k], b[k])); if (pa && igual(eh, era) || !c && eh0.length) continue;
      const bx = baixas.filter(b => b.produtoId === i), soltas = dia.filter(x => x.produtoId === i); if (bx.some(b => !b.partes) || !bx.length && !soltas.length && !feito) continue;
      const dito = b => b.lote && !b.lote.includes(',') && !b.partes.some(y => nl(y.lote) === nl(b.lote)) ? [{ lote: b.lote, qtd: b.qtd }] : b.partes; // lote escrito à mão, que não está no cadastro: vale o que a pessoa escreveu
      let de = soma([...bx.flatMap(dito), ...soltas], x => +x.qtd, lt);
      const tem = new Set((p.lotes || []).map(x => nl(x.lote))), jaEra = new Set(Object.keys(era)); [eh, era].forEach(g => Object.keys(g).forEach(k => { if (k && jaEra.has(k) && !tem.has(k) && !(k in de)) { g[''] = r3((g[''] || 0) + g[k]); delete g[k]; } })); // lote que não existe no estoque: não há de onde baixar, vale o que saiu. Se acabou de ser escrito, pergunta: pode ser erro de digitação
      if ('' in eh) { // ponto sem lote: é o do lote que saiu; se saiu de vários, vale só a quantidade
        const v = eh[''], ls = Object.keys(de).filter(k => k); delete eh['']; const alvo = ls.length === 1 ? ls[0] : ''; if (!alvo && !Object.keys(eh).length) { de = { '': r3(sum(Object.values(de))) }; era = { '': r3(sum(Object.values(era))) }; } eh[alvo] = r3((eh[alvo] || 0) + v);
      }
      const para = {}; Object.entries(eh).forEach(([k, q]) => { const d = de[k] || 0, e = era[k] ?? era[''] ?? 0, int = v => Math.ceil(v - 1e-6); para[k] = r3(exato ? (e && d && !perto(d, e) ? Math.max(d, q) : q) : d && perto(d, e) ? q : d && perto(d, int(e)) ? int(q) : Math.max(d, int(q))); });
      if (!igual(de, para)) out.push({ p, de, para, nome, bx, soltas });
    } return out;
  },
  acertoLinha(z, g) { const l = Object.entries(g).filter(([, q]) => q > 0); return l.length ? l.map(([k, q]) => `${esc(Op.qt(q, z.p.unidade || ''))}${k ? ` do lote ${esc(z.nome[k] || k)}` : ''}`).join(' e ') : 'nada'; },
  acertoPergunta(l, data) {
    const av = Stock.conferir(l.flatMap(z => Object.entries(z.para).map(([k, q]) => ({ produtoId: z.p.id, qtd: Math.max(0, +(q - (z.de[k] || 0)).toFixed(3)), lote: z.nome[k] || k }))), data);
    return UI.confirm(`O que saiu do estoque não é o que está no mapa:<div style="margin:10px 0" data-acerto>${l.map(z => `<div style="margin-bottom:8px"><b>${esc(z.p.nome)}</b><br>Saiu: ${this.acertoLinha(z, z.de)}<br>Pelo mapa: <b>${this.acertoLinha(z, z.para)}</b></div>`).join('')}</div>Acertar o estoque pelo mapa?${av.length ? `<br><br>${av.join('<br>')}` : ''}`, { title: 'Acertar o estoque?', ok: 'Acertar o estoque', cancel: 'Só no mapa' });
  },
  // devolve o que tinha saído e baixa o que o mapa pede. Muda obj.baixas e devolve o que fica no histórico
  acertar(obj, l, pid, data) {
    return l.map(z => {
      const chave = z.bx.map(b => JSON.stringify(b)); z.bx.forEach(b => this.devolver(b, obj.id)); if (z.soltas.length) Stock.devolver('', 'Acerto pelo mapa facial', z.soltas);
      const nb = Object.entries(z.para).filter(([, q]) => q > 0).map(([k, q]) => this.baixar(pid, z.p.id, q, z.nome[k] || k, obj.id, data)); obj.baixas = [...(obj.baixas || []).filter(b => !chave.includes(JSON.stringify(b))), ...nb];
      return { campo: 'Saiu do estoque', de: `${z.p.nome}: ${this.acertoLinha(z, z.de)}`, para: this.acertoLinha(z, z.para) };
    });
  },
  // o produto que estava solto na evolução do dia passa a ser o do mapa: não aparece duas vezes, e acompanha o mapa daqui em diante
  absorve(fm, l) {
    if (DB.all('records').some(r => !r.anulado && (r.produtos || []).some(x => x.doMapa === fm.id))) return; const novos = Pront.mapaProds(fm), ids = [...l.map(z => z.p.id), ...novos.map(x => x.produtoId).filter(Boolean)], solto = r => (r.produtos || []).some(x => !x.doMapa && ids.includes(x.produtoId));
    const rs = DB.all('records').filter(r => r.pacienteId === fm.pacienteId && r.data === fm.data && !r.anulado), at = rs.filter(r => DB.get('appointments', r.agendamentoId)?.status === 'Atendido'), r0 = rs.find(solto) || (at.length === 1 && DB.all('appointments').filter(a => a.pacienteId === fm.pacienteId && a.data === fm.data && a.status === 'Atendido').length === 1 ? at[0] : null); // dois atendimentos no dia: não dá para saber de qual é
    if (!r0) return;
    if (Pront.fechado(r0)) return setTimeout(() => Agenda.barra(`A evolução de ${fmtDate(r0.data)} já está fechada e continua com os produtos de antes do mapa.`, [{ l: 'Fazer adendo', fn: () => Pront.adendo(r0.id) }], 15000), 700);
    const r = clone(r0); r.produtos = [...(r.produtos || []).filter(x => x.doMapa || !ids.includes(x.produtoId)), ...novos]; Pront.log(r, 'Produtos atualizados pelo mapa facial', Pront.difere(r0, r)); DB.put('records', r);
  },
  // confere de novo um mapa já salvo, a pedido
  async conciliar(id) {
    const fm = DB.get('facemaps', id); if (!fm || fm.anulado) return; const l = this.acerto(fm, null, fm.pacienteId, fm.data); if (!l.length) return this.refletir(fm);
    if (!(await this.acertoPergunta(l, fm.data))) return; const g = clone(DB.get('facemaps', id)), mud = this.acertar(g, l, g.pacienteId, g.data); Pront.log(g, 'Estoque acertado pelo mapa', mud); DB.put('facemaps', g); this.absorve(g, l); this.refletir(g); UI.toast('Estoque acertado'); refresh();
  },
  baixarMapa(id, l) {
    const at = DB.get('facemaps', id); if (!at || !l.length) return; const ja = clone(this.baixasDe(at)), saiu = l.map(b => this.baixar(at.pacienteId, b.produtoId, b.qtd, b.lote, id, at.data)), fm = clone(DB.get('facemaps', id)); fm.baixas = [...ja, ...saiu];
    Pront.log(fm, 'Estoque baixado pela evolução', [{ campo: 'Saiu do estoque', de: '', para: this.baixasTxt(saiu) }]); DB.put('facemaps', fm);
  },
  // produto, lote ou quantidade mudou no mapa: a evolução do dia ainda sem assinatura acompanha. A assinada não muda
  // sumiu: 'excluído' ou 'anulado'. O que veio do mapa sai da evolução aberta
  refletir(fm, motivo, sumiu = '') {
    const doMapa = r => (r.produtos || []).filter(x => x.doMapa === fm.id), novos = sumiu ? [] : Pront.mapaProds(fm), k = l => JSON.stringify(l.map(x => [x.nome, x.lote || '', +x.qtd, x.un || '']).sort()), l = DB.all('records').filter(r => r.pacienteId === fm.pacienteId && !r.anulado && doMapa(r).length && k(doMapa(r)) !== k(novos)); if (!l.length) return;
    const ass = l.filter(r => Pront.trancado(r)), ab = l.filter(r => !Pront.trancado(r));
    ab.forEach(r0 => { const r = clone(r0); r.produtos = [...(r.produtos || []).filter(x => x.doMapa !== fm.id), ...novos]; const ch = Pront.difere(r0, r); Pront.log(r, Pront.fechado(r0) ? 'Registro corrigido' : sumiu ? `Mapa facial ${sumiu}: produto retirado` : 'Produtos atualizados pelo mapa facial', ch, Pront.fechado(r0) ? { motivo: `Mapa facial ${sumiu || 'corrigido'}` + (motivo ? ': ' + motivo : '') } : {}); DB.put('records', r); });
    if (ab.length) setTimeout(() => sumiu ? Agenda.barra(`O produto do mapa ${sumiu} saiu da evolução de ${fmtDate(ab[0].data)}. Confira se o texto dela ainda está certo.`, [{ l: 'Abrir evolução', fn: () => App.editRecord(ab[0].pacienteId, ab[0].id) }], 15000) : UI.toast('A evolução deste dia, ainda sem assinatura, foi atualizada com o mapa. Confira o texto dela.'), 400);
    if (ass.length) setTimeout(() => Agenda.barra(`A evolução de ${fmtDate(ass[0].data)} já está assinada e ${sumiu ? `ainda cita o que veio do mapa ${sumiu}` : 'continua com os dados de antes do mapa'}.`, [{ l: 'Fazer adendo', fn: () => Pront.adendo(ass[0].id) }], 15000), 700);
  },

  /* ---- tranca, correção e anulação (regras em Tranca, 16-prontuario) ---- */
  leve: fm => ({ data: fm.data, diluicao: fm.diluicao || '', regiao: fm.regiao || '', obs: fm.obs || '', fotos: [...(fm.fotos || [])], pontos: clone(cePts(fm)) }),
  // o que mudou entre duas versões do mapa, em palavras
  difere(a, b) {
    const out = [], poe = (campo, de, para) => { if (de !== para) out.push({ campo, de, para }); }, pa = cePts(a), pb = cePts(b), k = x => JSON.stringify([x.v, x.x, x.y, String(x.u), x.un, x.prod, x.lote, x.plano || '', x.tec || '', x.reg]);
    poe('Data', fmtDate(a.data), fmtDate(b.data)); poe('Diluição', a.diluicao || '', b.diluicao || '');
    const resta = [...pb], sairam = pa.filter(x => { const i = resta.findIndex(y => k(y) === k(x)); if (i >= 0) resta.splice(i, 1); return i < 0; }), mud = sairam.filter(x => resta.some(y => y.id === x.id)).length, inc = resta.length - mud, ret = sairam.length - mud;
    if (mud || inc || ret) out.push({ campo: 'Pontos', de: `${pa.length}`, para: `${pb.length}: ${[inc && `${inc} incluído${inc > 1 ? 's' : ''}`, ret && `${ret} retirado${ret > 1 ? 's' : ''}`, mud && `${mud} alterado${mud > 1 ? 's' : ''}`].filter(Boolean).join(', ')}` });
    const tot = l => ceTotais(l).map(t => `${t.prod || 'Produto não informado'} ${ceQt(t.total, t.un)}`).join('; '), regs = l => cePorRegiao(l).map(g => `${g.reg} ${g.tot.map(x => ceQt(x.total, x.un)).join(' + ')}`).join('; '), lts = l => [...new Set(l.filter(x => x.prod || x.lote).map(x => `${x.prod || 'Produto'}: ${x.lote || 'sem lote'}`))].sort().join('; '), tec = l => [...new Set(l.map(x => [x.plano, x.tec].filter(Boolean).join(' ')).filter(Boolean))].sort().join('; ');
    poe('Total aplicado', tot(pa), tot(pb)); poe('Por região', regs(pa), regs(pb)); poe('Lotes', lts(pa), lts(pb)); poe('Plano e técnica', tec(pa), tec(pb));
    poe('Resumo da região', a.regiao || '', b.regiao || ''); poe('Observações', a.obs || '', b.obs || ''); poe('Fotos de base', String((a.fotos || []).length), String((b.fotos || []).length)); return out;
  },
  // ponto a ponto, para o papel: o que era e o que ficou, com região, produto, quantidade, unidade e lote
  pontosMudados(a, b) {
    const pa = cePts(a), pb = cePts(b), txt = x => [x.prod || 'Produto não informado', x.u === '' ? 'sem quantidade' : ceQt(x.u, x.un), 'lote ' + (x.lote || 'não informado'), x.plano, x.tec].filter(Boolean).join(' · '), vis = v => ceEhFoto(v) ? 'foto' : (CE_VISTAS.find(z => z[0] === v) || [])[1] || v, on = x => `${x.reg || 'Sem região'} (${vis(x.v)})`, k = x => JSON.stringify([x.v, x.x, x.y, on(x), txt(x)]);
    const resta = [...pb], sai = pa.filter(x => { const i = resta.findIndex(y => k(y) === k(x)); if (i >= 0) resta.splice(i, 1); return i < 0; }), out = [];
    sai.forEach(x => { let i = x.id ? resta.findIndex(y => y.id === x.id) : -1; if (i < 0) i = resta.findIndex(y => y.v === x.v && y.x === x.x && y.y === x.y); const y = i >= 0 ? resta.splice(i, 1)[0] : null; out.push({ reg: y && on(y) !== on(x) ? `${on(x)} → ${on(y)}` : on(x), de: txt(x), para: !y ? 'ponto retirado' : txt(y) + (y.x !== x.x || y.y !== x.y || y.v !== x.v ? ' (mudou de lugar no desenho)' : '') }); });
    resta.forEach(y => out.push({ reg: on(y), de: 'não existia', para: txt(y) })); return out;
  },
  carimbo(fm) {
    const hs = (fm.historico || []).filter(h => h.motivo), prox = i => hs.slice(i + 1).find(h => h.antes)?.antes || fm;
    return Tranca.carimbo(fm, (h, i) => { const l = h.antes ? this.pontosMudados(h.antes, prox(i)) : []; return l.length ? `<table><tr><th>Ponto corrigido</th><th>Como era</th><th>Como ficou</th></tr>${l.map(x => `<tr><td>${esc(x.reg)}</td><td>${esc(x.de)}</td><td>${esc(x.para)}</td></tr>`).join('')}</table>` : ''; });
  },
  async corrigir(id, inicial, op) {
    const fm = DB.get('facemaps', id); if (!fm || fm.anulado) return; const motivo = inicial?.motivo || await Tranca.motivo(); if (!motivo) return;
    while ($('#modals .overlay')) UI.close(); this.edit(fm.pacienteId, id, inicial, { ...op, motivo });
  },
  informarLote(id) { const fm = DB.get('facemaps', id); if (!fm || fm.anulado) return; Tranca.sim(fm) ? this.corrigir(id, null, { lote: true }) : this.edit(fm.pacienteId, id, null, { lote: true }); },
  // volta ao mesmo lote como estorno (não é compra) e marca as saídas como devolvidas: o rastreio e o "uso por mês" deixam de contar a paciente
  devolver(b, ref) {
    b.partes.forEach(l => Stock.entrada(b.produtoId, { qtd: l.qtd, lote: l.lote, validade: l.validade, obs: 'Estorno de mapa de aplicação', estorno: true }));
    const nl = v => String(v || '').trim().toLowerCase(), ms = Stock.usadoEm(ref).filter(x => x.produtoId === b.produtoId); let alvo = b.movs ? ms.filter(x => b.movs.includes(x.id)) : [];
    // baixa de versão antiga não guardou quais saídas fez: acha pela quantidade e pelo lote
    if (!alvo.length) { const r = [...ms], pega = (q, f) => { const i = r.findIndex(x => +x.qtd === +q && f(x)); if (i >= 0) alvo.push(r.splice(i, 1)[0]); return i >= 0; }; b.partes.forEach(l => pega(l.qtd, x => nl(x.lote) === nl(l.lote)) || pega(l.qtd, () => true)); if (sum(alvo, 'qtd') !== +b.qtd && sum(ms, 'qtd') === +b.qtd) alvo = ms; }
    alvo.forEach(x => DB.put('stockMoves', { ...x, devolvido: true }));
  },
  anular(id) {
    const pode = b => b.partes && DB.get('products', b.produtoId), v = Face.baixasDe(DB.get('facemaps', id)).filter(pode);
    let tira = !v.length; Pront.anular(id, 'facemaps', () => { const fm = DB.get('facemaps', id); Face.sumiu(fm, 'anulado', tira, fm.anulado?.motivo); }, { extra: v.length ? F.check(`Devolver ao estoque o que saiu com este mapa: ${esc(this.baixasTxt(v))}`, 'devolver', false) : '', antes: (at, f) => {
      if (!f.devolver) return; tira = true; const l = (at.baixas || []).filter(pode); l.forEach(b => Face.devolver(b, id)); at.baixas = at.baixas.filter(b => !l.includes(b)); Pront.log(at, 'Devolvido ao estoque na anulação: ' + Face.baixasTxt(l));
    } });
  },
  // leitura de um mapa trancado
  ver(id) {
    const fm = DB.get('facemaps', id); if (!fm) return; const p = pac(fm.pacienteId) || {}, sem = this.semLote(fm), bx = this.baixasDe(fm);
    const m = UI.modal({ title: 'Mapa de ' + fmtDate(fm.data), size: 'xl', body: `<div class="btns mb">${Tranca.pill(fm)}<span class="muted small">${esc(p.nome || '')}</span></div>${Tranca.aviso(fm)}${sem.length && !fm.anulado ? `<div class="alert warn mr-aviso mt" data-semlote>${icon('alert')}<div class="grow"><b>Sem o lote de:</b> ${esc(sem.join(', '))}</div><button type="button" class="btn sm" data-inf>Informar lote</button></div>` : ''}
      <div class="ce-ver ${fm.anulado ? 'mr-anulado' : ''}">${this.corpo(fm, true)}</div>${bx.length ? `<p class="small"><b>Saiu do estoque:</b> ${esc(this.baixasTxt(bx))}</p>` : ''}${Pront.historicoHTML(fm)}`,
      left: fm.anulado ? [] : [{ icon: 'prontAnular', label: 'Anular', cls: 'ghost', keep: true, onClick: () => { this.anular(id); } }],
      actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => { this.print(id); } }, ...(fm.anulado ? [] : [{ label: 'Corrigir registro', icon: 'edit', cls: 'primary', keep: true, onClick: () => { this.corrigir(id); } }])] });
    this.fotos(m);
    m.addEventListener('click', e => { const a = e.target.closest('[data-antes]'); if (e.target.closest('[data-inf]')) this.informarLote(id); if (a) { const h = fm.historico[+a.dataset.antes], x = UI.modal({ title: 'Como era antes da correção', size: 'xl', body: `<p class="small muted mt0">Versão válida até ${Pront.fmtHora(h.em)}, quando foi corrigida por ${esc(h.autor)}.</p><div class="ce-ver">${this.corpo({ ...h.antes, pacienteId: fm.pacienteId }, true)}</div>`, actions: [{ label: 'Fechar' }] }); this.fotos(x); } });
  },
  duplicar(pid, id) {
    const o = DB.get('facemaps', id); if (!o) return;
    this.edit(pid, null, { pacienteId: pid, data: todayISO(), diluicao: o.diluicao || '', obs: '', fotos: clone(o.fotos || []), origem: id, pontos: cePts(o).map(p => ({ ...p, id: uid(), lote: '' })) });
    if (!$('#modals [data-tem-rasc]')) UI.toast(`Pontos de ${fmtDate(o.data)} copiados. Confira tudo e informe os lotes de hoje.`);
  },

  // motivo: correção de um mapa trancado. lote: já abre no campo do lote que falta
  edit(pid, id, inicial, { motivo = '', lote = false } = {}) {
    const p = pac(pid), orig = id ? DB.get('facemaps', id) : null; if (id && !orig) return;
    if (orig && (orig.anulado || (!motivo && Tranca.sim(orig)))) return this.ver(id);
    if (!inicial?.quando && this.outroRasc(pid, () => this.edit(pid, id, inicial, { motivo, lote }))) return;
    const fm = inicial ? clone(inicial) : orig ? clone(orig) : { pacienteId: pid, data: todayISO(), obs: '', pontos: [] };
    if (orig && inicial) ['baixas', 'historico', 'trancado', 'trancadoEm', 'trancadoPor', 'criadoEm', 'criadoPor'].forEach(k => { if (orig[k] === undefined) delete fm[k]; else fm[k] = clone(orig[k]); }); // do rascunho vale só o que foi editado
    delete fm.motivo; delete fm.quando;
    fm.pontos = cePts(fm); fm.fotos = fm.fotos || []; if (id) fm.id = id;
    const baixas0 = Face.baixasDe(fm), antes = orig && (inicial ? Face.leve(orig) : Face.leve(fm));
    const ult = fm.pontos.at(-1);
    const E = { v: ult && !fm.pontos.some(q => q.v === 'frente') ? ult.v : 'frente', sel: '', nomes: false, vb: [...CE_CAIXA], hist: [], fut: [], sujo: !!inicial, extra: [], loteDe: ult?.prod || '',
      pin: { prod: ult?.prod || '', prodId: ult?.prodId || '', un: ult?.un || 'U', u: '', lote: ult?.lote || '', plano: ult?.plano || '', tec: ult?.tec || '' } };
    const prods = DB.all('products').filter(x => x.ativo !== false || fm.pontos.some(q => q.prodId === x.id)), estet = prods.filter(x => /toxina|hialur|bioestim|\bfios?\b|enzima|skinbooster|preench|pept[ií]d|lipol/i.test(x.categoria + ' ' + x.nome));
    const m = UI.modal({ title: `${motivo ? 'Corrigir mapa' : 'Mapa de aplicação'} · ${esc(p?.nome || '')}`, size: 'xl ce-mod', guarda: true, body: `${motivo ? `<div class="small muted mb" data-corr>${icon('edit', 14)} Correção do mapa de ${fmtDate(orig.data)}. Motivo: ${esc(motivo)}</div>` : ''}${pacSaude(p)}<div class="ce-ed"><div class="ce-esq"><div class="ce-abas" data-abas></div><div class="ce-palco" data-palco></div><div class="ce-ferr" data-ferr></div></div>
      <div class="ce-dir"><div class="card ce-cx" data-pin></div><div class="card ce-cx" data-tot></div>
        <details class="card ce-cx" ${id ? '' : 'open'}><summary>Dados do mapa</summary><div class="form mt">${F.input('Data', 'data', fm.data, { type: 'date', col: 'c6' })}${F.input('Diluição', 'diluicao', fm.diluicao, { col: 'c6', ph: 'Como foi preparado' })}${F.input('Resumo da região', 'regiao', fm.regiao, { ph: 'Em branco, o app preenche com as regiões marcadas' })}${F.textarea('Observações', 'obs', fm.obs, { rows: 2 })}</div></details>
        <details class="card ce-cx" data-est ${baixas0.length ? 'open' : ''}><summary>Baixa de estoque (opcional)</summary><div data-baixa></div></details></div></div>`,
      left: [...(id && !motivo ? [{ icon: 'trash', cls: 'ghost', label: 'Excluir', onClick: async () => { const bx = Face.baixasDe(DB.get('facemaps', id) || {}), pode = bx.filter(b => b.partes && DB.get('products', b.produtoId)), r = await Pront.excluirCom(`Excluir o mapa de ${fmtDate(fm.data)}?`, Face.baixasTxt(pode)); if (!r) return false; if (Tranca.sim(DB.get('facemaps', id))) { UI.toast('Este mapa já foi trancado. Em vez de excluir, use “Anular”.', 'err'); return false; } if (r.devolve) pode.forEach(b => Face.devolver(b, id)); Pront.semRegistro(id, 'mapa excluído'); E.sujo = false; localStorage.removeItem(Face.rascKey(pid)); const fora = clone(DB.get('facemaps', id)); DB.del('facemaps', id); refresh(); UI.toast('Mapa excluído'); if (fora) Face.sumiu(fora, 'excluído', r.devolve || !bx.length); } }] : []), ...(id ? [{ icon: 'print', cls: 'ghost', label: 'Imprimir', onClick: async () => { if (E.sujo) UI.toast('A impressão mostra a última versão salva'); await Face.print(id); return false; } }] : [])],
      onClose: () => { if (E.sujo) { guardar(); UI.toast('Rascunho guardado. Você pode continuar depois.'); refresh(); } },
      actions: motivo ? [{ label: 'Salvar correção', cls: 'primary', icon: 'check', onClick: () => salvar() }] : [{ label: 'Concluir e trancar', icon: 'lock', onClick: () => salvar(true) }, { label: 'Salvar mapa', cls: 'primary', icon: 'check', onClick: () => salvar() }] });
    const q = s => $(s, m), guardar = () => { Object.assign(fm, F.read(q('.ce-dir details'))); localStorage.setItem(Face.rascKey(pid), JSON.stringify({ ...fm, ...(motivo ? { motivo } : {}), quando: new Date().toISOString() })); };
    const guardarLogo = debounce(() => { if (E.sujo && m.isConnected) guardar(); }, 600); Pront.autoRasc(m, () => { if (E.sujo) guardar(); });
    const mudou = () => { E.sujo = true; guardarLogo(); };
    const foto = () => { E.hist.push(JSON.stringify(fm.pontos)); if (E.hist.length > 60) E.hist.shift(); E.fut = []; };
    const ponto = () => fm.pontos.find(x => x.id === E.sel);
    const cores = () => { const c = ceCorMapa(fm.pontos); if (E.pin.prod && !(E.pin.prod in c)) c[E.pin.prod] = CE_CORES[Object.keys(c).length % CE_CORES.length]; return c; };

    /* ---- desenho ---- */
    const abas = () => { q('[data-abas]').innerHTML = [...CE_VISTAS, ...fm.fotos.map((f, i) => ['p:' + f, 'Foto ' + (i + 1)])].map(([v, l]) => { const n = fm.pontos.filter(x => x.v === v).length; return `<button data-v="${esc(v)}" class="${E.v === v ? 'on' : ''}">${l}${n ? `<b>${n}</b>` : ''}</button>`; }).join(''); $('.on', q('[data-abas]'))?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); };
    const palco = () => { const l = Face.lados(E.v); q('[data-palco]').innerHTML = Face.svg(fm.pontos, E.v, { cores: cores(), sel: E.sel, nomes: E.nomes, vb: E.vb }) + (l ? `<span class="ce-lado e">${l[0]}</span><span class="ce-lado d">${l[1]}</span>` : '') + (ceEhFoto(E.v) ? `<button class="btn sm ce-tirar" data-a="tirarFoto">${icon('x', 16)} Tirar esta foto do mapa</button>` : ''); Face.fotos(q('[data-palco]')); liga(); };
    const marcas = () => { q('[data-pts]').innerHTML = Face.marcas(fm.pontos, E.v, cores(), E.sel, E.vb); };
    const ferr = () => { const z = Math.round(CE_CAIXA[2] / E.vb[2] * 100); q('[data-ferr]').innerHTML = `<button class="btn icon" data-a="desfazer" title="Desfazer" aria-label="Desfazer" ${E.hist.length ? '' : 'disabled'}>${icon('desfazer')}</button><button class="btn icon" data-a="refazer" title="Refazer" aria-label="Refazer" ${E.fut.length ? '' : 'disabled'}>${icon('refazer')}</button><span class="grow"></span>${ceEhFoto(E.v) ? '' : `<button class="btn ${E.nomes ? 'ce-on' : ''}" data-a="nomes" aria-label="Regiões">${icon('etiqueta', 18)} <span class="hide-sm">Regiões</span></button>`}<button class="btn" data-a="foto" aria-label="Usar foto do paciente">${icon('camera', 18)} <span class="hide-sm">Usar foto</span></button><span class="grow"></span><button class="btn icon" data-a="menos" aria-label="Diminuir" ${z > 100 ? '' : 'disabled'}><b>−</b></button><button class="btn ghost ce-z" data-a="z1" aria-label="Voltar ao tamanho inteiro">${z}%</button><button class="btn icon" data-a="mais" aria-label="Ampliar" ${z < 400 ? '' : 'disabled'}><b>+</b></button>`; };
    const totais = () => {
      const c = cores(), t = ceTotais(fm.pontos), r = cePorRegiao(fm.pontos);
      q('[data-tot]').innerHTML = `<h3>Total aplicado</h3>${t.length ? t.map(x => `<div class="ce-tl"><i style="background:${c[x.prod]}"></i><span class="grow">${esc(x.prod || 'Produto não informado')}<small>${x.n} ponto${x.n > 1 ? 's' : ''}</small></span><b>${ceQt(x.total, x.un)}</b></div>`).join('') + `<div class="ce-regs">${r.map(g => `<div><span>${esc(g.reg)}</span><b>${g.tot.map(x => `<i style="background:${c[x.prod]}"></i>${ceQt(x.total, x.un)}`).join(' ')}</b></div>`).join('')}</div>` : '<div class="muted small">Toque no desenho para marcar o primeiro ponto.</div>'}`;
      if (fm.pontos.some(x => x.un === 'U') && !anamRisco(p).neuromuscular?.v) q('[data-tot]').insertAdjacentHTML('beforeend', `<div class="alert warn mt" data-neuro>${icon('alert')}<div>A anamnese não tem resposta sobre <b>doença neuromuscular</b> (miastenia gravis e outras). Pergunte antes de aplicar toxina.</div></div>`);
      const av = confere(); if (av.length) q('[data-tot]').insertAdjacentHTML('beforeend', `<div class="alert warn mt" data-doses>${icon('alert')}<div>${av.join('<br>')}</div></div>`);
    };
    const confere = () => { const d = q('[name=data]').value || fm.data; return Face.confereMapa(fm.pontos, d, { pid, saldo: !orig || d === todayISO() }); };
    const lotesDe = prodId => (prods.find(x => x.id === prodId)?.lotes || []).filter(l => l.qtd > 0 && l.lote).sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9'));
    const loteHTML = o => { const ls = lotesDe(o.prodId); return `<div class="fld"><span>Lote</span><input data-k="lote" value="${esc(o.lote)}" placeholder="Número do lote">${ls.length ? `<div class="chips">${ls.map(l => `<button type="button" class="chip ce-chip ${o.lote === l.lote ? 'on' : ''}" data-lote="${esc(l.lote)}">${esc(l.lote)}${l.validade ? ` <small class="${l.validade < todayISO() ? 'err-t bold' : 'muted'}">${l.validade < todayISO() ? 'vencido' : 'val.'} ${fmtDate(l.validade).slice(3)}</small>` : ''}</button>`).join('')}</div>` : ''}</div>`; };
    const pin = () => {
      const s = ponto(), o = s || E.pin, c = cores();
      const nomes = [...new Set([...estet.map(x => x.nome), ...fm.pontos.map(x => x.prod).filter(Boolean)])];
      const sel = (k, l, ops) => `<label class="fld"><span>${l}</span><select data-k="${k}"><option value="">—</option>${[...new Set([...ops, o[k]].filter(Boolean))].map(v => `<option ${o[k] === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
      const at = document.activeElement, foco = at?.dataset?.k && q('[data-pin]').contains(at) ? [at.dataset.k, at.selectionStart] : null;
      q('[data-pin]').classList.toggle('ce-sel', !!s);
      q('[data-pin]').innerHTML = `<h3>${s ? `<i class="ce-dot" style="background:${c[s.prod]}"></i><span class="grow">Editando ponto</span><button class="btn sm" data-a="fechar">Concluir</button>` : '<span class="grow">Próximos pontos</span>'}</h3>
        <div class="fld"><span>Produto</span><div class="chips ce-prods">${nomes.map(n => `<button type="button" class="chip ce-chip ${o.prod === n ? 'on' : ''}" data-prod="${esc(n)}">${n in c ? `<i class="ce-dot" style="background:${c[n]}"></i>` : ''}${esc(n)}</button>`).join('')}</div><input data-k="prod" list="ceProds" value="${esc(o.prod)}" placeholder="${nomes.length ? 'Ou digite outro produto' : 'Nome do produto'}"><datalist id="ceProds">${prods.map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist></div>
        <div class="ce-q"><label class="fld"><span>Quantidade ${s ? '' : 'por ponto'}</span><input data-k="u" inputmode="decimal" autocomplete="off" value="${o.u === '' ? '' : String(o.u).replace('.', ',')}" placeholder="—"></label><div class="fld"><span>Medida</span><div class="seg">${[...new Set([...CE_UN, o.un])].map(u => `<button type="button" data-un="${esc(u)}" class="${o.un === u ? 'on' : ''}">${esc(u)}</button>`).join('')}</div></div></div>
        <div class="ce-2">${sel('plano', 'Plano', CE_PLANOS)}${sel('tec', 'Técnica', CE_TEC)}</div>${loteHTML(o)}
        ${s ? `<label class="fld"><span>Região</span><input data-k="reg" list="ceRegs" value="${esc(s.reg)}" placeholder="Nome da região"><datalist id="ceRegs">${CE_TODAS_REG().map(r => `<option value="${esc(r)}">`).join('')}</datalist></label><div class="btns">${ceEhFoto(s.v) ? '' : `<button class="btn" data-a="espelhar">${icon('espelhar', 18)} Repetir do outro lado</button>`}<button class="btn err-t" data-a="apagar">${icon('trash', 18)} Apagar ponto</button></div>` : `<div class="muted small">Toque no desenho para marcar. Arraste um ponto para mover; toque nele para editar.</div>${fm.pontos.some(x => x.id === E.ult && !ceEhFoto(x.v) && x.v === E.v) ? `<div class="btns"><button class="btn" data-a="espelhar">${icon('espelhar', 18)} Repetir o último do outro lado</button></div>` : ''}`}`;
      if (foco) { const n = q(`[data-pin] [data-k="${foco[0]}"]`); n?.focus({ preventScroll: true }); if (n?.setSelectionRange && foco[1] != null) try { n.setSelectionRange(foco[1], foco[1]); } catch {} }
    };
    const baixa = () => {
      const jaIds = [...new Set([...fm.pontos.map(x => x.prodId || prods.find(z => z.nome === x.prod)?.id), ...E.extra].filter(x => x && prods.some(z => z.id === x)))];
      const val = {}; $$('[data-bx]', m).forEach(d => val[d.dataset.bx] = [$('input', d).value, $('select', d).value]);
      const feitas = Face.baixasDe(fm), fora = Pront.saiuNoDia(pid, q('[name=data]').value || fm.data, fm.id || '-');
      q('[data-baixa]').innerHTML = `${fora.length ? `<div class="alert warn mt" data-jasaiu>${icon('alert')}<div><b>Já saiu do estoque para este paciente neste dia:</b> ${esc(Pront.saiuTxt(fora))}. Não baixe de novo o mesmo uso.</div></div>` : ''}${feitas.length ? `<div class="alert ok mt" style="margin-bottom:6px">${icon('check')}<div class="grow"><b>Já saiu do estoque nesta sessão</b>${feitas.map((b, i) => `<div class="ce-bf"><span class="grow">${esc(Face.nomeBaixa(b))} · ${numBR(b.qtd)}${b.lote ? ' · lote ' + esc(b.lote) : ''}</span>${b.partes ? `<button class="btn sm" data-est="${i}">Estornar</button>` : ''}</div>`).join('')}</div></div><div class="muted small">Só preencha abaixo se for baixar <b>mais</b>. Salvar de novo não repete a baixa.</div>` : ''}
        ${jaIds.map(i => { const x = DB.get('products', i), lp = fm.pontos.find(z => (z.prodId === i || z.prod === x.nome) && z.lote)?.lote || '', [v0, l0] = val[i] || ['', lp]; return `<div class="ce-bx" data-bx="${i}"><div class="bold">${esc(x.nome)} <span class="muted small">saldo ${esc(Op.qt(Stock.saldo(x), x.unidade || ''))}</span></div><div class="ce-2"><label class="fld"><span>Baixar agora${x.unidade ? ` (${esc(x.unidade)})` : ''}</span><input inputmode="decimal" value="${esc(v0)}" placeholder="0"></label><label class="fld"><span>Lote</span><select><option value="">O que vence primeiro</option>${lotesDe(i).map(l => `<option value="${esc(l.lote)}" ${l0 === l.lote ? 'selected' : ''}>${esc(l.lote)} (${numBR(l.qtd)}${l.validade && l.validade < todayISO() ? ', vencido' : ''})</option>`).join('')}</select></label></div></div>`; }).join('')}
        <label class="fld mt"><span>Outro produto usado</span><select data-outro><option value="">Escolher do estoque...</option>${[...prods].filter(x => !jaIds.includes(x.id)).sort((a, b) => a.nome.localeCompare(b.nome)).map(x => `<option value="${x.id}">${esc(x.nome)}</option>`).join('')}</select></label>`;
    };
    const tudo = () => { abas(); palco(); ferr(); pin(); totais(); baixa(); };

    /* ---- toque: marcar, arrastar, ampliar ---- */
    function liga() {
      const svg = q('[data-palco] svg'), dedos = new Map(); let ini = null, pinca = null;
      const xy = e => { const r = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [r.x, r.y]; };
      const perto = (x, y) => { const esc1 = svg.getScreenCTM().a, R = Math.min(13, 21 / esc1); let b = null, d0 = R; fm.pontos.filter(z => z.v === E.v).forEach(z => { const d = Math.hypot(z.x - x, z.y - y); if (d <= d0) { d0 = d; b = z; } }); return b; };
      const caixa = vb => { const w = Math.max(CE_CAIXA[2] / 4, Math.min(CE_CAIXA[2], vb[2])), h = w * CE_CAIXA[3] / CE_CAIXA[2]; E.vb = [Math.min(Math.max(vb[0], CE_CAIXA[0]), CE_CAIXA[0] + CE_CAIXA[2] - w), Math.min(Math.max(vb[1], CE_CAIXA[1]), CE_CAIXA[1] + CE_CAIXA[3] - h), w, h]; svg.setAttribute('viewBox', E.vb.join(' ')); svg.style.touchAction = w < CE_CAIXA[2] - 1 ? 'none' : 'pan-y'; };
      E.caixa = caixa; caixa(E.vb);
      svg.addEventListener('touchstart', e => { const t = e.touches[0]; if (e.touches.length > 1 || E.vb[2] < CE_CAIXA[2] - 1 || perto(...xy(t))) e.preventDefault(); }, { passive: false });
      svg.onpointerdown = e => {
        if (e.button) return; dedos.set(e.pointerId, e);
        if (dedos.size === 2) { const [a, b] = [...dedos.values()]; const [mx, my] = xy({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); pinca = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), vb: [...E.vb], mx, my }; ini = null; return; }
        const [x, y] = xy(e), pt = perto(x, y); ini = { x, y, cx: e.clientX, cy: e.clientY, pt, dx: pt ? pt.x - x : 0, dy: pt ? pt.y - y : 0, vb: [...E.vb], mexeu: false }; try { svg.setPointerCapture(e.pointerId); } catch {}
      };
      svg.onpointermove = e => {
        if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, e);
        if (pinca && dedos.size === 2) { const [a, b] = [...dedos.values()], w = Math.max(CE_CAIXA[2] / 4, Math.min(CE_CAIXA[2], pinca.vb[2] * pinca.d / Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)))), r = svg.getBoundingClientRect(), fx = ((a.clientX + b.clientX) / 2 - r.left) / r.width, fy = ((a.clientY + b.clientY) / 2 - r.top) / r.height; caixa([pinca.mx - fx * w, pinca.my - fy * w * CE_CAIXA[3] / CE_CAIXA[2], w]); return; }
        if (!ini) return; if (!ini.mexeu && Math.hypot(e.clientX - ini.cx, e.clientY - ini.cy) < 7) return;
        if (!ini.mexeu) { ini.mexeu = true; if (ini.pt) { foto(); E.sel = ini.pt.id; } }
        if (ini.pt) { const [x, y] = xy(e), pt = ini.pt; const auto = !pt.reg || pt.reg === ceRegiao(pt.v, pt.x, pt.y); pt.x = +Math.min(CE_CAIXA[0] + CE_CAIXA[2] - 5, Math.max(CE_CAIXA[0] + 5, x + ini.dx)).toFixed(1); pt.y = +Math.min(CE_CAIXA[1] + CE_CAIXA[3] - 5, Math.max(CE_CAIXA[1] + 5, y + ini.dy)).toFixed(1); if (auto) pt.reg = ceRegiao(pt.v, pt.x, pt.y); marcas(); }
        else if (E.vb[2] < CE_CAIXA[2] - 1) { const k = E.vb[2] / svg.getBoundingClientRect().width; caixa([ini.vb[0] - (e.clientX - ini.cx) * k, ini.vb[1] - (e.clientY - ini.cy) * k, E.vb[2]]); }
      };
      const solta = (e, cancelou) => {
        dedos.delete(e.pointerId); if (pinca) { if (!dedos.size) { pinca = null; marcas(); ferr(); } return; }
        const i = ini; ini = null; if (!i || cancelou) { if (i?.pt && i.mexeu) { mudou(); tudo2(); } return; }
        if (i.mexeu) { if (i.pt) { mudou(); tudo2(); } return; }
        if (i.pt) { E.sel = E.sel === i.pt.id && E.novo !== i.pt.id ? '' : i.pt.id; E.novo = ''; marcas(); pin(); return; }
        foto(); const n = { ...E.pin, id: uid(), v: E.v, x: +i.x.toFixed(1), y: +i.y.toFixed(1), reg: ceRegiao(E.v, i.x, i.y) }; fm.pontos.push(n); E.ult = n.id;
        E.sel = n.u === '' ? n.id : ''; E.novo = E.sel; mudou(); tudo2(); if (n.u === '') { const t0 = performance.now(), campo = () => q('[data-pin] [data-k=u]'), foca = rola => { const c = campo(); if (!c || E.sel !== n.id || document.activeElement?.closest?.('[data-pin]') && document.activeElement !== c) return; c.focus({ preventScroll: true }); if (rola) c.scrollIntoView({ block: 'center' }); }, fone = matchMedia('(max-width:760px)').matches; foca();
          // o clique que o navegador manda depois do toque tira o foco do campo e pode cair no que foi parar debaixo do dedo: não vale. A tela do celular só rola depois dele
          const clique = v => { if (!v.isTrusted || performance.now() - t0 > 700 || Math.hypot(v.clientX - e.clientX, v.clientY - e.clientY) > 30) return; if (m.contains(v.target) && !v.target.closest('[data-palco]')) { v.preventDefault(); v.stopImmediatePropagation(); } foca(); };
          addEventListener('click', clique, { capture: true, once: true }); setTimeout(() => { removeEventListener('click', clique, true); if (m.isConnected) foca(fone); }, 450); }
      };
      svg.onpointerup = e => solta(e); svg.onpointercancel = e => solta(e, true);
    }
    const tudo2 = () => { abas(); marcas(); ferr(); pin(); totais(); baixa(); };

    /* ---- campos ---- */
    // ponto que acabou de ser marcado: com a dose escrita, ele está pronto. O que for escolhido depois vale para os próximos; para mudar este, é só tocar nele
    const pronto = () => { const s = ponto(); if (!s || s.id !== E.novo || s.u === '') return false; E.ult = s.id; E.sel = E.novo = ''; return true; };
    const larga = () => { if (['plano', 'tec', 'lote', 'reg'].includes(document.activeElement?.dataset?.k) || !pronto()) return; marcas(); pin(); };
    const poe = (k, v) => { const s = ponto(), o = s || E.pin; if (s && E.campo !== k + E.sel) { foto(); E.campo = k + E.sel; } o[k] = v; if (s) { if (k !== 'reg') E.pin[k] = v; mudou(); } };
    // lote escolhido depois de marcar: vale também para os pontos deste produto que ficaram sem lote
    const loteVazios = v => { const l = !ponto() && v ? E.pin.prod && fm.pontos.filter(z => z.prod === E.pin.prod && !z.lote) : 0; if (l && l.length) { foto(); l.forEach(z => { z.lote = v; }); mudou(); UI.toast(`Lote anotado em ${l.length} ponto${l.length > 1 ? 's' : ''}`); } };
    // o lote só sai do campo quando o produto a que ele pertencia mudou: o que foi digitado antes de escolher o produto fica
    // produto ou medida nova: a quantidade de antes não serve. Volta a última usada deste produto no mapa, ou fica em branco
    const ultima = (nome, un) => [...fm.pontos].reverse().find(z => z.id !== E.sel && z.prod === nome && z.u !== '' && (!un || z.un === un));
    const escolhe = nome => { const x = prods.find(z => z.nome === nome), de = ponto() ? ponto().prod : E.loteDe, limpa = !!de && de !== nome, un0 = (ponto() || E.pin).un; poe('prod', nome); E.loteDe = nome; const o = ponto() || E.pin; const un = !x ? '' : /toxina/i.test(x.categoria + x.nome) ? 'U' : /hialur|bioestim|enzima|skinbooster|preench/i.test(x.categoria + x.nome) ? 'ml' : /\bfios?\b/i.test(x.nome) ? 'fio' : ''; [o, E.pin].forEach(z => { z.prodId = x?.id || ''; if (un) z.un = un; if (limpa) z.lote = ''; }); if (limpa || de !== nome && un && un !== un0) { const l = ultima(nome); [o, E.pin].forEach(z => { z.u = l ? l.u : ''; if (l) z.un = l.un; }); } const ls = lotesDe(x?.id); if (ls.length === 1 && !o.lote) [o, E.pin].forEach(z => z.lote = ls[0].lote); };
    m.addEventListener('input', e => {
      const k = e.target.dataset?.k; if (!k) { if (e.target.closest('.ce-dir') && e.target.name) mudou(); return; }
      if (k === 'prod') { if (!ponto()) { E.pin.prod = e.target.value; E.pin.prodId = prods.find(z => z.nome === e.target.value)?.id || ''; } return; }
      poe(k, k === 'u' ? (e.target.value.trim() === '' ? '' : Math.max(0, num(e.target.value))) : e.target.value); marcas(); totais(); ferr();
    });
    // redesenha só depois que o dedo sai da tela: antes disso, o campo ou botão tocado em seguida sumiria debaixo dele
    let baixo = false; m.addEventListener('pointerdown', () => { baixo = true; ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { baixo = false; }, { once: true })); }, true);
    const depois = fn => { const f = () => setTimeout(() => { if (m.isConnected) fn(); }); baixo ? addEventListener('pointerup', f, { once: true }) : f(); };
    m.addEventListener('change', e => { if (e.target.dataset?.k === 'prod') { pronto(); escolhe(e.target.value.trim()); depois(tudo2); } if (e.target.dataset?.k === 'lote') { loteVazios(e.target.value.trim()); depois(pin); } if (e.target.dataset?.k && e.target.dataset.k !== 'prod') depois(larga); if (e.target.matches('[data-outro]') && e.target.value) { E.extra.push(e.target.value); baixa(); } });
    m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.k) { e.target.blur(); if (ponto()) { E.sel = ''; marcas(); pin(); } } });
    m.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.v) { E.v = d.v; E.sel = ''; E.vb = [...CE_CAIXA]; abas(); palco(); ferr(); pin(); return; }
      if (d.prod !== undefined) { pronto(); escolhe(d.prod); return tudo2(); }
      if (d.un) { const o = ponto() || E.pin; if (o.un !== d.un) { const l = ultima(o.prod, d.un); poe('un', d.un); [o, E.pin].forEach(z => { z.u = l ? l.u : ''; }); } tudo2(); return; }
      if (d.lote !== undefined) { poe('lote', d.lote); loteVazios(d.lote); return tudo2(); }
      if (d.est !== undefined) return estornar(+d.est);
      const a = d.a; if (!a) return;
      if (a === 'desfazer' || a === 'refazer') { const [de, pa] = a === 'desfazer' ? [E.hist, E.fut] : [E.fut, E.hist]; if (!de.length) return; pa.push(JSON.stringify(fm.pontos)); fm.pontos = JSON.parse(de.pop()); E.campo = ''; if (!ponto()) E.sel = ''; mudou(); tudo2(); }
      if (a === 'nomes') { E.nomes = !E.nomes; $('[data-nomes]', m).innerHTML = E.nomes ? Face.nomes(E.v) : ''; ferr(); }
      if (a === 'mais' || a === 'menos' || a === 'z1') { const s = ponto(), cx = s && a === 'mais' ? s.x : E.vb[0] + E.vb[2] / 2, cy = s && a === 'mais' ? s.y : E.vb[1] + E.vb[3] / 2, w = a === 'z1' ? CE_CAIXA[2] : Math.max(CE_CAIXA[2] / 4, Math.min(CE_CAIXA[2], E.vb[2] * (a === 'mais' ? 1 / 1.5 : 1.5))); E.caixa([cx - w / 2, cy - w * CE_CAIXA[3] / CE_CAIXA[2] / 2, w]); marcas(); ferr(); }
      if (a === 'fechar') { E.sel = ''; marcas(); pin(); }
      if (a === 'apagar') { foto(); fm.pontos = fm.pontos.filter(x => x.id !== E.sel); E.sel = ''; mudou(); tudo2(); }
      if (a === 'espelhar') { const s = ponto() || fm.pontos.find(x => x.id === E.ult); if (!s) return; const v = { perfilD: 'perfilE', perfilE: 'perfilD' }[s.v] || s.v, x = +(300 - s.x).toFixed(1); if (v === s.v && Math.abs(x - s.x) < 6) return UI.toast('Este ponto já está na linha do meio'); if (fm.pontos.some(z => z.v === v && Math.hypot(z.x - x, z.y - s.y) < 4)) return UI.toast('Já existe um ponto do outro lado'); foto(); fm.pontos.push({ ...s, id: uid(), v, x, reg: / [DE]$/.test(s.reg) ? s.reg.replace(/[DE]$/, l => l === 'D' ? 'E' : 'D') : s.reg }); mudou(); tudo2(); UI.toast(v === s.v ? 'Ponto repetido do outro lado' : 'Ponto repetido no outro perfil'); }
      if (a === 'foto') { const f = await Face.escolherFoto(pid); if (f) { if (!fm.fotos.includes(f)) fm.fotos.push(f); E.v = 'p:' + f; E.sel = ''; E.vb = [...CE_CAIXA]; mudou(); tudo(); } }
      if (a === 'tirarFoto') { const n = fm.pontos.filter(x => x.v === E.v).length; if (n && !(await UI.confirm(`Esta foto tem ${Op.pl(n, 'ponto marcado', 'pontos marcados')}. Tirar a foto apaga ${n === 1 ? 'esse ponto' : 'esses pontos'} deste mapa. A foto continua na galeria do paciente.`, { danger: true, ok: 'Tirar foto e pontos' }))) return; fm.fotos = fm.fotos.filter(f => 'p:' + f !== E.v); fm.pontos = fm.pontos.filter(x => x.v !== E.v); E.hist = []; E.fut = []; E.v = 'frente'; E.sel = ''; mudou(); tudo(); }
    });

    /* ---- estoque ---- */
    async function estornar(i) {
      const b = fm.baixas[i], x = DB.get('products', b.produtoId); if (!x) return UI.toast('Este produto não existe mais no estoque', 'err');
      if (!(await UI.confirm(`Devolver ${esc(Op.qt(b.qtd, x.unidade || ''))} de <b>${esc(x.nome)}</b> ao estoque?`, { ok: 'Devolver' }))) return;
      const g = id && clone(DB.get('facemaps', id)); if (g && !(g.baixas || []).some(z => JSON.stringify(z) === JSON.stringify(b))) return UI.toast('Isto já foi devolvido ao estoque', 'err');
      Face.devolver(b, id || fm.id); fm.baixas.splice(i, 1); if (g) { g.baixas = clone(fm.baixas); Pront.log(g, 'Devolvido ao estoque', [{ campo: 'Saiu do estoque', de: Face.baixasTxt([b]), para: 'devolvido' }], motivo ? { motivo } : {}); DB.put('facemaps', g); } baixa(); UI.toast('Devolvido ao estoque');
    }
    async function salvar(trancar) {
      if (E.salvando) return false; E.salvando = true;
      try {
        const f = F.read(q('.ce-dir details')), vaz = fm.pontos.filter(x => x.u === '').length;
        if (!f.data) { UI.toast('Informe a data do mapa', 'err'); return false; }
        if (f.data > todayISO()) { UI.toast('A data do mapa não pode ser depois de hoje', 'err'); return false; }
        if (!fm.pontos.length) { UI.toast('Marque pelo menos um ponto no desenho', 'err'); return false; }
        const bx = $$('[data-bx]', m).map(d => ({ id: d.dataset.bx, qtd: num($('input', d).value), lote: $('select', d).value })).filter(x => x.qtd > 0);
        const avisos = []; if (vaz) avisos.push(vaz === 1 ? '1 ponto está sem quantidade.' : `${vaz} pontos estão sem quantidade.`);
        avisos.push(...confere(), ...Stock.conferir(bx.map(b => ({ produtoId: b.id, qtd: b.qtd, lote: b.lote })), f.data));
        const ja = Pront.saiuNoDia(pid, f.data), dobra = ja.filter(x => x.ref !== fm.id && bx.some(b => b.id === x.produtoId));
        if (dobra.length) avisos.unshift(`<b>Já saiu do estoque para este paciente neste dia:</b> ${esc(Pront.saiuTxt(dobra))}. Você está baixando outra vez.`);
        const av = [...new Set(avisos)].join('<br><br>');
        if (trancar) { if (!(await UI.confirm(`${Face.resumoHTML(fm.pontos, bx, ja)}${av ? `<div class="alert warn mt" data-avisos>${icon('alert')}<div>${av}</div></div>` : ''}<div class="small muted mt">Depois disso o mapa abre só para leitura. Para mudar algo, será preciso informar o motivo.</div>`, { ok: av ? 'Trancar assim mesmo' : 'Concluir e trancar', cancel: 'Voltar e corrigir', title: 'Confira antes de trancar', danger: !!av }))) return false; }
        else if (av && !(await UI.confirm(av + '<br><br>Salvar assim mesmo?', { ok: 'Salvar assim mesmo', cancel: 'Voltar e corrigir', title: 'Confira antes de salvar' }))) return false;
        // o mapa mudou depois de o produto sair do estoque, ou foi feito depois de finalizar: uma pergunta só, com tudo o que não bate
        const plano = Face.acerto({ id: id || fm.id, pontos: fm.pontos, baixas: Face.baixasDe((id && DB.get('facemaps', id)) || {}) }, id ? antes : null, pid, f.data, bx.map(b => b.id)), acerta = plano.length > 0 && await Face.acertoPergunta(plano, f.data);
        const atual = id ? DB.get('facemaps', id) : null; // pode ter sido trancado em outro aparelho, ou o dia virou
        if (atual?.anulado) { UI.toast('Este mapa foi anulado em outro aparelho e não pode mais ser alterado', 'err'); return false; }
        if (atual && !motivo && Tranca.sim(atual)) { motivo = await Tranca.motivo('Este mapa foi trancado enquanto você editava. Escreva o motivo para salvar como correção.'); if (!motivo) return false; }
        Object.assign(fm, f); const nomes = [...new Set(fm.pontos.map(x => x.prod).filter(Boolean))], lotes = [...new Set(fm.pontos.map(x => x.lote).filter(Boolean))], regs = [...new Set(fm.pontos.map(x => x.reg.replace(/ [DE]$/, '')).filter(Boolean))];
        const obj = { ...fm, id: id || fm.id || uid(), produto: nomes.join(' + '), lote: lotes.join(', '), regiao: f.regiao || regs.join(', '), total: +sum(fm.pontos.filter(x => x.un === 'U').map(x => num(x.u))).toFixed(3) };
        const mudancas = atual ? Face.difere(antes, obj) : [];
        if (motivo && !mudancas.length && !bx.length) { E.sujo = false; localStorage.removeItem(Face.rascKey(pid)); UI.toast('Nada mudou no mapa'); return; }
        if (atual) { if (atual.historico) obj.historico = clone(atual.historico); if (atual.baixas) obj.baixas = clone(atual.baixas); } else if (!obj.criadoEm) Object.assign(obj, { criadoEm: new Date().toISOString(), criadoPor: Pront.autor() });
        if (bx.length) { const ja = atual ? Face.baixasDe(atual) : fm.baixas || baixas0, saiu = bx.map(b => Face.baixar(pid, b.id, b.qtd, b.lote, obj.id, fm.data)); obj.baixas = [...ja, ...saiu]; if (atual) mudancas.push({ campo: 'Saiu do estoque', de: '', para: Face.baixasTxt(saiu) }); }
        if (acerta) mudancas.push(...Face.acertar(obj, plano, pid, f.data));
        { const tem = new Set(cePts(obj).map(x => Face.prodDe(x)?.id)), sp = [...new Set([...(atual?.semPonto || []), ...(antes ? cePts(antes).map(x => Face.prodDe(x)?.id) : [])])].filter(x => x && !tem.has(x)); if (sp.length) obj.semPonto = sp; else delete obj.semPonto; } // saiu do mapa: a evolução deixa de citar, mesmo que a saída do estoque fique
        const assinada = atual && DB.all('records').some(r => !r.anulado && Pront.trancado(r) && (r.produtos || []).some(x => x.doMapa === obj.id)); // o papel do mapa precisa dizer que mudou depois
        if (motivo) { Pront.log(obj, 'Registro corrigido', mudancas, { motivo, antes }); Tranca.marca(obj); }
        else if (assinada && mudancas.length) { Pront.log(obj, 'Registro alterado', mudancas, { motivo: 'alterado no mesmo dia, depois de assinada a evolução', antes }); if (trancar) { Tranca.marca(obj); Pront.log(obj, 'Concluído e trancado'); } }
        else { if (mudancas.length) Pront.log(obj, 'Registro alterado', mudancas); if (trancar) { Tranca.marca(obj); Pront.log(obj, 'Concluído e trancado'); } }
        DB.put('facemaps', obj); try { if (acerta) Face.absorve(obj, plano); Face.refletir(obj, motivo); } catch (e) { console.error(e); } /* o mapa já está gravado: a janela fecha, para não gravar outro */ E.sujo = false; localStorage.removeItem(Face.rascKey(pid)); UI.toast(motivo ? 'Correção salva' : (trancar ? 'Mapa salvo e trancado' : 'Mapa salvo') + (bx.length ? ', estoque baixado' : '')); refresh();
        const sem = Face.semLote(obj); if (sem.length && !Face._semLote.has(obj.id)) { Face._semLote.add(obj.id); setTimeout(() => Agenda.barra(`Mapa salvo sem o lote de ${sem.join(', ')}`, [{ l: 'Informar lote', fn: () => Face.informarLote(obj.id) }], 15000), 300); }
      } finally { E.salvando = false; }
    }
    if (lote) { const z = fm.pontos.find(x => x.prod && !String(x.lote).trim()); if (z) { E.v = z.v; E.pin = { ...E.pin, prod: z.prod, prodId: z.prodId || prods.find(x => x.nome === z.prod)?.id || '', un: z.un, lote: '' }; } }
    tudo(); if (lote) { const c = q('[data-pin] [data-k=lote]'); c?.scrollIntoView({ block: 'center' }); c?.focus({ preventScroll: true }); }
    if (DB.photosOf && E.sujo && inicial?.quando) UI.toast('Rascunho aberto');
  },
  _semLote: new Set(), // mapas que já tiveram o aviso de lote desde que o app abriu

  /* Escolhe uma foto do paciente (ou tira uma nova) para marcar os pontos sobre ela. */
  escolherFoto(pid) {
    return new Promise(async res => {
      const l = (await DB.photosOf(pid)).filter(f => !/raio|documento/i.test(f.categoria || '')).sort((a, b) => b.data.localeCompare(a.data)); let done = false; const fim = v => { done = true; UI.close(m); res(v); };
      const m = UI.modal({ title: 'Marcar sobre a foto do paciente', size: 'lg', onClose: () => { if (!done) res(null); }, body: `<button class="btn primary mb" data-nova>${icon('camera', 18)} Tirar ou importar foto</button>${l.length ? `<div class="photos">${l.map(f => `<div class="ph" data-f="${f.id}"><img src="${esc(f.thumb || f.img)}" alt=""><div class="cap">${fmtDate(f.data)} · ${esc(Photos.nomeDe(f))}</div></div>`).join('')}</div>` : empty('Este paciente ainda não tem fotos.', 'image')}` });
      m.addEventListener('click', async e => { const f = e.target.closest('[data-f]'); if (f) return fim(f.dataset.f); if (e.target.closest('[data-nova]')) { const [arq] = await pickFiles('image/*'); if (!arq) return; try { fim((await Photos.guardar(pid, await Photos.deArquivo(arq), { categoria: 'Durante', angulo: 'frente', data: todayISO(), descricao: 'Base do mapa de aplicação' })).id); } catch { UI.toast('Não foi possível ler esta imagem', 'err'); } } });
    });
  },

  comparar(pid, a, b) {
    const l = DB.all('facemaps').filter(f => f.pacienteId === pid && !f.anulado).sort((x, y) => x.data.localeCompare(y.data)); if (l.length < 2) return UI.toast('É preciso ter dois mapas para comparar', 'err');
    let A = a || l[l.length - 2].id, B = b || l[l.length - 1].id, v = '';
    const m = UI.modal({ title: 'Comparar mapas', size: 'xl', body: '<div data-cmp></div>' });
    const draw = () => {
      const fa = DB.get('facemaps', A), fb = DB.get('facemaps', B), pa = cePts(fa), pb = cePts(fb), cores = ceCorMapa([...pa, ...pb]);
      const vs = [...new Set([...pa, ...pb].map(x => x.v))]; if (!vs.includes(v)) v = vs[0] || 'frente';
      const op = s => l.map(f => `<option value="${f.id}" ${f.id === s ? 'selected' : ''}>${fmtDate(f.data)} · ${esc(ceTotTxt(cePts(f)))}</option>`).join('');
      const linhas = (ta, tb, nome) => [...new Set([...ta, ...tb].map(x => nome(x) + '¦' + x.un))].map(k => { const [n, un] = k.split('¦'), g = t => t.find(x => nome(x) === n && x.un === un)?.total || 0, x = g(ta), y = g(tb), d = +(y - x).toFixed(3); return `<tr><td>${n}</td><td class="right">${x ? ceQt(x, un) : '—'}</td><td class="right">${y ? ceQt(y, un) : '—'}</td><td class="right bold">${d ? (d > 0 ? '+' : '−') + ceQt(Math.abs(d), un) : 'igual'}</td></tr>`; }).join('');
      const reg = t => cePorRegiao(t).flatMap(g => g.tot.map(x => ({ ...x, reg: g.reg })));
      const nv = x => ceEhFoto(x) ? 'Foto' : CE_VISTAS.find(z => z[0] === x)?.[1];
      $('[data-cmp]', m).innerHTML = `${vs.length > 1 ? `<div class="ce-abas mb">${vs.map(x => `<button data-v="${esc(x)}" class="${x === v ? 'on' : ''}">${nv(x)}</button>`).join('')}</div>` : ''}<div class="ce-cmp"><div><select data-s="A" aria-label="Primeira sessão">${op(A)}</select>${Face.svg(pa, v, { cores })}</div><div><select data-s="B" aria-label="Segunda sessão">${op(B)}</select>${Face.svg(pb, v, { cores })}</div></div>
        <div class="tblwrap mt ce-tb"><table class="tbl"><tr><th>Produto</th><th class="right">${fmtDate(fa.data)}</th><th class="right">${fmtDate(fb.data)}</th><th class="right">Diferença</th></tr>${linhas(ceTotais(pa), ceTotais(pb), x => `<i class="ce-dot" style="background:${cores[x.prod]}"></i> ${esc(x.prod || 'Não informado')}`)}<tr><th colspan="4">Por região</th></tr>${linhas(reg(pa), reg(pb), x => `<i class="ce-dot" style="background:${cores[x.prod]}"></i> ${esc(x.reg)}`)}</table></div>`;
      Face.fotos(m);
      $$('[data-s]', m).forEach(s => s.onchange = () => { if (s.dataset.s === 'A') A = s.value; else B = s.value; draw(); }); $$('[data-v]', m).forEach(x => x.onclick = () => { v = x.dataset.v; draw(); });
    };
    draw();
  },

  // tela: na janela de leitura; senão, para o papel
  corpo(fm, tela) {
    const pts = cePts(fm), cores = ceCorMapa(pts), vs = [...CE_VISTAS.map(x => x[0]), ...(fm.fotos || []).map(f => 'p:' + f)].filter(v => pts.some(x => x.v === v));
    const g = {}; pts.forEach(x => { const k = [x.reg, x.prod, x.un, x.plano, x.tec, x.lote].join('¦'); (g[k] = g[k] || { ...x, q: [] }).q.push(x.u); });
    const w = vs.length > 2 && !tela ? '32%' : vs.length > 1 ? '46%' : tela ? 'min(62%,420px)' : '38%', borda = tela ? 'var(--line)' : '#ddd', cor = c => `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${c};-webkit-print-color-adjust:exact;print-color-adjust:exact"></span>`;
    const reg = Tranca.registro(fm, true), fim = fm.trancadoEm ? `Trancado em ${Pront.fmtHora(fm.trancadoEm)}${fm.trancadoPor ? ' por ' + fm.trancadoPor : ''}` : '';
    return `${tela ? '' : this.carimbo(fm)}<p>${tela ? '' : `<b>Paciente:</b> ${esc(pac(fm.pacienteId)?.nome)} &nbsp; `}<b>Data:</b> ${fmtDate(fm.data)}${reg ? `<br><span class="small">${esc(reg)}${fim ? '. ' + esc(fim) : ''}</span>` : ''}${fm.diluicao ? `<br><b>Diluição:</b> ${esc(fm.diluicao)}` : ''}${fm.regiao ? `<br><b>Região:</b> ${esc(fm.regiao)}` : ''}<br><b>Total:</b> ${ceTotais(pts).map(t => `${cor(cores[t.prod])} ${esc(t.prod || 'Produto não informado')}: ${ceQt(t.total, t.un)}`).join(' &nbsp; ')}</p>
      <div style="display:flex;flex-wrap:wrap;gap:2%;justify-content:center">${vs.map(v => `<div style="width:${w};text-align:center;break-inside:avoid;margin-bottom:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact">${Face.svg(pts, v, { cores, pal: tela ? CE_TELA : CE_PAPEL, attrs: `style="width:100%;border:1px solid ${borda};border-radius:10px"` })}<div style="font-size:9.5pt;${tela ? 'opacity:.7' : 'color:#555'}">${ceEhFoto(v) ? 'Foto do paciente' : CE_VISTAS.find(x => x[0] === v)[1]}${Face.lados(v) ? ` (${Face.lados(v)[0]} à esquerda do desenho)` : ''}</div></div>`).join('')}</div>
      ${tela ? '<div class="tblwrap ce-tb">' : ''}<table class="${tela ? 'tbl' : ''}"${tela || Object.keys(g).length > 14 ? '' : ' style="break-inside:avoid"'}><thead><tr><th>Região</th><th>Produto</th><th>Pontos</th><th>Total</th><th>Plano e técnica</th><th>Lote</th></tr></thead><tbody>${Object.values(g).map(x => `<tr><td>${esc(x.reg || '—')}</td><td>${esc(x.prod || '—')}${tela ? `<small class="ce-lt">Lote ${esc(x.lote || 'não informado')}</small>` : ''}</td><td>${x.q.map(z => z === '' ? '?' : numBR(z)).join(' + ')}</td><td>${ceQt(sum(x.q.map(num)), x.un)}</td><td>${esc([x.plano, x.tec].filter(Boolean).join(' · ') || '—')}</td><td>${esc(x.lote || '—')}</td></tr>`).join('')}</tbody></table>${tela ? '</div>' : ''}${fm.obs ? `<p><b>Obs.:</b> ${esc(fm.obs)}</p>` : ''}`;
  },
  async print(id) {
    const fm = DB.get('facemaps', id), p = pac(fm.pacienteId) || {}, tmp = document.createElement('div');
    tmp.innerHTML = `<style>.ce-papel{font-size:10.5pt;line-height:1.35;break-after:avoid} .ce-papel td,.ce-papel th{padding:4px 7px;font-size:9.5pt} .ce-papel p{margin:8px 0} .ce-papel table{break-after:avoid;margin:8px 0} .ce-papel+div .sig{margin-top:44px}</style><div class="ce-papel">${this.corpo(fm)}</div>`; await Face.fotos(tmp); printDoc('Mapa de Aplicação', tmp.innerHTML, { pacienteNome: Docs.assinaPor(p, Docs.menor(p) ? Docs.respNome(p) || 'Responsável' : p.nome), assProf: false, rodape: `${p.nome} · Mapa de aplicação de ${fmtDate(fm.data)}` });
  },
};
PT.facial = p => {
  const todos = DB.all('facemaps').filter(f => f.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data)), fms = todos.filter(f => !f.anulado), r = Face.rasc(p.id);
  setTimeout(() => Face.fotos($('#main')));
  const dias = fms[0] ? diffDays(fms[0].data, todayISO()) : 0;
  return `<div class="toolbar"><div class="grow muted small">${fms.length ? `${fms.length} ${fms.length > 1 ? 'mapas registrados' : 'mapa registrado'} · último ${dias > 1 ? `há ${dias} dias` : dias === 1 ? 'ontem' : dias === 0 ? 'hoje' : 'em ' + fmtDate(fms[0].data)}` : 'Marque cada ponto aplicado, com produto, quantidade e lote.'}</div>${fms.length > 1 ? `<button class="btn" onclick="Face.comparar('${p.id}')">${icon('layers', 18)} Comparar mapas</button>` : ''}<button class="btn primary" onclick="Face.edit('${p.id}')">${icon('plus', 18)} Novo mapa</button></div>
  ${r ? `<div class="alert info ce-rasc">${icon('history')}<div class="grow"><b>Há um mapa que não foi salvo</b> (${Op.pl(r.pontos?.length || 0, 'ponto')}, ${new Date(r.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}).</div><button class="btn sm" onclick="Face.continuar('${p.id}')">Continuar</button><button class="btn sm ghost" onclick="Face.descartar('${p.id}')">Descartar</button></div>` : ''}
  ${todos.length ? `<div class="ce-lista">${todos.map(f => { const pts = cePts(f), cores = ceCorMapa(pts), vs = [...new Set(pts.map(x => x.v))]; return `<div class="card ce-ses ${f.anulado ? 'mr-anulado' : ''}"><button class="ce-abre" onclick="Face.edit('${p.id}','${f.id}')" aria-label="Abrir mapa de ${fmtDate(f.data)}"><div class="ce-mini n${Math.min(2, vs.length || 1)}">${(vs.length ? vs : ['frente']).slice(0, 2).map(v => Face.svg(pts, v, { cores })).join('')}</div>
    <div class="ce-inf"><h3><span class="t">${fmtDate(f.data)}</span> ${Tranca.pill(f)}${vs.length > 2 ? `<span class="pill">+${vs.length - 2} vista${vs.length > 3 ? 's' : ''}</span>` : ''}</h3>${ceTotais(pts).map(t => `<div class="ce-tl"><i style="background:${cores[t.prod]}"></i><span class="grow">${esc(t.prod || 'Produto não informado')}</span><b>${ceQt(t.total, t.un)}</b></div>`).join('')}<div class="muted small mt">${esc(f.regiao || cePorRegiao(pts).map(x => x.reg).join(', '))}${f.lote ? `<br>Lote ${esc(f.lote)}` : ''}</div></div></button>
    ${f.anulado ? `<div class="small err-t">Anulado por ${esc(f.anulado.autor)}. Motivo: ${esc(f.anulado.motivo)}</div>` : ''}<div class="btns">${f.anulado ? '' : `<button class="btn sm" onclick="Face.duplicar('${p.id}','${f.id}')">${icon('copy', 16)} Repetir hoje</button>`}<button class="btn sm" onclick="Face.print('${f.id}')">${icon('print', 16)} Imprimir</button></div></div>`; }).join('')}</div>` : `<div class="card ce-vazio">${Face.svg([], 'frente')}<div><h3>Primeiro mapa de aplicação</h3><p class="muted">Toque no rosto, nos perfis, no corpo ou em uma foto do paciente para registrar onde foi aplicado, quanto e de qual lote.</p><button class="btn primary" onclick="Face.edit('${p.id}')">${icon('plus', 18)} Novo mapa</button></div></div>`}`;
};
