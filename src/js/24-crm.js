/* ======================= RELACIONAMENTO (CRM) ======================= */
const CRM = {
  retornos() {
    const t = todayISO(); const last = {};
    const mark = (pid, procs, d) => (procs || []).forEach(pr => { const k = pid + '|' + pr; if (!last[k] || last[k] < d) last[k] = d; });
    DB.all('records').forEach(r => mark(r.pacienteId, r.procedimentos || [r.procedimentoId], r.data));
    DB.all('appointments').forEach(a => a.status === 'Atendido' && mark(a.pacienteId, a.procedimentos, a.data));
    const futuros = {}; DB.all('appointments').forEach(a => { if (a.data >= t && !['Cancelado', 'Faltou'].includes(a.status) && !a.bloqueio) futuros[a.pacienteId] = true; });
    const out = [];
    Object.entries(last).forEach(([k, ultima]) => {
      const [pid, prId] = k.split('|'); const pr = proc(prId); const p = pac(pid);
      if (!pr || !+pr.retornoDias || !p || p.ativo === false) return;
      const prox = addDays(ultima, +pr.retornoDias); const dias = diffDays(t, prox);
      if (dias > 30 || dias < -150) return;
      out.push({ p, proc: pr, ultima, prox, dias, agendado: !!futuros[pid] });
    });
    return out.sort((a, b) => a.agendado - b.agendado || a.dias - b.dias);
  },
  waRetorno(pid, prId, ultima) { const p = pac(pid); openWA(p?.celular, fillTpl(S().msgs.retorno, msgVars(p, { procedimento: proc(prId)?.nome || '', ultima: fmtDate(ultima) }))); },
};
Pages.crm = {
  title: () => 'Relacionamento',
  render() {
    const tab = state.crmTab, t = todayISO();
    const tabs = [['confirmar', 'Confirmações', 'check'], ['retornos', 'Retornos', 'refresh'], ['aniversarios', 'Aniversários', 'gift'], ['inativos', 'Inativos', 'clock'], ['cobranca', 'Cobranças', 'wallet']];
    let html = '';
    const waBtn = (tel, msg) => `<button class="btn sm wa" onclick="event.stopPropagation();openWA(${js(tel)}, ${js(msg)})">${icon('wa', 16)} <span class="hide-sm">WhatsApp</span></button>`;
    if (tab === 'confirmar') {
      const ags = DB.all('appointments').filter(a => !a.bloqueio && a.data >= t && a.data <= addDays(t, 2) && ['Agendado', 'Confirmado'].includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
      html = ags.length ? ags.map(a => { const p = pac(a.pacienteId); return `<div class="li" onclick="App.editAppt('${a.id}')">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p?.nome)}</div><div class="s">${fmtDiaSemana(a.data)} · ${a.hora} · ${esc(procNames(a.procedimentos))}</div></div>${statusPill(a.status)}${a.status === 'Agendado' ? `<button class="btn sm" onclick="event.stopPropagation();const a=DB.get('appointments','${a.id}');a.status='Confirmado';DB.put('appointments',a);refresh()">${icon('check', 15)} Confirmado</button>` : ''}${waBtn(p?.celular, fillTpl(S().msgs.confirmacao, msgVars(p, { data: fmtDiaSemana(a.data), hora: a.hora, procedimento: procNames(a.procedimentos) || 'consulta' })))}</div>`; }).join('') : empty('Nenhum agendamento a confirmar nos próximos 2 dias.', 'check');
    }
    if (tab === 'retornos') {
      const rs = CRM.retornos();
      html = rs.length ? rs.map(r => `<div class="li" onclick="location.hash='#/paciente/${r.p.id}'">${avatarHTML(r.p)}<div class="grow"><div class="t">${esc(r.p.nome)}</div><div class="s">${esc(r.proc.nome)} · último ${fmtDate(r.ultima)} · retorno ${fmtDate(r.prox)}</div></div>${r.agendado ? '<span class="pill ok">Já agendado</span>' : r.dias < 0 ? `<span class="pill err">Atrasado ${-r.dias}d</span>` : `<span class="pill warn">Em ${r.dias}d</span>`}${waBtn(r.p.celular, fillTpl(S().msgs.retorno, msgVars(r.p, { procedimento: r.proc.nome, ultima: fmtDate(r.ultima) })))}</div>`).join('') : empty('Nenhum retorno previsto nos próximos 30 dias. Configure o "retorno em dias" nos Procedimentos.', 'refresh');
    }
    if (tab === 'aniversarios') {
      const mes = state.crmMes || +t.slice(5, 7);
      const ps = DB.all('patients').filter(p => p.ativo !== false && p.nascimento && +p.nascimento.slice(5, 7) === mes).sort((a, b) => a.nascimento.slice(8).localeCompare(b.nascimento.slice(8)));
      html = `<div class="mb"><select style="width:auto" onchange="state.crmMes=+this.value;refresh()">${MESES.map((m, i) => `<option value="${i + 1}" ${i + 1 === mes ? 'selected' : ''}>${m}</option>`).join('')}</select></div>` + (ps.length ? ps.map(p => `<div class="li" onclick="location.hash='#/paciente/${p.id}'">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">Dia ${p.nascimento.slice(8)}/${p.nascimento.slice(5, 7)} · faz ${parseISO(t).getFullYear() - +p.nascimento.slice(0, 4)} anos</div></div>${p.nascimento.slice(5) === t.slice(5) ? '<span class="pill p">Hoje 🎉</span>' : ''}${waBtn(p.celular, fillTpl(S().msgs.aniversario, msgVars(p)))}</div>`).join('') : empty('Nenhum aniversariante neste mês.', 'gift'));
    }
    if (tab === 'inativos') {
      const lim = addDays(t, -(+S().inativoDias || 180));
      const ps = DB.all('patients').filter(p => p.ativo !== false).map(p => ({ p, u: ultimaVisita(p.id) })).filter(x => x.u && x.u < lim && !DB.all('appointments').some(a => a.pacienteId === x.p.id && a.data >= t && a.status !== 'Cancelado')).sort((a, b) => a.u.localeCompare(b.u));
      html = `<div class="muted small mb">Pacientes sem atendimento há mais de ${S().inativoDias || 180} dias e sem agendamento futuro.</div>` + (ps.length ? ps.map(({ p, u }) => `<div class="li" onclick="location.hash='#/paciente/${p.id}'">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">Última visita ${fmtDate(u)} (${diffDays(u, t)} dias)</div></div>${waBtn(p.celular, fillTpl(S().msgs.inativo, msgVars(p)))}</div>`).join('') : empty('Nenhum paciente inativo. 👏', 'clock'));
    }
    if (tab === 'cobranca') {
      const tr = DB.all('transactions').filter(x => x.tipo === 'receita' && !x.pagoEm && x.pacienteId && x.vencimento <= addDays(t, 3)).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
      html = tr.length ? tr.map(x => { const p = pac(x.pacienteId); return `<div class="li" onclick="App.editTrans('${x.id}')">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p?.nome || x.pacienteNome)}</div><div class="s">${esc(x.descricao)} · venc. ${fmtDate(x.vencimento)}</div></div><b class="${x.vencimento < t ? 'err-t' : 'warn-t'} nowrap">${brl(x.valor)}</b>${waBtn(p?.celular, fillTpl(S().msgs.cobranca, msgVars(p, { valor: brl(x.valor), vencimento: fmtDate(x.vencimento), descricao: x.descricao })))}</div>`; }).join('') : empty('Nenhuma cobrança pendente. 🎉', 'wallet');
    }
    return `<div class="tabs">${tabs.map(([k, l, ic]) => `<a href="javascript:void 0" class="${tab === k ? 'on' : ''}" onclick="state.crmTab='${k}';refresh()">${icon(ic, 17)} ${l}</a>`).join('')}</div><div class="card" style="padding:6px 16px">${html}</div><div class="muted tiny mt">As mensagens podem ser personalizadas em Configurações → Mensagens.</div>`;
  },
};
