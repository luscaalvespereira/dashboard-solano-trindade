/**
 * DASHBOARD JURIMÉTRICO EXECUTIVO — EDITAL SOLANO TRINDADE (FACEPE nº 21/2024)
 * "Entre a 'Morte Severina' e a Vida Ancestral: A Agroecologia como Resgate do Direito à Identidade Indígena"
 * Faculdade de Direito do Recife (FDR/UFPE)
 * 
 * Núcleo de Pesquisa: aSIDH
 * Autoria e Desenvolvimento do Dashboard: Lucas Alves Pereira, extensionista aSIDH
 */

(function () {
  'use strict';

  // Verificar carregamento dos dados
  if (!window.JURISPRUDENCIA_DATA) {
    console.error('Erro crítico: window.JURISPRUDENCIA_DATA não foi carregado.');
    return;
  }

  const rawData = window.JURISPRUDENCIA_DATA;
  const allRecords = [
    ...rawData.nacional.map(d => ({ ...d, tipoJurisdicao: 'Nacional' })),
    ...rawData.internacional.map(d => ({ ...d, tipoJurisdicao: 'Internacional' }))
  ];

  // Estado da Aplicação
  const state = {
    records: allRecords,
    filteredRecords: allRecords,
    activePreset: 'ALL',
    filters: {
      jurisdicao: 'ALL',
      tribunal: 'ALL',
      regiao: 'ALL',
      ano: 'ALL',
      terrasIndigenas: 'ALL',
      consultaPrevia: 'ALL',
      refInternacional: 'ALL',
      search: ''
    },
    sorting: {
      column: null,
      direction: 'asc' // 'asc' ou 'desc'
    },
    pagination: {
      page: 1,
      pageSize: 15
    },
    activeTab: 'tab-overview',
    currentModalRecord: null,
    charts: {}
  };

  // Cores canônicas do Design System
  const PALETTE = {
    gold: '#f59e0b',
    goldAlpha: 'rgba(245, 158, 11, 0.75)',
    cyan: '#06b6d4',
    cyanAlpha: 'rgba(6, 182, 212, 0.75)',
    emerald: '#10b981',
    emeraldAlpha: 'rgba(16, 185, 129, 0.75)',
    crimson: '#ef4444',
    crimsonAlpha: 'rgba(239, 68, 68, 0.75)',
    purple: '#a855f7',
    purpleAlpha: 'rgba(168, 85, 247, 0.75)',
    blue: '#3b82f6',
    blueAlpha: 'rgba(59, 130, 246, 0.75)',
    slate: '#64748b',
    slateAlpha: 'rgba(100, 116, 139, 0.5)',
    gridColor: 'rgba(255, 255, 255, 0.07)',
    textColor: '#94a3b8'
  };

  // Inicialização
  document.addEventListener('DOMContentLoaded', () => {
    initQuickPresets();
    initFiltersUI();
    initTableSorting();
    initTabs();
    initCharts();
    initSearch();
    initModal();
    initExportAndPrint();
    updateDashboard();
  });

  // 1. Configurar Presets Rápidos
  function initQuickPresets() {
    const chips = document.querySelectorAll('.quick-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const preset = chip.getAttribute('data-preset');
        state.activePreset = preset;
        applyPreset(preset);
      });
    });
  }

  function applyPreset(preset) {
    // Resetar campos primeiro
    resetFilterValuesOnly();

    if (preset === 'NE') {
      state.filters.regiao = 'Nordeste';
    } else if (preset === 'STJ') {
      state.filters.jurisdicao = 'Nacional';
      state.filters.tribunal = 'STJ';
    } else if (preset === 'STF') {
      state.filters.jurisdicao = 'Nacional';
      state.filters.tribunal = 'STF';
    } else if (preset === 'TRF5') {
      state.filters.jurisdicao = 'Nacional';
      state.filters.tribunal = 'TRF-5';
    } else if (preset === 'SIDH') {
      state.filters.jurisdicao = 'Internacional';
      state.filters.tribunal = 'Corte IDH';
    } else if (preset === 'TI') {
      state.filters.terrasIndigenas = 'Sim';
    } else if (preset === 'CP') {
      state.filters.consultaPrevia = 'Sim';
    } else if (preset === 'DIALOGO') {
      state.filters.refInternacional = 'Sim';
    }

    syncSelectsWithState();
    onFilterChange();
  }

  function resetFilterValuesOnly() {
    state.filters = {
      jurisdicao: 'ALL',
      tribunal: 'ALL',
      regiao: 'ALL',
      ano: 'ALL',
      terrasIndigenas: 'ALL',
      consultaPrevia: 'ALL',
      refInternacional: 'ALL',
      search: state.filters.search // manter busca se houver
    };
  }

  function syncSelectsWithState() {
    const selJurisdicao = document.getElementById('filter-jurisdicao');
    const selTribunal = document.getElementById('filter-tribunal');
    const selAno = document.getElementById('filter-ano');
    const selTI = document.getElementById('filter-ti');
    const selCP = document.getElementById('filter-cp');
    const selRefInt = document.getElementById('filter-refint');

    if (selJurisdicao) selJurisdicao.value = state.filters.jurisdicao;
    updateTribunalOptions();
    if (selTribunal) selTribunal.value = state.filters.tribunal;
    const selRegiao = document.getElementById('filter-regiao');
    if (selRegiao) selRegiao.value = state.filters.regiao || 'ALL';
    if (selAno) selAno.value = state.filters.ano;
    if (selTI) selTI.value = state.filters.terrasIndigenas;
    if (selCP) selCP.value = state.filters.consultaPrevia;
    if (selRefInt) selRefInt.value = state.filters.refInternacional;
  }

  // 2. Configurar Filtros no DOM
  function initFiltersUI() {
    const selJurisdicao = document.getElementById('filter-jurisdicao');
    const selTribunal = document.getElementById('filter-tribunal');
    const selAno = document.getElementById('filter-ano');
    const selTI = document.getElementById('filter-ti');
    const selCP = document.getElementById('filter-cp');
    const selRefInt = document.getElementById('filter-refint');
    const btnReset = document.getElementById('btn-reset-filters');

    // Popular Anos dinamicamente
    const yearsSet = new Set();
    allRecords.forEach(r => {
      if (r.anoClean) yearsSet.add(r.anoClean);
    });
    const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);
    sortedYears.forEach(yr => {
      const opt = document.createElement('option');
      opt.value = yr;
      opt.textContent = yr;
      selAno.appendChild(opt);
    });

    // Listeners
    selJurisdicao.addEventListener('change', e => {
      state.filters.jurisdicao = e.target.value;
      updateTribunalOptions();
      clearActiveQuickChip();
      onFilterChange();
    });

    selTribunal.addEventListener('change', e => {
      state.filters.tribunal = e.target.value;
      clearActiveQuickChip();
      onFilterChange();
    });

    const selRegiao = document.getElementById('filter-regiao');
    if (selRegiao) {
      selRegiao.addEventListener('change', e => {
        state.filters.regiao = e.target.value;
        clearActiveQuickChip();
        onFilterChange();
      });
    }

    const btnClearActiveFilter = document.getElementById('btn-clear-active-filter');
    if (btnClearActiveFilter) {
      btnClearActiveFilter.addEventListener('click', () => {
        resetFilters();
      });
    }

    selAno.addEventListener('change', e => {
      state.filters.ano = e.target.value;
      clearActiveQuickChip();
      onFilterChange();
    });

    selTI.addEventListener('change', e => {
      state.filters.terrasIndigenas = e.target.value;
      clearActiveQuickChip();
      onFilterChange();
    });

    selCP.addEventListener('change', e => {
      state.filters.consultaPrevia = e.target.value;
      clearActiveQuickChip();
      onFilterChange();
    });

    selRefInt.addEventListener('change', e => {
      state.filters.refInternacional = e.target.value;
      clearActiveQuickChip();
      onFilterChange();
    });

    btnReset.addEventListener('click', () => {
      resetFilters();
    });
  }

  function clearActiveQuickChip() {
    document.querySelectorAll('.quick-chip').forEach(c => c.classList.remove('active'));
  }

  function updateTribunalOptions() {
    const selTribunal = document.getElementById('filter-tribunal');
    if (!selTribunal) return;
    const currVal = selTribunal.value;
    selTribunal.innerHTML = '<option value="ALL">Todos os Tribunais / Cortes</option>';

    if (state.filters.jurisdicao === 'Nacional' || state.filters.jurisdicao === 'ALL') {
      selTribunal.innerHTML += '<option value="STJ">STJ (Superior Tribunal de Justiça)</option>';
      selTribunal.innerHTML += '<option value="STF">STF (Supremo Tribunal Federal)</option>';
      selTribunal.innerHTML += '<option value="TRF-5">TRF-5 (Tribunal Regional Federal 5ª Região)</option>';
    }
    if (state.filters.jurisdicao === 'Internacional' || state.filters.jurisdicao === 'ALL') {
      selTribunal.innerHTML += '<option value="Corte IDH">Corte IDH (Sistema Interamericano)</option>';
    }
    selTribunal.value = currVal;
  }

  function resetFilters() {
    state.filters = {
      jurisdicao: 'ALL',
      tribunal: 'ALL',
      regiao: 'ALL',
      ano: 'ALL',
      terrasIndigenas: 'ALL',
      consultaPrevia: 'ALL',
      refInternacional: 'ALL',
      search: ''
    };
    syncSelectsWithState();
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';

    // Ocultar alerta de filtro ativo
    const alertEl = document.getElementById('active-filter-alert');
    if (alertEl) alertEl.style.display = 'none';

    // Reativar chip "Todos"
    clearActiveQuickChip();
    const chipAll = document.querySelector('.quick-chip[data-preset="ALL"]');
    if (chipAll) chipAll.classList.add('active');

    onFilterChange();
  }

  function onFilterChange() {
    state.pagination.page = 1;
    applyFilters();
    applySorting();
    updateDashboard();
  }

  // 3. Aplicar Filtros
  function applyFilters() {
    const f = state.filters;
    const query = f.search.toLowerCase().trim();

    state.filteredRecords = allRecords.filter(r => {
      // Jurisdição
      if (f.jurisdicao !== 'ALL') {
        if (f.jurisdicao === 'Nacional' && r.tipoJurisdicao !== 'Nacional') return false;
        if (f.jurisdicao === 'Internacional' && r.tipoJurisdicao !== 'Internacional') return false;
      }

      // Tribunal
      if (f.tribunal !== 'ALL') {
        if (r.tribunalClean !== f.tribunal) return false;
      }

      // Região
      if (f.regiao && f.regiao !== 'ALL') {
        const rClean = (r.regiaoClean || '').toLowerCase();
        const fClean = f.regiao.toLowerCase();
        if (rClean !== fClean && !rClean.includes(fClean) && !fClean.includes(rClean)) return false;
      }

      // Ano
      if (f.ano !== 'ALL') {
        if (String(r.anoClean) !== String(f.ano)) return false;
      }

      // Terras Indígenas
      if (f.terrasIndigenas !== 'ALL') {
        if (r.terrasIndigenasClean !== f.terrasIndigenas) return false;
      }

      // Consulta Prévia
      if (f.consultaPrevia !== 'ALL') {
        if (r.consultaPreviaClean !== f.consultaPrevia) return false;
      }

      // Referência Internacional
      if (f.refInternacional !== 'ALL') {
        if (f.refInternacional === 'Sim' && !r.refInternacionalClean.startsWith('Sim')) return false;
        if (f.refInternacional === 'Não' && r.refInternacionalClean !== 'Não') return false;
      }

      // Busca Textual
      if (query) {
        const textBlob = `
          ${r.processo || ''}
          ${r.caso || ''}
          ${r.assunto || ''}
          ${r.tribunal || ''}
          ${r.estado || ''}
          ${r.estadoClean || ''}
          ${r.regiaoClean || ''}
          ${r.termosBusca || ''}
          ${r.litisconsorcio || ''}
          ${r.refJurisprudenciaInternacional || ''}
          ${getResearcherTeam(r)}
        `.toLowerCase();
        if (!textBlob.includes(query)) return false;
      }

      return true;
    });

    // Atualizar badge de contagem da busca
    const matchCountBadge = document.getElementById('search-match-count');
    if (matchCountBadge) {
      matchCountBadge.textContent = state.filteredRecords.length;
    }
  }

  // 4. Ordenação da Tabela
  function initTableSorting() {
    const headers = document.querySelectorAll('.th-sortable');
    headers.forEach(th => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-sort');
        if (state.sorting.column === col) {
          state.sorting.direction = state.sorting.direction === 'asc' ? 'desc' : 'asc';
        } else {
          state.sorting.column = col;
          state.sorting.direction = 'asc';
        }

        // Atualizar setas indicadoras
        headers.forEach(h => {
          const c = h.getAttribute('data-sort');
          const baseText = h.textContent.replace(/[▾▲]/g, '').trim();
          if (c === state.sorting.column) {
            h.textContent = `${baseText} ${state.sorting.direction === 'asc' ? '▲' : '▾'}`;
            h.style.color = 'var(--cyan-primary)';
          } else {
            h.textContent = `${baseText} ▾`;
            h.style.color = '';
          }
        });

        applySorting();
        renderTable();
      });
    });
  }

  function applySorting() {
    const { column, direction } = state.sorting;
    if (!column) return;

    state.filteredRecords.sort((a, b) => {
      let valA, valB;

      if (column === 'tribunal') {
        valA = a.tribunalClean || '';
        valB = b.tribunalClean || '';
      } else if (column === 'processo') {
        valA = a.processo || a.caso || '';
        valB = b.processo || b.caso || '';
      } else if (column === 'ano') {
        valA = a.anoClean || a.ano || 0;
        valB = b.anoClean || b.ano || 0;
      } else if (column === 'estado') {
        valA = a.estadoClean || '';
        valB = b.estadoClean || '';
      } else if (column === 'assunto') {
        valA = a.assunto || '';
        valB = b.assunto || '';
      } else if (column === 'ti') {
        valA = a.terrasIndigenasClean || '';
        valB = b.terrasIndigenasClean || '';
      } else if (column === 'sidh') {
        valA = a.refInternacionalClean || '';
        valB = b.refInternacionalClean || '';
      } else {
        return 0;
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return direction === 'asc' ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return direction === 'asc' ? strA.localeCompare(strB, 'pt-BR') : strB.localeCompare(strA, 'pt-BR');
    });
  }

  // 5. Gerenciamento de Abas
  function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-tab');
        switchTab(targetId);
      });
    });
  }
  
  // Navegação e Filtragem Reativa a partir de Cliques nos Gráficos e KPIs
  function navigateToTableWithFilter(type, value, label) {
    clearActiveQuickChip();
    state.pagination.page = 1;

    if (type === 'regiao') {
      state.filters.regiao = value;
      const selReg = document.getElementById('filter-regiao');
      if (selReg) selReg.value = value;
      if (value === 'Nordeste') {
        const chipNE = document.querySelector('.quick-chip[data-preset="NE"]');
        if (chipNE) chipNE.classList.add('active');
      }
    } else if (type === 'tribunal') {
      state.filters.tribunal = value;
      const selTrib = document.getElementById('filter-tribunal');
      if (selTrib) selTrib.value = value;
    } else if (type === 'ano') {
      state.filters.ano = String(value);
      const selAno = document.getElementById('filter-ano');
      if (selAno) selAno.value = String(value);
    } else if (type === 'refInternacional') {
      state.filters.refInternacional = value;
      const selRef = document.getElementById('filter-refint');
      if (selRef) selRef.value = value;
    } else if (type === 'consultaPrevia') {
      state.filters.consultaPrevia = value;
      const selCP = document.getElementById('filter-cp');
      if (selCP) selCP.value = value;
    } else if (type === 'cp_multi') {
      state.filters.consultaPrevia = value.consultaPrevia;
      state.filters.jurisdicao = value.jurisdicao;
      const selCP = document.getElementById('filter-cp');
      if (selCP) selCP.value = value.consultaPrevia;
      const selJur = document.getElementById('filter-jurisdicao');
      if (selJur) selJur.value = value.jurisdicao;
      updateTribunalOptions();
    } else if (type === 'estadoParte') {
      state.filters.search = value;
      state.filters.jurisdicao = 'Internacional';
      const selJur = document.getElementById('filter-jurisdicao');
      if (selJur) selJur.value = 'Internacional';
      const searchInput = document.getElementById('search-input');
      if (searchInput) searchInput.value = value;
      updateTribunalOptions();
    } else if (type === 'search') {
      state.filters.search = value;
      const searchInput = document.getElementById('search-input');
      if (searchInput) searchInput.value = value;
    } else if (type === 'terrasIndigenas') {
      state.filters.terrasIndigenas = value;
      const selTI = document.getElementById('filter-ti');
      if (selTI) selTI.value = value;
    }

    applyFilters();
    applySorting();
    updateDashboard();

    // Mudar para a aba da Tabela de Julgados
    switchTab('tab-tabela');

    // Exibir banner de filtro ativo
    const alertEl = document.getElementById('active-filter-alert');
    const alertText = document.getElementById('active-filter-alert-text');
    if (alertEl && alertText) {
      alertText.innerHTML = `Filtro Ativo: <strong>${escapeHtml(label || value)}</strong> (${state.filteredRecords.length} decisões encontradas)`;
      alertEl.style.display = 'flex';
    }

    // Rolar suavemente para a tabela
    setTimeout(() => {
      const tableCard = document.querySelector('.table-card');
      if (tableCard) {
        tableCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  }

  function switchTab(tabId) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      if (btn.getAttribute('data-tab') === tabId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    state.activeTab = tabId;

    document.querySelectorAll('.tab-content').forEach(tc => {
      tc.classList.remove('active');
    });
    const targetContent = document.getElementById(tabId);
    if (targetContent) targetContent.classList.add('active');

    setTimeout(() => {
      Object.values(state.charts).forEach(c => c && c.resize && c.resize());
    }, 60);
  }


  // 6. Busca Textual com Debounce
  function initSearch() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;

    let debounceTimeout = null;
    searchInput.addEventListener('input', e => {
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => {
        state.filters.search = e.target.value;
        onFilterChange();
      }, 150);
    });
  }

  // 7. Atualizar Dashboard Completo (7 KPIs + Gráficos + Tabela)
  function updateDashboard() {
    const recs = state.filteredRecords;
    const total = recs.length;

    // Atualizar Badges de Contagem
    const badgeTotal = document.getElementById('badge-total-records');
    if (badgeTotal) badgeTotal.textContent = `${total} decisões`;

    // Calcular os 7 KPIs
    let countTI = 0;
    let countCP = 0;
    let countRefInt = 0;
    let nacCount = 0;
    const tribunaisCount = {};
    const estadosSet = new Set();

    recs.forEach(r => {
      if (r.terrasIndigenasClean === 'Sim') countTI++;
      if (r.consultaPreviaClean === 'Sim') countCP++;
      if (r.tipoJurisdicao === 'Nacional') {
        nacCount++;
        if (r.refInternacionalClean.startsWith('Sim')) countRefInt++;
      }
      tribunaisCount[r.tribunalClean] = (tribunaisCount[r.tribunalClean] || 0) + 1;
      if (r.estadoClean && r.estadoClean !== 'N/I') estadosSet.add(r.estadoClean);
    });

    const pctTI = total > 0 ? ((countTI / total) * 100).toFixed(1) : '0.0';
    const pctCP = total > 0 ? ((countCP / total) * 100).toFixed(1) : '0.0';
    const pctRefInt = nacCount > 0 ? ((countRefInt / nacCount) * 100).toFixed(1) : '0.0';

    // Determinar Tribunal Líder
    let leaderTribunal = 'STJ';
    let maxTribCount = 0;
    for (const [t, c] of Object.entries(tribunaisCount)) {
      if (c > maxTribCount) {
        maxTribCount = c;
        leaderTribunal = t;
      }
    }

    // Injetar nos Cards de KPI (Regra dos 5 Segundos / Stephen Few)
    setCardValue('kpi-vol-total', total);
    setCardSubtext('kpi-vol-total', `${((total / allRecords.length) * 100).toFixed(0)}% do acervo consolidado`);

    setCardValue('kpi-acolhimento-ti', `${pctTI}%`);
    setCardSubtext('kpi-acolhimento-ti', `${countTI} de ${total} casos favoráveis`);

    setCardValue('kpi-dialogo-sidh', `${pctRefInt}%`);
    setCardSubtext('kpi-dialogo-sidh', `${countRefInt} de ${nacCount} decisões nacionais`);

    setCardValue('kpi-consulta-previa', `${pctCP}%`);
    setCardSubtext('kpi-consulta-previa', `${countCP} julgados aplicam Conv. 169 OIT`);

    setCardValue('kpi-tribunal-lider', leaderTribunal);
    setCardSubtext('kpi-tribunal-lider', `${maxTribCount} decisões (${total > 0 ? ((maxTribCount / total) * 100).toFixed(0) : 0}%)`);

    setCardValue('kpi-estados-cobertos', estadosSet.size);
    setCardSubtext('kpi-estados-cobertos', 'Entes federativos e Estados-Parte');

    setCardValue('kpi-conformidade-equipe', '100%');
    setCardSubtext('kpi-conformidade-equipe', '7 duplas homologadas');

    // Atualizar Gráficos
    updateChartsData(recs);

    // Atualizar Tabela Analítica
    renderTable();
  }

  function setCardValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function setCardSubtext(id, txt) {
    const el = document.getElementById(`${id}-sub`);
    if (el) el.textContent = txt;
  }

  // 8. Configuração e Inicialização dos Gráficos Interativos (Chart.js)
  function initCharts() {
    const ctxTribunais = document.getElementById('chart-tribunais');
    const ctxConvencionalidade = document.getElementById('chart-convencionalidade');
    const ctxCP = document.getElementById('chart-cp-comparativo');
    const ctxTemporal = document.getElementById('chart-temporal');
    const ctxRegioes = document.getElementById('chart-regioes');
    const ctxSIDH = document.getElementById('chart-sidh-estados');
    const ctxAssuntos = document.getElementById('chart-assuntos');

    const defaultScaleOptions = {
      grid: { color: PALETTE.gridColor },
      ticks: { color: PALETTE.textColor, font: { family: 'Inter', size: 11 } }
    };

    const handleHoverCursor = (event, chartElement) => {
      const target = event.native ? event.native.target : (event.target || null);
      if (target) {
        target.style.cursor = (chartElement && chartElement.length > 0) ? 'pointer' : 'default';
      }
    };

    // 1. Gráfico de Tribunais
    if (ctxTribunais) {
      state.charts.tribunais = new Chart(ctxTribunais, {
        type: 'bar',
        data: {
          labels: ['STJ', 'STF', 'TRF-5', 'Corte IDH'],
          datasets: [{
            label: 'Volume de Decisões',
            data: [0, 0, 0, 0],
            backgroundColor: [PALETTE.purpleAlpha, PALETTE.blueAlpha, PALETTE.emeraldAlpha, PALETTE.goldAlpha],
            borderColor: [PALETTE.purple, PALETTE.blue, PALETTE.emerald, PALETTE.gold],
            borderWidth: 1.5,
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const idx = elements[0].index;
            const trib = chart.data.labels[idx];
            navigateToTableWithFilter('tribunal', trib, `Tribunal: ${trib}`);
          },
          plugins: {
            legend: { display: false },
            tooltip: { cornerRadius: 6 }
          },
          scales: {
            x: defaultScaleOptions,
            y: { ...defaultScaleOptions, beginAtZero: true }
          }
        }
      });
    }

    // 2. Gráfico de Controle de Convencionalidade (Déficit de Diálogo)
    if (ctxConvencionalidade) {
      state.charts.convencionalidade = new Chart(ctxConvencionalidade, {
        type: 'doughnut',
        data: {
          labels: ['Não Cita Tratados/SIDH', 'Aplica Conv. 169 / SIDH', 'Menção Genérica'],
          datasets: [{
            data: [0, 0, 0],
            backgroundColor: [PALETTE.crimsonAlpha, PALETTE.emeraldAlpha, PALETTE.goldAlpha],
            borderColor: ['#070a12', '#070a12', '#070a12'],
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const idx = elements[0].index;
            const label = chart.data.labels[idx];
            let val = 'Sim';
            if (label.includes('Não Cita')) val = 'Não';
            else if (label.includes('Menção')) val = 'Menção Genérica';
            navigateToTableWithFilter('refInternacional', val, `Diálogo SIDH: ${label}`);
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: PALETTE.textColor, font: { family: 'Inter', size: 11 } }
            }
          },
          cutout: '68%'
        }
      });
    }

    // 3. Gráfico de Consulta Prévia (Nacional vs Internacional)
    if (ctxCP) {
      state.charts.cp = new Chart(ctxCP, {
        type: 'bar',
        data: {
          labels: ['Nacional (Brasil)', 'Internacional (Corte IDH)'],
          datasets: [
            {
              label: 'Exigiu/Garantiu Consulta (Sim)',
              data: [0, 0],
              backgroundColor: PALETTE.emeraldAlpha,
              borderColor: PALETTE.emerald,
              borderWidth: 1.5,
              borderRadius: 6
            },
            {
              label: 'Não Exigiu / Violou (Não)',
              data: [0, 0],
              backgroundColor: PALETTE.crimsonAlpha,
              borderColor: PALETTE.crimson,
              borderWidth: 1.5,
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const dsIdx = elements[0].datasetIndex;
            const idx = elements[0].index;
            const jur = chart.data.labels[idx];
            const isSim = dsIdx === 0;
            const cpVal = isSim ? 'Sim' : 'Não';
            const jurVal = jur.includes('Nacional') ? 'Nacional' : 'Internacional';
            navigateToTableWithFilter('cp_multi', { consultaPrevia: cpVal, jurisdicao: jurVal }, `Consulta Prévia: ${cpVal} (${jurVal})`);
          },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: PALETTE.textColor, font: { family: 'Inter', size: 11 } }
            }
          },
          scales: {
            x: defaultScaleOptions,
            y: { ...defaultScaleOptions, beginAtZero: true }
          }
        }
      });
    }

    // 4. Linha do Tempo da Litigiosidade (1993-2025)
    if (ctxTemporal) {
      state.charts.temporal = new Chart(ctxTemporal, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Julgados por Ano',
            data: [],
            borderColor: PALETTE.cyan,
            backgroundColor: PALETTE.cyanAlpha,
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const idx = elements[0].index;
            const ano = chart.data.labels[idx];
            navigateToTableWithFilter('ano', ano, `Ano de Julgamento: ${ano}`);
          },
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: defaultScaleOptions,
            y: { ...defaultScaleOptions, beginAtZero: true }
          }
        }
      });
    }

    // 5. Gráfico de Regiões Brasileiras (Clique interativo por Macrorregião: Nordeste = 49 processos!)
    if (ctxRegioes) {
      state.charts.regioes = new Chart(ctxRegioes, {
        type: 'bar',
        data: {
          labels: ['Nordeste', 'Centro-Oeste', 'Sul', 'Sudeste', 'Norte'],
          datasets: [{
            label: 'Processos',
            data: [0, 0, 0, 0, 0],
            backgroundColor: [PALETTE.goldAlpha, PALETTE.purpleAlpha, PALETTE.blueAlpha, PALETTE.cyanAlpha, PALETTE.emeraldAlpha],
            borderColor: [PALETTE.gold, PALETTE.purple, PALETTE.blue, PALETTE.cyan, PALETTE.emerald],
            borderWidth: 1.5,
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const idx = elements[0].index;
            const regiao = chart.data.labels[idx];
            navigateToTableWithFilter('regiao', regiao, `Região: ${regiao}`);
          },
          plugins: { legend: { display: false } },
          scales: {
            x: { ...defaultScaleOptions, beginAtZero: true },
            y: defaultScaleOptions
          }
        }
      });
    }

    // 6. Gráfico de Estados-Parte da Corte IDH
    if (ctxSIDH) {
      state.charts.sidh = new Chart(ctxSIDH, {
        type: 'bar',
        data: {
          labels: [],
          datasets: [{
            label: 'Casos Contenciosos no SIDH',
            data: [],
            backgroundColor: PALETTE.goldAlpha,
            borderColor: PALETTE.gold,
            borderWidth: 1.5,
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const idx = elements[0].index;
            const pais = chart.data.labels[idx];
            navigateToTableWithFilter('estadoParte', pais, `Corte IDH / Estado-Parte: ${pais}`);
          },
          plugins: { legend: { display: false } },
          scales: {
            x: { ...defaultScaleOptions, beginAtZero: true },
            y: defaultScaleOptions
          }
        }
      });
    }

    // 7. Gráfico de Assuntos Temáticos
    if (ctxAssuntos) {
      state.charts.assuntos = new Chart(ctxAssuntos, {
        type: 'doughnut',
        data: {
          labels: ['Território & Posse', 'Licenciamento & Impacto', 'Infração Ambiental', 'Demarcação & Outros'],
          datasets: [{
            data: [0, 0, 0, 0],
            backgroundColor: [PALETTE.goldAlpha, PALETTE.cyanAlpha, PALETTE.crimsonAlpha, PALETTE.purpleAlpha],
            borderColor: '#070a12',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onHover: handleHoverCursor,
          onClick: (event, elements, chart) => {
            if (!elements || elements.length === 0) return;
            const idx = elements[0].index;
            const assunto = chart.data.labels[idx];
            let query = 'posse';
            if (assunto.includes('Licenc')) query = 'licenciamento';
            else if (assunto.includes('Infra')) query = 'infração';
            else if (assunto.includes('Demarca')) query = 'demarcação';
            navigateToTableWithFilter('search', query, `Assunto: ${assunto}`);
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: PALETTE.textColor, font: { family: 'Inter', size: 11 } }
            }
          },
          cutout: '60%'
        }
      });
    }

    // Interatividade nos Cards de KPI no topo do Dashboard
    initKPIClickHandlers();
  }

  function initKPIClickHandlers() {
    const kpiCards = document.querySelectorAll('.kpi-card');
    if (kpiCards.length >= 7) {
      // KPI 1: Volume Total -> Reseta filtros e exibe acervo completo na tabela
      kpiCards[0].addEventListener('click', () => {
        resetFilters();
        switchTab('tab-tabela');
      });
      // KPI 2: Acolhimento Terras Indígenas -> Filtra 'Sim'
      kpiCards[1].addEventListener('click', () => {
        navigateToTableWithFilter('terrasIndigenas', 'Sim', 'Terras Indígenas: Acolhimento Favorável');
      });
      // KPI 3: Diálogo com SIDH -> Filtra 'Sim'
      kpiCards[2].addEventListener('click', () => {
        navigateToTableWithFilter('refInternacional', 'Sim', 'Controle de Convencionalidade: Diálogo com SIDH');
      });
      // KPI 4: Consulta Prévia -> Filtra 'Sim'
      kpiCards[3].addEventListener('click', () => {
        navigateToTableWithFilter('consultaPrevia', 'Sim', 'Consulta Prévia: Garantida (OIT 169)');
      });
      // KPI 5: Tribunal com Maior Volume (STJ) -> Filtra 'STJ'
      kpiCards[4].addEventListener('click', () => {
        navigateToTableWithFilter('tribunal', 'STJ', 'Tribunal: STJ');
      });
      // KPI 6: Dispersão Federativa / Foco Nordeste -> Filtra 'Nordeste'
      kpiCards[5].addEventListener('click', () => {
        navigateToTableWithFilter('regiao', 'Nordeste', 'Região: Nordeste');
      });
      // KPI 7: Conformidade Operacional -> Exibe tabela
      kpiCards[6].addEventListener('click', () => {
        switchTab('tab-tabela');
      });
    }
  }
  // 9. Atualizar Dados dos Gráficos
  function updateChartsData(recs) {
    // 1. Tribunais
    const tribs = { 'STJ': 0, 'STF': 0, 'TRF-5': 0, 'Corte IDH': 0 };
    recs.forEach(r => {
      if (tribs[r.tribunalClean] !== undefined) tribs[r.tribunalClean]++;
    });
    if (state.charts.tribunais) {
      state.charts.tribunais.data.datasets[0].data = [
        tribs['STJ'], tribs['STF'], tribs['TRF-5'], tribs['Corte IDH']
      ];
      state.charts.tribunais.update();
    }

    // 2. Convencionalidade (apenas nacional)
    let convNao = 0, convSim = 0, convGen = 0;
    recs.filter(r => r.tipoJurisdicao === 'Nacional').forEach(r => {
      if (r.refInternacionalClean === 'Sim') convSim++;
      else if (r.refInternacionalClean === 'Menção Genérica') convGen++;
      else convNao++;
    });
    if (state.charts.convencionalidade) {
      state.charts.convencionalidade.data.datasets[0].data = [convNao, convSim, convGen];
      state.charts.convencionalidade.update();
    }

    // 3. Consulta Prévia Comparativa
    let nacCPSim = 0, nacCPNao = 0, intCPSim = 0, intCPNao = 0;
    recs.forEach(r => {
      if (r.tipoJurisdicao === 'Nacional') {
        if (r.consultaPreviaClean === 'Sim') nacCPSim++;
        else nacCPNao++;
      } else {
        if (r.consultaPreviaClean === 'Sim') intCPSim++;
        else intCPNao++;
      }
    });
    if (state.charts.cp) {
      state.charts.cp.data.datasets[0].data = [nacCPSim, intCPSim];
      state.charts.cp.data.datasets[1].data = [nacCPNao, intCPNao];
      state.charts.cp.update();
    }

    // 4. Linha Temporal
    const yearCounts = {};
    recs.forEach(r => {
      if (r.anoClean) {
        yearCounts[r.anoClean] = (yearCounts[r.anoClean] || 0) + 1;
      }
    });
    const sortedYrs = Object.keys(yearCounts).map(Number).sort((a, b) => a - b);
    if (state.charts.temporal) {
      state.charts.temporal.data.labels = sortedYrs;
      state.charts.temporal.data.datasets[0].data = sortedYrs.map(y => yearCounts[y]);
      state.charts.temporal.update();
    }

    // 5. Regiões Brasileiras
    const regCounts = { 'Nordeste': 0, 'Centro-Oeste': 0, 'Sul': 0, 'Sudeste': 0, 'Norte': 0 };
    recs.filter(r => r.tipoJurisdicao === 'Nacional').forEach(r => {
      if (regCounts[r.regiaoClean] !== undefined) regCounts[r.regiaoClean]++;
    });
    if (state.charts.regioes) {
      state.charts.regioes.data.datasets[0].data = [
        regCounts['Nordeste'], regCounts['Centro-Oeste'], regCounts['Sul'], regCounts['Sudeste'], regCounts['Norte']
      ];
      state.charts.regioes.update();
    }

    // 6. Estados-Parte SIDH
    const sidhStates = {};
    recs.filter(r => r.tipoJurisdicao === 'Internacional').forEach(r => {
      const ep = r.estadoClean || 'Outros';
      sidhStates[ep] = (sidhStates[ep] || 0) + 1;
    });
    const sortedStates = Object.keys(sidhStates).sort((a, b) => sidhStates[b] - sidhStates[a]);
    if (state.charts.sidh) {
      state.charts.sidh.data.labels = sortedStates;
      state.charts.sidh.data.datasets[0].data = sortedStates.map(s => sidhStates[s]);
      state.charts.sidh.update();
    }

    // 7. Assuntos Temáticos
    let tPosse = 0, tLicenc = 0, tInfracao = 0, tOutros = 0;
    recs.forEach(r => {
      const a = (r.assunto || '').toLowerCase();
      if (a.includes('posse') || a.includes('territ') || a.includes('propriedade ancestral')) tPosse++;
      else if (a.includes('licenciamento') || a.includes('usina') || a.includes('estudo')) tLicenc++;
      else if (a.includes('infração') || a.includes('ibama') || a.includes('multa') || a.includes('crime')) tInfracao++;
      else tOutros++;
    });
    if (state.charts.assuntos) {
      state.charts.assuntos.data.datasets[0].data = [tPosse, tLicenc, tInfracao, tOutros];
      state.charts.assuntos.update();
    }
  }

  // 10. Renderizar Tabela Analítica Paginada (com Fontes e Ações Rápidas)
  function renderTable() {
    const tableBody = document.getElementById('table-body');
    const tableCount = document.getElementById('table-records-count');
    const pageIndicator = document.getElementById('page-indicator');
    const btnPrev = document.getElementById('btn-prev-page');
    const btnNext = document.getElementById('btn-next-page');

    const recs = state.filteredRecords;
    const total = recs.length;
    const { page, pageSize } = state.pagination;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    // Ajustar página caso exceda
    if (state.pagination.page > totalPages) state.pagination.page = totalPages;

    const startIdx = (state.pagination.page - 1) * pageSize;
    const pageRecords = recs.slice(startIdx, startIdx + pageSize);

    if (tableCount) {
      tableCount.textContent = `Exibindo ${pageRecords.length > 0 ? startIdx + 1 : 0} a ${Math.min(startIdx + pageSize, total)} de ${total} julgados (${allRecords.length} no total)`;
    }
    if (pageIndicator) {
      pageIndicator.textContent = `Página ${state.pagination.page} de ${totalPages}`;
    }

    if (btnPrev) btnPrev.disabled = state.pagination.page <= 1;
    if (btnNext) btnNext.disabled = state.pagination.page >= totalPages;

    if (!tableBody) return;
    tableBody.innerHTML = '';

    if (pageRecords.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center; padding: 48px 20px; color: var(--text-muted);">
            <div style="font-size:24px; margin-bottom:8px;">🔍</div>
            <strong style="color:var(--text-secondary); display:block; margin-bottom:4px;">Nenhuma decisão judicial encontrada</strong>
            Tente ajustar os filtros ou limpar o termo de busca.
          </td>
        </tr>
      `;
      return;
    }

    pageRecords.forEach(rec => {
      const tr = document.createElement('tr');
      tr.addEventListener('click', () => openModal(rec));

      // Badge de Tribunal
      let tribBadgeClass = 'badge-neutral';
      if (rec.tribunalClean === 'STF') tribBadgeClass = 'badge-stf';
      if (rec.tribunalClean === 'STJ') tribBadgeClass = 'badge-stj';
      if (rec.tribunalClean === 'TRF-5') tribBadgeClass = 'badge-trf5';
      if (rec.tribunalClean === 'Corte IDH') tribBadgeClass = 'badge-sidh';

      // Badge de TI
      const tiBadge = rec.terrasIndigenasClean === 'Sim'
        ? '<span class="badge badge-yes">Sim</span>'
        : '<span class="badge badge-no">Não</span>';

      // Badge de Diálogo SIDH
      const sidhBadge = rec.refInternacionalClean.startsWith('Sim')
        ? '<span class="badge badge-yes">Sim</span>'
        : (rec.refInternacionalClean === 'Menção Genérica'
          ? '<span class="badge badge-neutral">Genérica</span>'
          : '<span class="badge badge-no">Não</span>');

      // Links e Ações Rápidas
      const links = extractVerifiableLinks(rec);

      tr.innerHTML = `
        <td><span class="badge ${tribBadgeClass}">${escapeHtml(rec.tribunalClean)}</span></td>
        <td style="font-family: var(--font-mono); font-weight:600; color:#fff;">${escapeHtml(rec.processo || rec.caso || '-')}</td>
        <td>${escapeHtml(String(rec.anoClean || rec.ano || '-'))}</td>
        <td>${escapeHtml(rec.estadoClean || '-')}</td>
        <td style="max-width:300px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(rec.assunto || '')}">
          ${escapeHtml(rec.assunto || '-')}
        </td>
        <td>${tiBadge}</td>
        <td>${sidhBadge}</td>
        <td style="text-align:center; white-space:nowrap;" onclick="event.stopPropagation();">
          <a href="${escapeHtml(links.tribunalOfficial)}" target="_blank" rel="noopener noreferrer" class="table-action-link" title="Tribunal Oficial (Consulta Processual)">🏛️</a>
          <a href="${escapeHtml(links.newsLink)}" target="_blank" rel="noopener noreferrer" class="table-action-link" title="Notícia / Cobertura do Julgado">📰</a>
          <button class="table-btn-detail" title="Ver Ficha Técnica Completa" onclick="window.openRecordModal('${escapeHtml(String(rec.id))}');">🔍</button>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    // Eventos de Paginação
    if (btnPrev && !btnPrev.dataset.bound) {
      btnPrev.dataset.bound = 'true';
      btnPrev.addEventListener('click', () => {
        if (state.pagination.page > 1) {
          state.pagination.page--;
          renderTable();
        }
      });
    }

    if (btnNext && !btnNext.dataset.bound) {
      btnNext.dataset.bound = 'true';
      btnNext.addEventListener('click', () => {
        const tPages = Math.ceil(state.filteredRecords.length / state.pagination.pageSize);
        if (state.pagination.page < tPages) {
          state.pagination.page++;
          renderTable();
        }
      });
    }
  }

  // Helper Global para abrir modal por ID a partir da tabela
  window.openRecordModal = function(id) {
    const rec = allRecords.find(r => String(r.id) === String(id));
    if (rec) openModal(rec);
  };

  // 11. Modal de Detalhes do Julgado (Upgraded com ABNT, Notícias e Links Verificáveis)
  function initModal() {
    const overlay = document.getElementById('modal-overlay');
    const closeBtn = document.getElementById('modal-close-btn');
    const btnCopyABNT = document.getElementById('btn-modal-copy-abnt');
    const btnTribunalLink = document.getElementById('btn-modal-tribunal-link');
    const btnJurisprudencia = document.getElementById('btn-modal-jurisprudencia');
    const btnNews = document.getElementById('btn-modal-news');
    const btnCopyProcesso = document.getElementById('btn-modal-copy-processo');

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }
    if (overlay) {
      overlay.addEventListener('click', e => {
        if (e.target === overlay) closeModal();
      });
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeModal();
    });

    // Ações da Action Bar do Modal
    if (btnCopyABNT) {
      btnCopyABNT.addEventListener('click', () => {
        if (!state.currentModalRecord) return;
        const abnt = generateABNTCitation(state.currentModalRecord);
        navigator.clipboard.writeText(abnt).then(() => {
          const originalText = btnCopyABNT.innerHTML;
          btnCopyABNT.innerHTML = '✅ Citação ABNT Copiada!';
          btnCopyABNT.classList.add('btn-copied-state');
          setTimeout(() => {
            btnCopyABNT.innerHTML = originalText;
            btnCopyABNT.classList.remove('btn-copied-state');
          }, 2000);
        });
      });
    }

    // Os links <a> (btnTribunalLink, btnJurisprudencia, btnNews) são atualizados nativamente com href e target="_blank" no openModal()

    if (btnCopyProcesso) {
      btnCopyProcesso.addEventListener('click', () => {
        if (!state.currentModalRecord) return;
        const proc = state.currentModalRecord.processo || state.currentModalRecord.caso || '';
        navigator.clipboard.writeText(proc).then(() => {
          const originalText = btnCopyProcesso.innerHTML;
          btnCopyProcesso.innerHTML = '✅ Nº Copiado!';
          btnCopyProcesso.classList.add('btn-copied-state');
          setTimeout(() => {
            btnCopyProcesso.innerHTML = originalText;
            btnCopyProcesso.classList.remove('btn-copied-state');
          }, 2000);
        });
      });
    }
  }

  function openModal(rec) {
    state.currentModalRecord = rec;
    const overlay = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body-content');
    const badgeTrib = document.getElementById('modal-tribunal-badge');
    const titleText = document.getElementById('modal-title-text');
    if (!overlay || !body) return;

    // Atualizar links nativos na barra de topo do modal
    const btnTopTrib = document.getElementById('btn-modal-tribunal-link');
    if (btnTopTrib) btnTopTrib.href = links.tribunalOfficial;

    const btnTopJur = document.getElementById('btn-modal-jurisprudencia');
    if (btnTopJur) btnTopJur.href = links.jurisprudencia;

    const btnTopNews = document.getElementById('btn-modal-news');
    if (btnTopNews) btnTopNews.href = links.newsLink;

    // Atualizar Header do Modal
    if (badgeTrib) {
      badgeTrib.textContent = rec.tribunalClean;
      let badgeClass = 'badge-neutral';
      if (rec.tribunalClean === 'STF') badgeClass = 'badge-stf';
      if (rec.tribunalClean === 'STJ') badgeClass = 'badge-stj';
      if (rec.tribunalClean === 'TRF-5') badgeClass = 'badge-trf5';
      if (rec.tribunalClean === 'Corte IDH') badgeClass = 'badge-sidh';
      badgeTrib.className = `badge ${badgeClass}`;
    }
    if (titleText) {
      titleText.textContent = rec.processo || rec.caso || 'Decisão Judicial';
    }

    const team = getResearcherTeam(rec);
    const links = extractVerifiableLinks(rec);
    const abntCitation = generateABNTCitation(rec);

    body.innerHTML = `
      <!-- Seção 1: Painel de Hiperlinks Verificáveis & Notícias -->
      <div style="background: rgba(14, 165, 233, 0.08); border: 1px solid rgba(14, 165, 233, 0.25); border-radius: 8px; padding: 14px 16px; margin-bottom: 6px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 10px;">
          <span style="font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--cyan-primary);">
            🌐 Hiperlinks Verificáveis & Fontes da Decisão
          </span>
          <span style="font-size: 11px; color: var(--text-muted);">Fontes oficiais abrem em nova aba</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px;">
          <a href="${escapeHtml(links.tribunalOfficial)}" target="_blank" rel="noopener noreferrer" class="source-link-card" title="Acessar página de consulta processual no Tribunal Oficial">
            <span class="source-link-icon">🏛️</span>
            <div>
              <strong style="display:block; font-size:12px; color:#fff;">Tribunal Oficial</strong>
              <small style="color:var(--text-secondary); font-size:11px;">Consulta Pública / PJe / STJ / STF</small>
            </div>
          </a>
          <a href="${escapeHtml(links.jurisprudencia)}" target="_blank" rel="noopener noreferrer" class="source-link-card" title="Acessar repositório de jurisprudência ou inteiro teor da decisão">
            <span class="source-link-icon">⚖️</span>
            <div>
              <strong style="display:block; font-size:12px; color:#fff;">Inteiro Teor / SCON</strong>
              <small style="color:var(--text-secondary); font-size:11px;">Ementa, Acórdão ou Sentença</small>
            </div>
          </a>
          <a href="${escapeHtml(links.newsLink)}" target="_blank" rel="noopener noreferrer" class="source-link-card" title="Ver notícias ou repercussão jornalística do julgamento">
            <span class="source-link-icon">📰</span>
            <div>
              <strong style="display:block; font-size:12px; color:#fff;">Notícias do Julgamento</strong>
              <small style="color:var(--text-secondary); font-size:11px;">Cobertura de imprensa / Portal do Tribunal</small>
            </div>
          </a>
          <a href="https://www.google.com/search?q=${encodeURIComponent((rec.tribunalClean || '') + ' ' + (rec.processo || rec.caso || '') + ' terras indígenas agroecologia')}" target="_blank" rel="noopener noreferrer" class="source-link-card" title="Pesquisa acadêmica e doutrinária sobre o caso">
            <span class="source-link-icon">📚</span>
            <div>
              <strong style="display:block; font-size:12px; color:#fff;">Doutrina & Repercussão</strong>
              <small style="color:var(--text-secondary); font-size:11px;">Impacto socioambiental e repercussão</small>
            </div>
          </a>
        </div>
      </div>

      <!-- Seção 2: Identificação Processual -->
      <div class="detail-row">
        <span class="detail-label">Tribunal / Corte</span>
        <span class="detail-value"><strong>${escapeHtml(rec.tribunalClean)}</strong> (${escapeHtml(rec.tipoJurisdicao)} · ${escapeHtml(rec.jurisdicao)})</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Nº Processo / Caso</span>
        <span class="detail-value" style="font-family: var(--font-mono); font-size:14px; font-weight:700; color: var(--cyan-primary);">
          ${escapeHtml(rec.processo || rec.caso || 'N/I')}
        </span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Ano / Temporalidade</span>
        <span class="detail-value">${escapeHtml(String(rec.anoClean || rec.ano || 'N/I'))}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Estado / País</span>
        <span class="detail-value">${escapeHtml(rec.estadoClean || rec.estadoParte || 'N/I')} (${escapeHtml(rec.regiaoClean || 'N/I')})</span>
      </div>

      <!-- Seção 3: Mérito Socioambiental & Direitos Indígenas -->
      <div class="detail-row">
        <span class="detail-label">Assunto Ambiental</span>
        <span class="detail-value" style="font-weight:600; color:var(--text-primary);">${escapeHtml(rec.assunto || 'Sem descrição cadastrada')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Terras Indígenas</span>
        <span class="detail-value">
          ${rec.terrasIndigenasClean === 'Sim' ? '<span class="badge badge-yes">Favorável (Acolheu)</span> ' : '<span class="badge badge-no">Não Acolheu</span> '}
          ${escapeHtml(rec.terrasIndigenas || 'N/I')}
        </span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Consulta Prévia (Conv. 169 OIT)</span>
        <span class="detail-value">
          ${rec.consultaPreviaClean === 'Sim' ? '<span class="badge badge-yes">Sim (Garantida)</span> ' : '<span class="badge badge-no">Não / Não Apreciada</span> '}
          ${escapeHtml(rec.consultaPrevia_infoAmbiental || 'N/I')}
        </span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Litisconsórcio / Partes</span>
        <span class="detail-value">${escapeHtml(rec.litisconsorcio || 'N/I')}</span>
      </div>

      <!-- Seção 4: Diálogo com o Sistema Interamericano (SIDH) -->
      <div class="detail-row">
        <span class="detail-label">Diálogo com SIDH</span>
        <span class="detail-value">
          ${rec.refInternacionalClean.startsWith('Sim') ? '<span class="badge badge-yes">Diálogo Efetivo (Controle de Convencionalidade)</span> ' : (rec.refInternacionalClean === 'Menção Genérica' ? '<span class="badge badge-neutral">Menção Genérica</span> ' : '<span class="badge badge-no">Sem Menção ao SIDH</span> ')}
          ${escapeHtml(rec.refJurisprudenciaInternacional || rec.refInternacionalClean || 'N/I')}
        </span>
      </div>

      <!-- Seção 5: Metadados da Coleta e Autoria -->
      <div style="background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 8px; padding: 12px 16px; margin: 4px 0;">
        <div style="font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--gold-primary); margin-bottom: 6px;">
          🔬 Metadados Científicos & Autoria
        </div>
        <div style="display:grid; grid-template-columns: 150px 1fr; gap:6px; font-size:12px; margin-bottom:4px;">
          <span style="color:var(--text-muted); font-weight:600;">Autoria do Dashboard:</span>
          <span style="color:var(--gold-primary); font-weight:700;">Lucas Alves Pereira, extensionista aSIDH</span>
        </div>
        <div style="display:grid; grid-template-columns: 150px 1fr; gap:6px; font-size:12px; margin-bottom:4px;">
          <span style="color:var(--text-muted); font-weight:600;">Núcleo Institucional:</span>
          <span>aSIDH (Faculdade de Direito do Recife - FDR/UFPE)</span>
        </div>
        <div style="display:grid; grid-template-columns: 150px 1fr; gap:6px; font-size:12px; margin-bottom:4px;">
          <span style="color:var(--text-muted); font-weight:600;">Projeto / Edital:</span>
          <span>Projeto Solano Trindade · EDITAL nº 21/2024-FACEPE</span>
        </div>
        <div style="display:grid; grid-template-columns: 150px 1fr; gap:6px; font-size:12px;">
          <span style="color:var(--text-muted); font-weight:600;">Termos de Busca:</span>
          <span style="font-style:italic; color:var(--text-secondary);">${escapeHtml(rec.termosBusca || 'String padrão do Edital Solano Trindade')}</span>
        </div>
      </div>

      <!-- Seção 6: Citação Acadêmica ABNT NBR 6023 -->
      <div style="background: rgba(255, 255, 255, 0.03); border: 1px dashed var(--border-subtle); border-radius: 8px; padding: 12px 16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-secondary);">
            📖 Citação ABNT NBR 6023 Pronta para Artigos & Petições
          </span>
          <button id="btn-copy-inline-abnt" class="btn btn-ghost" style="padding:2px 8px; font-size:11px;" title="Copiar citação">Copiar</button>
        </div>
        <p id="inline-abnt-text" style="font-family: var(--font-mono); font-size: 11.5px; color: var(--text-secondary); line-height: 1.6; margin: 0; user-select: all;">
          ${escapeHtml(abntCitation)}
        </p>
      </div>
    `;

    // Botão de cópia rápida inline
    const btnInlineAbnt = document.getElementById('btn-copy-inline-abnt');
    if (btnInlineAbnt) {
      btnInlineAbnt.addEventListener('click', () => {
        navigator.clipboard.writeText(abntCitation).then(() => {
          btnInlineAbnt.textContent = '✅ Copiado!';
          setTimeout(() => { btnInlineAbnt.textContent = 'Copiar'; }, 2000);
        });
      });
    }

    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  // Mapeamento de Equipes por Tribunal
  function getResearcherTeam(rec) {
    return 'aSIDH';
  }

  // Gerador de Citação ABNT NBR 6023
  function generateABNTCitation(rec) {
    if (rec.tipoJurisdicao === 'Internacional') {
      const ep = rec.estadoParte || rec.estadoClean || 'OEA';
      const ano = rec.anoClean || rec.ano || 's.d.';
      const caso = rec.caso || rec.processo || 'Caso Indígena';
      return `CORTE INTERAMERICANA DE DIREITOS HUMANOS (Corte IDH). Caso ${caso}. Sentença de Mérito, Reparações e Custas. ${ep}, ${ano}. Acervo Empírico: aSIDH (Faculdade de Direito do Recife - FDR/UFPE).`;
    }
    const tribName = rec.tribunalClean === 'STF'
      ? 'Supremo Tribunal Federal'
      : (rec.tribunalClean === 'STJ'
        ? 'Superior Tribunal de Justiça'
        : 'Tribunal Regional Federal da 5ª Região');
    const proc = rec.processo || 's.n.';
    const ano = rec.anoClean || rec.ano || 's.d.';
    const assunto = rec.assunto ? `Assunto: ${rec.assunto}. ` : '';
    const uf = rec.estadoClean && rec.estadoClean !== 'N/I' ? `Jurisdição: ${rec.estadoClean}. ` : '';
    return `BRASIL. ${tribName}. Processo nº ${proc}. ${assunto}${uf}Julgamento/Publicação: ${ano}. Acervo Empírico: aSIDH (Faculdade de Direito do Recife - FDR/UFPE).`;
  }

  // Extração inteligente de links verificáveis oficiais, jurisprudência e notícias
  // Extração de hiperlinks verificáveis oficiais, jurisprudência e notícias jornalísticas
  function extractVerifiableLinks(rec) {
    const trib = rec.tribunalClean || '';
    const proc = (rec.processo || rec.caso || '').trim();
    const cleanProc = proc.replace(/[^ws.-]/gi, ' ').trim();
    const links = {
      tribunalOfficial: '',
      jurisprudencia: '',
      newsLink: '',
      fontesDoutrinarias: 'https://www.ufpe.br/fdr'
    };

    if (trib === 'STJ') {
      const matchClassNum = proc.match(/([A-Za-z]+)\s*(\d+)/);
      const classNum = matchClassNum ? `${matchClassNum[1]} ${matchClassNum[2]}` : proc;
      const matchReg = proc.match(/(\d{4}\/\d{7}-\d)/);
      const reg = matchReg ? matchReg[1] : '';

      // STJ Links: Direcionamento direto sem bloqueio WAF 403
      if (proc.includes('650728') || proc.includes('650.728')) {
        links.tribunalOfficial = 'https://www.stj.jus.br';
        links.jurisprudencia = 'https://www.google.com/search?q=STJ+REsp+650728+acordao+inteiro+teor';
        links.newsLink = 'https://www.google.com/search?q=STJ+REsp+650728+dano+moral+coletivo+ambiental+noticia';
      } else {
        links.tribunalOfficial = 'https://www.stj.jus.br';
        links.jurisprudencia = `https://www.google.com/search?q=${encodeURIComponent('STJ ' + classNum + ' inteiro teor acordao')}`;
        links.newsLink = `https://www.google.com/search?q=${encodeURIComponent('STJ ' + classNum + ' noticia terras indigenas agroecologia')}`;
      }
    } else if (trib === 'STF') {
      const matchClassNum = proc.match(/([A-Za-z]+)\s*(\d+)/);
      const classe = matchClassNum ? matchClassNum[1] : 'RE';
      const numero = matchClassNum ? matchClassNum[2] : proc;

      if (proc.includes('1017365') || proc.includes('1.017.365')) {
        // Marco Temporal (Leading Case STF / Tema 1031)
        links.tribunalOfficial = 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=1031';
        links.jurisprudencia = 'https://jurisprudencia.stf.jus.br/pages/search?classeNumeroIncidente=RE%201017365';
        links.newsLink = 'https://www.google.com/search?q=STF+RE+1017365+marco+temporal+julgamento+noticia';
      } else if (proc.includes('709')) {
        // ADPF 709 (COVID-19 em Terras Indígenas)
        links.tribunalOfficial = 'https://portal.stf.jus.br/processos/detalhe.asp?incidente=5952986';
        links.jurisprudencia = 'https://jurisprudencia.stf.jus.br/pages/search?classeNumeroIncidente=ADPF%20709';
        links.newsLink = 'https://www.google.com/search?q=STF+ADPF+709+povos+indigenas+covid+noticia';
      } else if (proc.includes('3388')) {
        // Raposa Serra do Sol
        links.tribunalOfficial = 'https://portal.stf.jus.br/processos/detalhe.asp?incidente=2273934';
        links.jurisprudencia = 'https://jurisprudencia.stf.jus.br/pages/search?classeNumeroIncidente=Pet%203388';
        links.newsLink = 'https://www.google.com/search?q=STF+Pet+3388+Raposa+Serra+do+Sol+demarcacao+noticia';
      } else if (proc.includes('312')) {
        // Reserva Nonoai
        links.tribunalOfficial = 'https://portal.stf.jus.br/processos/detalhe.asp?incidente=1587895';
        links.jurisprudencia = 'https://jurisprudencia.stf.jus.br/pages/search?classeNumeroIncidente=ACO%20312';
        links.newsLink = 'https://www.google.com/search?q=STF+ACO+312+Nonoai+reserva+indigena+noticia';
      } else {
        links.tribunalOfficial = `https://portal.stf.jus.br/processos/listarProcessos.asp?classe=${encodeURIComponent(classe)}&numeroProcesso=${encodeURIComponent(numero)}`;
        links.jurisprudencia = `https://jurisprudencia.stf.jus.br/pages/search?classeNumeroIncidente=${encodeURIComponent(proc)}`;
        links.newsLink = `https://www.google.com/search?q=${encodeURIComponent('STF ' + proc + ' noticia terras indigenas')}`;
      }
    } else if (trib === 'TRF-5') {
      const cleanCNJ = proc.replace(/[^\d.-]/g, '');
      links.tribunalOfficial = 'https://pje.trf5.jus.br/pje/ConsultaPublica/listView.seam';
      links.jurisprudencia = `https://www.google.com/search?q=${encodeURIComponent('TRF5 ' + (cleanCNJ || proc) + ' inteiro teor acordao jurisprudencia')}`;
      links.newsLink = `https://www.google.com/search?q=${encodeURIComponent('TRF5 ' + (cleanCNJ || proc) + ' noticia indigena')}`;
    } else if (trib === 'Corte IDH') {
      const matchSerie = proc.match(/(?:S[eé]rie C|Serie C)\s*(?:No\.|N°|nº)?\s*(\d+)/i);
      const serieNum = matchSerie ? matchSerie[1] : '';

      if (proc.toLowerCase().includes('xucuru') || proc.toLowerCase().includes('xukuru') || serieNum === '346') {
        links.tribunalOfficial = 'https://www.corteidh.or.cr/docs/casos/articulos/seriec_346_por.pdf';
        links.jurisprudencia = 'https://www.corteidh.or.cr/cf/jurisprudencia2/ficha_tecnica.cfm?nId_Ficha=476&lang=pt';
        links.newsLink = 'https://www.google.com/search?q=Corte+Interamericana+Povo+Xukuru+sentenca+noticia+MPF';
      } else if (serieNum === '400' || proc.toLowerCase().includes('lhaka')) {
        links.tribunalOfficial = 'https://www.corteidh.or.cr/docs/casos/articulos/seriec_400_esp.pdf';
        links.jurisprudencia = 'https://www.corteidh.or.cr/cf/jurisprudencia2/ficha_tecnica.cfm?nId_Ficha=1943';
        links.newsLink = 'https://www.google.com/search?q=Corte+Interamericana+Lhaka+Honhat+Argentina+sentenca+noticia';
      } else if (serieNum === '511' || proc.toLowerCase().includes('oroya')) {
        links.tribunalOfficial = 'https://www.corteidh.or.cr/docs/casos/articulos/seriec_511_esp.pdf';
        links.jurisprudencia = 'https://www.corteidh.or.cr/cf/jurisprudencia2/ficha_tecnica.cfm?nId_Ficha=2186';
        links.newsLink = 'https://www.google.com/search?q=Corte+Interamericana+Comunidad+La+Oroya+Peru+sentencia+noticia';
      } else if (serieNum === '172' || proc.toLowerCase().includes('saramaka')) {
        links.tribunalOfficial = 'https://www.corteidh.or.cr/tablas/fichas/saramaka.pdf';
        links.jurisprudencia = 'https://www.corteidh.or.cr/jurisprudencia.cfm';
        links.newsLink = 'https://www.google.com/search?q=Corte+Interamericana+Pueblo+Saramaka+Surinam+sentencia+noticia';
      } else if (serieNum === '79' || proc.toLowerCase().includes('awas')) {
        links.tribunalOfficial = 'https://www.corteidh.or.cr/tablas/fichas/awastingni.pdf';
        links.jurisprudencia = 'https://www.corteidh.or.cr/jurisprudencia.cfm';
        links.newsLink = 'https://www.google.com/search?q=Corte+Interamericana+Comunidad+Mayagna+Awas+Tingni+sentencia+noticia';
      } else if (serieNum) {
        links.tribunalOfficial = `https://www.corteidh.or.cr/docs/casos/articulos/seriec_${serieNum}_esp.pdf`;
        links.jurisprudencia = 'https://www.corteidh.or.cr/jurisprudencia.cfm';
        links.newsLink = `https://www.google.com/search?q=${encodeURIComponent('Corte Interamericana de Direitos Humanos ' + proc + ' sentenca noticia')}`;
      } else {
        links.tribunalOfficial = 'https://www.corteidh.or.cr/jurisprudencia.cfm';
        links.jurisprudencia = 'https://www.corteidh.or.cr/casos_in_camera.cfm';
        links.newsLink = `https://www.google.com/search?q=${encodeURIComponent('Corte Interamericana ' + proc + ' noticia')}`;
      }
    } else {
      links.tribunalOfficial = `https://www.google.com/search?q=${encodeURIComponent(proc + ' ' + trib)}`;
      links.jurisprudencia = `https://www.google.com/search?q=${encodeURIComponent(trib + ' ' + proc + ' acordao')}`;
      links.newsLink = `https://www.google.com/search?q=${encodeURIComponent('noticia ' + trib + ' ' + proc)}`;
    }

    return links;
  }

  // Link Oficial de Pesquisa Processual no Tribunal (retrocompatibilidade)
  function getTribunalSearchUrl(rec) {
    return extractVerifiableLinks(rec).tribunalOfficial;
  }

  // 12. Exportação CSV, JSON e Impressão
  function initExportAndPrint() {
    const btnExportCSV = document.getElementById('btn-export-csv');
    const btnExportJSON = document.getElementById('btn-export-json');
    const btnPrint = document.getElementById('btn-print-report');

    if (btnExportCSV) {
      btnExportCSV.addEventListener('click', exportToCSV);
    }
    if (btnExportJSON) {
      btnExportJSON.addEventListener('click', exportToJSON);
    }
    if (btnPrint) {
      btnPrint.addEventListener('click', () => {
        window.print();
      });
    }
  }

  function exportToCSV() {
    const recs = state.filteredRecords;
    if (recs.length === 0) {
      alert('Nenhum dado selecionado para exportação.');
      return;
    }

    const headers = [
      'ID', 'Jurisdição', 'Tribunal', 'Processo / Caso', 'Ano', 'Estado / País', 'Região',
      'Assunto Ambiental', 'Consulta Prévia', 'Direito Indígena', 'Litisconsórcio', 'Diálogo Internacional', 'Dupla Pesquisador'
    ];

    const rows = recs.map(r => [
      r.id || '',
      r.tipoJurisdicao || '',
      r.tribunalClean || '',
      `"${(r.processo || r.caso || '').replace(/"/g, '""')}"`,
      r.anoClean || r.ano || '',
      r.estadoClean || '',
      r.regiaoClean || '',
      `"${(r.assunto || '').replace(/"/g, '""')}"`,
      `"${(r.consultaPrevia_infoAmbiental || '').replace(/"/g, '""')}"`,
      `"${(r.terrasIndigenas || '').replace(/"/g, '""')}"`,
      `"${(r.litisconsorcio || '').replace(/"/g, '""')}"`,
      `"${(r.refJurisprudenciaInternacional || '').replace(/"/g, '""')}"`,
      `"${getResearcherTeam(r).replace(/"/g, '""')}"`
    ]);

    // UTF-8 com BOM (\uFEFF) para compatibilidade nativa com Microsoft Excel
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Jurisprudencia_Solano_Trindade_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function exportToJSON() {
    const recs = state.filteredRecords;
    if (recs.length === 0) {
      alert('Nenhum dado selecionado para exportação.');
      return;
    }

    const jsonPayload = {
      metadata: {
        ...rawData.metadata,
        totalFiltrados: recs.length,
        dataExportacao: new Date().toISOString()
      },
      decisoes: recs.map(r => ({
        ...r,
        duplaPesquisador: getResearcherTeam(r),
        citacaoABNT: generateABNTCitation(r)
      }))
    };

    const jsonString = JSON.stringify(jsonPayload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Jurisprudencia_Solano_Trindade_Filtrado_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

})();
