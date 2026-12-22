/* ======================= INÍCIO ======================= */
Pages.inicio = {
  title: () => 'Início',
  render() {
    const t = todayISO(), ym = t.slice(0, 7), c = S().clinica;
    const ags = DB.all('appointments').filter(a => a.data === t && a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora));
    const tr = DB.all('transactions');
    const rec = sum(tr.filter(x => x.tipo === 'receita' && x.pagoEm?.startsWith(ym)), 'valor');
    const desp = sum(tr.filter(x => x.tipo === 'despesa' && x.pagoEm?.startsWith(ym)), 'valor');
    const aRec = tr.filter(x => x.tipo === 'receita' && !x.pagoEm);
    const venc = tr.filter(x => !x.pagoEm && x.vencimento < t);
    const pagarHoje = tr.filter(x => x.tipo === 'despesa' && !x.pagoEm && x.vencimento <= addDays(t, 3));
    const mes = +t.slice(5, 7);
    const aniv = DB.all('patients').filter(p => p.ativo !== false && p.nascimento && +p.nascimento.slice(5, 7) === mes).sort((a, b) => a.nascimento.slice(8).localeCompare(b.nascimento.slice(8)));
    const ret = CRM.retornos().filter(r => r.dias <= 15 && !r.agendado).slice(0, 6);
    const est = DB.all('products').filter(p => Stock.saldo(p) <= (p.minimo || 0) || (Stock.proxValidade(p) && Stock.proxValidade(p) <= addDays(t, 60)));
    const h = new Date().getHours(); const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const atend = ags.filter(a => a.status === 'Atendido').length;
    const bk = S().ultimoBackup; const bkDias = bk ? diffDays(bk.slice(0, 10), t) : 999;
    const amanha = DB.all('appointments').filter(a => a.data === addDays(t, 1) && a.status === 'Agendado').length;
    // gráfico 6 meses
    const meses = []; for (let i = 5; i >= 0; i--) { const m = addMonths(ym + '-01', -i).slice(0, 7); meses.push({ m, r: sum(tr.filter(x => x.tipo === 'receita' && x.pagoEm?.startsWith(m)), 'valor'), d: sum(tr.filter(x => x.tipo === 'despesa' && x.pagoEm?.startsWith(m)), 'valor') }); }
    const mx = Math.max(1, ...meses.map(x => Math.max(x.r, x.d)));
    return `
    <div class="welcome" style="margin:6px 0 18px"><h2>${saud}${c.profissional ? ', ' + esc(c.titulo + ' ' + c.profissional.split(' ')[0]) : ''} ✨</h2><div class="muted">${fmtDiaSemana(t)} · ${ags.length} atendimento(s) hoje</div></div>
    ${bkDias > 7 && DB.all('patients').length ? `<div class="alert warn">${icon('shield')}<div><b>Faça um backup.</b> ${bk ? `Último backup há ${bkDias} dias.` : 'Você ainda não fez nenhum backup.'} Os dados ficam salvos neste aparelho — o backup protege contra perda ou troca de iPad. <a href="#/config" style="color:inherit;font-weight:700">Fazer agora →</a></div></div>` : ''}
    <div class="grid g4 mb">
      <div class="card kpi p"><span class="lbl">${icon('calendar', 16)} Hoje</span><span class="val">${atend}/${ags.length}</span><span class="sub">atendidos / agendados</span></div>
      <div class="card kpi ok"><span class="lbl">${icon('up', 16)} Recebido no mês</span><span class="val">${brl(rec)}</span><span class="sub">Despesas pagas: ${brl(desp)}</span></div>
      <div class="card kpi ${rec - desp >= 0 ? '' : 'err'}"><span class="lbl">${icon('wallet', 16)} Resultado do mês</span><span class="val">${brl(rec - desp)}</span><span class="sub">${rec ? Math.round((rec - desp) / rec * 100) + '% de margem' : '—'}</span></div>
      <div class="card kpi warn"><span class="lbl">${icon('clock', 16)} A receber</span><span class="val">${brl(sum(aRec, 'valor'))}</span><span class="sub">${venc.filter(x => x.tipo === 'receita').length} parcela(s) vencida(s)</span></div>
    </div>
    <div class="grid g-main">
      <div class="grid" style="align-content:start">
        <div class="card"><h3>${icon('calendar')} <span class="grow">Agenda de hoje</span><a class="btn sm" href="#/agenda">Abrir agenda</a></h3>
          ${ags.length ? ags.map(a => { const p = pac(a.pacienteId); return `<div class="ag-item ${stCls(a.status)}" onclick="App.editAppt('${a.id}')"><span class="h">${a.hora}</span><div class="grow"><div class="bold">${esc(a.bloqueio ? (a.obs || 'Horário bloqueado') : p?.nome || '—')}</div><div class="small" style="opacity:.85">${esc(procNames(a.procedimentos) || a.obs || '')}</div></div>${statusPill(a.status)}</div>`; }).join('') : empty('Nenhum atendimento hoje.', 'calendar')}
          <button class="btn primary mt" onclick="App.newAppt()">${icon('plus', 18)} Novo agendamento</button>
          ${amanha ? `<button class="btn mt" onclick="location.hash='#/crm'">${icon('wa', 18)} Confirmar ${amanha} de amanhã</button>` : ''}
        </div>
        <div class="card"><h3>${icon('chart')} <span class="grow">Receitas x despesas (6 meses)</span><span class="legend"><span><i class="dot" style="background:var(--primary)"></i>Receitas</span><span><i class="dot" style="background:#e2d4c0"></i>Despesas</span></span></h3>
          <div class="bars">${meses.map(x => `<div class="b"><div class="cols"><div class="c r" style="height:${x.r / mx * 100}%" title="${brl(x.r)}"></div><div class="c d" style="height:${x.d / mx * 100}%" title="${brl(x.d)}"></div></div><small>${MES_C[+x.m.slice(5) - 1]}</small></div>`).join('')}</div>
        </div>
      </div>
      <div class="grid" style="align-content:start">
        ${venc.length || pagarHoje.length ? `<div class="card"><h3>${icon('alert')} <span class="grow">Financeiro — atenção</span></h3>
          ${venc.filter(x => x.tipo === 'receita').slice(0, 4).map(x => `<div class="li" onclick="App.editTrans('${x.id}')"><div class="grow"><div class="t">${esc(x.pacienteNome || x.descricao)}</div><div class="s">Venceu ${fmtDate(x.vencimento)} · ${esc(x.descricao)}</div></div><span class="err-t bold">${brl(x.valor)}</span></div>`).join('')}
          ${pagarHoje.slice(0, 4).map(x => `<div class="li" onclick="App.editTrans('${x.id}')"><div class="grow"><div class="t">${esc(x.descricao)}</div><div class="s">Pagar até ${fmtDate(x.vencimento)}</div></div><span class="warn-t bold">${brl(x.valor)}</span></div>`).join('')}
        </div>` : ''}
        <div class="card"><h3>${icon('gift')} <span class="grow">Aniversariantes de ${MESES[mes - 1].toLowerCase()}</span></h3>
          ${aniv.length ? aniv.slice(0, 6).map(p => `<div class="li"><a href="#/paciente/${p.id}" style="display:contents;color:inherit">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">Dia ${p.nascimento.slice(8)} · ${idade(p.nascimento) + (p.nascimento.slice(5) >= t.slice(5) ? 1 : 0)} anos</div></div></a>${p.nascimento.slice(5) === t.slice(5) ? '<span class="pill p">Hoje 🎉</span>' : ''}<button class="btn sm wa icon" onclick="openWA('${esc(p.celular)}', fillTpl(S().msgs.aniversario, msgVars(pac('${p.id}'))))">${icon('wa', 16)}</button></div>`).join('') + (aniv.length > 6 ? `<a class="small" href="#/crm">ver todos (${aniv.length})</a>` : '') : empty('Nenhum aniversariante este mês.', 'gift')}
        </div>
        <div class="card"><h3>${icon('refresh')} <span class="grow">Retornos próximos</span><a class="btn sm ghost" href="#/crm">Ver</a></h3>
          ${ret.length ? ret.map(r => `<div class="li"><div class="grow" onclick="location.hash='#/paciente/${r.p.id}'"><div class="t">${esc(r.p.nome)}</div><div class="s">${esc(r.proc.nome)} · ${r.dias < 0 ? `<span class="err-t">atrasado ${-r.dias} dias</span>` : `em ${r.dias} dias`}</div></div><button class="btn sm wa icon" onclick="CRM.waRetorno('${r.p.id}','${r.proc.id}','${r.ultima}')">${icon('wa', 16)}</button></div>`).join('') : empty('Nenhum retorno nos próximos 15 dias.', 'refresh')}
        </div>
        ${est.length ? `<div class="card"><h3>${icon('box')} <span class="grow">Estoque — atenção</span><a class="btn sm ghost" href="#/estoque">Ver</a></h3>${est.slice(0, 5).map(p => `<div class="li" onclick="location.hash='#/estoque'"><div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">Saldo ${numBR(Stock.saldo(p))} ${esc(p.unidade || '')}${Stock.proxValidade(p) ? ' · vence ' + fmtDate(Stock.proxValidade(p)) : ''}</div></div>${Est.statusPill(p)}</div>`).join('')}</div>` : ''}
      </div>
    </div>`;
  },
};
