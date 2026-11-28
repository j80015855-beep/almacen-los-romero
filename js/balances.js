/**
 * KioscoControl - Módulo de Balances y Métricas Financieras (Dueño)
 * Balances Diario, Semanal y Mensual con desglose de Efectivo vs Mercado Pago
 */

class BalancesController {
    constructor() {
        this.selectedPeriod = 'daily'; // 'daily', 'weekly', 'monthly'
        this.currentDate = new Date();
        this.paymentChart = null;
        this.evolutionChart = null;

        this.initElements();
        this.bindEvents();
    }

    initElements() {
        // Selector de período
        this.periodSelectorBtns = document.querySelectorAll('.balance-period-btn');
        this.datePicker = document.getElementById('balance-date-picker');
        this.periodTitle = document.getElementById('balance-period-title');

        // Tarjetas KPI
        this.kpiTotalSales = document.getElementById('kpi-total-sales');
        this.kpiTotalCash = document.getElementById('kpi-total-cash');
        this.kpiTotalMP = document.getElementById('kpi-total-mp');
        this.kpiTotalExpenses = document.getElementById('kpi-total-expenses');
        this.kpiNetProfit = document.getElementById('kpi-net-profit');
        this.kpiSalesCount = document.getElementById('kpi-sales-count');
        this.cashPercentDisplay = document.getElementById('kpi-cash-percent');
        this.mpPercentDisplay = document.getElementById('kpi-mp-percent');

        // Tabla de ventas detallada
        this.salesTableBody = document.getElementById('balance-sales-table-body');
        this.salesSearchInput = document.getElementById('balance-sales-search');
        this.exportBtn = document.getElementById('balance-export-excel-btn');
        this.printBalanceBtn = document.getElementById('balance-print-btn');
    }

    bindEvents() {
        this.periodSelectorBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectedPeriod = btn.dataset.period;
                this.periodSelectorBtns.forEach(b => {
                    if (b.dataset.period === this.selectedPeriod) {
                        b.classList.add('bg-blue-600', 'text-white', 'shadow-sm');
                        b.classList.remove('bg-slate-100', 'text-slate-600', 'hover:bg-slate-200');
                    } else {
                        b.classList.remove('bg-blue-600', 'text-white', 'shadow-sm');
                        b.classList.add('bg-slate-100', 'text-slate-600', 'hover:bg-slate-200');
                    }
                });
                this.render();
            });
        });

        if (this.datePicker) {
            this.datePicker.value = new Date().toISOString().slice(0, 10);
            this.datePicker.addEventListener('change', (e) => {
                if (e.target.value) {
                    const parts = e.target.value.split('-');
                    this.currentDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                    this.render();
                }
            });
        }

        if (this.salesSearchInput) {
            this.salesSearchInput.addEventListener('input', () => {
                this.renderSalesTable();
            });
        }

        if (this.exportBtn) {
            this.exportBtn.addEventListener('click', () => {
                this.exportBalanceCSV();
            });
        }

        if (this.printBalanceBtn) {
            this.printBalanceBtn.addEventListener('click', () => {
                this.printBalanceReport();
            });
        }
    }

    render() {
        const metrics = window.appStore.getBalanceMetrics(this.selectedPeriod, this.currentDate);
        this.currentMetrics = metrics;

        // Actualizar título del período
        let label = 'Balance Diario';
        if (this.selectedPeriod === 'weekly') label = 'Balance Semanal (Últimos 7 días)';
        if (this.selectedPeriod === 'monthly') label = `Balance Mensual (${this.currentDate.toLocaleString('es-AR', { month: 'long', year: 'numeric' })})`;
        if (this.periodTitle) this.periodTitle.textContent = label;

        // Actualizar KPIs
        if (this.kpiTotalSales) this.kpiTotalSales.textContent = Utils.formatCurrency(metrics.totalSales);
        if (this.kpiTotalCash) this.kpiTotalCash.textContent = Utils.formatCurrency(metrics.totalCash);
        if (this.kpiTotalMP) this.kpiTotalMP.textContent = Utils.formatCurrency(metrics.totalMercadoPago);
        if (this.kpiTotalExpenses) this.kpiTotalExpenses.textContent = Utils.formatCurrency(metrics.totalExpenses);
        if (this.kpiNetProfit) {
            this.kpiNetProfit.textContent = Utils.formatCurrency(metrics.netProfit);
            if (metrics.netProfit >= 0) {
                this.kpiNetProfit.className = 'text-2xl font-black text-emerald-600';
            } else {
                this.kpiNetProfit.className = 'text-2xl font-black text-rose-600';
            }
        }
        if (this.kpiSalesCount) this.kpiSalesCount.textContent = `${metrics.salesCount} ventas realizadas`;

        // Porcentajes Efectivo vs MP
        const totalPayments = (metrics.totalCash + metrics.totalMercadoPago) || 1;
        const cashPct = Math.round((metrics.totalCash / totalPayments) * 100);
        const mpPct = 100 - cashPct;

        if (this.cashPercentDisplay) this.cashPercentDisplay.textContent = `${cashPct}% del total`;
        if (this.mpPercentDisplay) this.mpPercentDisplay.textContent = `${mpPct}% del total`;

        this.renderCharts(metrics);
        this.renderSalesTable();
    }

    renderCharts(metrics) {
        // 1. Gráfico de Métodos de Pago (Doughnut Chart)
        const paymentCanvas = document.getElementById('chart-payment-methods');
        if (paymentCanvas && window.Chart) {
            if (this.paymentChart) this.paymentChart.destroy();

            const hasData = metrics.totalCash > 0 || metrics.totalMercadoPago > 0;
            const dataValues = hasData ? [metrics.totalCash, metrics.totalMercadoPago] : [1, 0];
            const dataColors = hasData ? ['#10b981', '#0ea5e9'] : ['#e2e8f0', '#cbd5e1'];

            this.paymentChart = new Chart(paymentCanvas, {
                type: 'doughnut',
                data: {
                    labels: ['Efectivo', 'Mercado Pago'],
                    datasets: [{
                        data: dataValues,
                        backgroundColor: dataColors,
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => {
                                    if (!hasData) return 'Sin operaciones en este período';
                                    const val = ctx.raw || 0;
                                    return ` ${ctx.label}: ${Utils.formatCurrency(val)}`;
                                }
                            }
                        }
                    },
                    cutout: '65%'
                }
            });
        }

        // 2. Gráfico de Comparativa Ventas vs Gastos vs Ganancia (Bar Chart)
        const summaryCanvas = document.getElementById('chart-summary-bars');
        if (summaryCanvas && window.Chart) {
            if (this.evolutionChart) this.evolutionChart.destroy();

            this.evolutionChart = new Chart(summaryCanvas, {
                type: 'bar',
                data: {
                    labels: ['Facturación', 'Gastos Salida', 'Costo Mercad.', 'Ganancia Neta'],
                    datasets: [{
                        data: [
                            metrics.totalSales,
                            metrics.totalExpenses,
                            metrics.totalCost,
                            metrics.netProfit
                        ],
                        backgroundColor: [
                            '#3b82f6', // Azul Ventas
                            '#f43f5e', // Rojo Gastos
                            '#f59e0b', // Ámbar Costo
                            '#10b981'  // Verde Ganancia
                        ],
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => ` ${Utils.formatCurrency(ctx.raw)}`
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: (v) => Utils.formatCurrency(v)
                            }
                        }
                    }
                }
            });
        }
    }

    renderSalesTable() {
        if (!this.salesTableBody || !this.currentMetrics) return;

        const term = this.salesSearchInput?.value?.toLowerCase().trim() || '';
        const sales = this.currentMetrics.sales.filter(s => {
            if (!term) return true;
            const matchId = s.id.toLowerCase().includes(term);
            const matchUser = s.userName && s.userName.toLowerCase().includes(term);
            const matchMethod = s.paymentMethod && s.paymentMethod.toLowerCase().includes(term);
            const matchItems = s.items && s.items.some(i => i.name.toLowerCase().includes(term));
            return matchId || matchUser || matchMethod || matchItems;
        });

        if (sales.length === 0) {
            this.salesTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="py-8 text-center text-slate-400">
                        No hay ventas registradas en el período seleccionado.
                    </td>
                </tr>
            `;
            return;
        }

        this.salesTableBody.innerHTML = sales.map(s => {
            let paymentBadge = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">EFECTIVO</span>`;
            if (s.paymentMethod === 'mercadopago') {
                paymentBadge = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-sky-100 text-sky-800">MERCADO PAGO</span>`;
            } else if (s.paymentMethod === 'mixto') {
                paymentBadge = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800">MIXTO</span>`;
            }

            const itemsSummary = s.items.map(it => `${it.quantity}x ${it.name}`).join(', ');

            let totalDisplay = `<span class="font-black text-slate-900">${Utils.formatCurrency(s.total)}</span>`;
            if (s.status === 'cancelled') {
                totalDisplay = `
                    <span class="font-bold text-slate-400 line-through block">${Utils.formatCurrency(s.total)}</span>
                    <span class="text-[10px] font-black text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 inline-block mt-0.5">ANULADA</span>
                `;
            }

            return `
                <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100 text-sm ${s.status === 'cancelled' ? 'opacity-60 bg-slate-50/50' : ''}">
                    <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        ${Utils.formatDateTime(s.date)}
                    </td>
                    <td class="py-3 px-4 font-mono text-xs text-slate-500">
                        #${s.id.slice(-6).toUpperCase()}
                    </td>
                    <td class="py-3 px-4">
                        <div class="font-medium text-slate-800">${s.userName}</div>
                    </td>
                    <td class="py-3 px-4">
                        <div class="max-w-[220px] truncate text-slate-600 text-xs" title="${itemsSummary}">
                            ${itemsSummary}
                        </div>
                    </td>
                    <td class="py-3 px-4 text-center">
                        ${paymentBadge}
                    </td>
                    <td class="py-3 px-4 text-right">
                        ${totalDisplay}
                    </td>
                    <td class="py-3 px-4 text-right">
                        <div class="flex items-center justify-end gap-1.5">
                            <button class="px-2 py-1 text-xs rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold btn-reprint-sale" data-id="${s.id}">
                                Ticket
                            </button>
                            ${s.status === 'cancelled'
                                ? `<span class="text-[10px] text-rose-500 font-semibold italic">Devuelto</span>`
                                : `<button class="px-2 py-1 text-xs rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200 btn-cancel-sale" data-id="${s.id}" title="Anular venta y reponer stock al inventario">
                                    ✕ Anular
                                </button>`
                            }
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        this.salesTableBody.querySelectorAll('.btn-reprint-sale').forEach(btn => {
            btn.addEventListener('click', () => {
                const sale = this.currentMetrics.sales.find(s => s.id === btn.dataset.id);
                if (sale) Utils.printSaleTicket(sale);
            });
        });

        this.salesTableBody.querySelectorAll('.btn-cancel-sale').forEach(btn => {
            btn.addEventListener('click', () => {
                const saleId = btn.dataset.id;
                const sale = window.appStore.getSales().find(s => s.id === saleId);
                if (!sale) return;

                const confirmCancel = confirm(`¿Está seguro de anular la venta #${sale.id.slice(-6).toUpperCase()} por ${Utils.formatCurrency(sale.total)}?\n\nAcciones automáticas:\n✓ Se repondrá el stock de cada artículo vendido.\n✓ Se descontará del dinero en caja y de los balances del día.`);
                if (!confirmCancel) return;

                try {
                    window.appStore.cancelSale(saleId);
                    Utils.playSound('success');
                    Utils.toast(`Venta #${sale.id.slice(-6).toUpperCase()} anulada. ¡Stock devuelto al inventario!`, 'success', 3500);
                    this.render();
                    window.posController?.render();
                    window.inventoryController?.render();
                    window.shiftsController?.renderHistory?.();
                    window.appController?.refreshHeaderStats();
                } catch (err) {
                    Utils.toast(err.message || 'Error al anular venta', 'error');
                }
            });
        });
    }

    exportBalanceCSV() {
        if (!this.currentMetrics) return;

        const headers = ['Fecha y Hora', 'Ticket #', 'Cajero', 'Método de Pago', 'Detalle Artículos', 'Monto Total ($)'];
        const rows = this.currentMetrics.sales.map(s => [
            Utils.formatDateTime(s.date),
            s.id.slice(-6).toUpperCase(),
            s.userName,
            s.paymentMethod.toUpperCase(),
            s.items.map(i => `${i.quantity}x ${i.name}`).join('; '),
            s.total
        ]);

        // Fila de resumen al final
        rows.push(['---', '---', '---', '---', '---', '---']);
        rows.push(['RESUMEN DEL PERÍODO', '', '', '', '', '']);
        rows.push(['Total Ventas', '', '', '', '', this.currentMetrics.totalSales]);
        rows.push(['Total Efectivo', '', '', '', '', this.currentMetrics.totalCash]);
        rows.push(['Total Mercado Pago', '', '', '', '', this.currentMetrics.totalMercadoPago]);
        rows.push(['Total Gastos Salida', '', '', '', '', this.currentMetrics.totalExpenses]);
        rows.push(['Ganancia Neta Estimada', '', '', '', '', this.currentMetrics.netProfit]);

        Utils.exportToExcelCSV(`Balance_${this.selectedPeriod}_${new Date().toISOString().slice(0, 10)}`, rows, headers);
        Utils.toast('Balance exportado a Excel/CSV exitosamente', 'success');
    }

    printBalanceReport() {
        if (!this.currentMetrics) return;
        const config = window.appStore.getConfig();
        const m = this.currentMetrics;

        const win = window.open('', '_blank', 'width=750,height=900');
        if (!win) {
            alert('Por favor habilite ventanas emergentes para imprimir.');
            return;
        }

        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Informe de Balance - ${config.kioskName}</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 25px; color: #1e293b; font-size: 13px; }
                .header { text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 12px; margin-bottom: 20px; }
                h1 { margin: 0 0 5px 0; font-size: 22px; color: #1e3a8a; }
                .grid { display: flex; gap: 15px; margin-bottom: 20px; }
                .card { flex: 1; padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; }
                .card h4 { margin: 0 0 5px 0; font-size: 11px; text-transform: uppercase; color: #64748b; }
                .card .val { font-size: 18px; font-weight: bold; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
                th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
                th { background: #f1f5f9; }
                .text-right { text-align: right; }
                .bold { font-weight: bold; }
                @media print {
                    @page { margin: 1.5cm; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>${config.kioskName}</h1>
                <div>INFORME DE BALANCE Y CIERRE COMERCIAL</div>
                <div>Período: <strong>${this.selectedPeriod.toUpperCase()}</strong> | Generado: ${Utils.formatDateTime(new Date().toISOString())}</div>
            </div>

            <div class="grid">
                <div class="card">
                    <h4>Total Ventas</h4>
                    <div class="val" style="color: #2563eb;">${Utils.formatCurrency(m.totalSales)}</div>
                    <small>${m.salesCount} operaciones</small>
                </div>
                <div class="card">
                    <h4>Total Efectivo</h4>
                    <div class="val" style="color: #059669;">${Utils.formatCurrency(m.totalCash)}</div>
                </div>
                <div class="card">
                    <h4>Mercado Pago</h4>
                    <div class="val" style="color: #0284c7;">${Utils.formatCurrency(m.totalMercadoPago)}</div>
                </div>
                <div class="card">
                    <h4>Gastos de Salida</h4>
                    <div class="val" style="color: #dc2626;">-${Utils.formatCurrency(m.totalExpenses)}</div>
                </div>
                <div class="card">
                    <h4>Ganancia Neta Est.</h4>
                    <div class="val" style="color: #10b981;">${Utils.formatCurrency(m.netProfit)}</div>
                </div>
            </div>

            <h3>Detalle de Ventas Registradas</h3>
            <table>
                <thead>
                    <tr>
                        <th>Fecha</th>
                        <th>Ticket #</th>
                        <th>Cajero</th>
                        <th>Detalle</th>
                        <th>Método</th>
                        <th class="text-right">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${m.sales.map(s => `
                        <tr>
                            <td>${Utils.formatDateTime(s.date)}</td>
                            <td>#${s.id.slice(-6).toUpperCase()}</td>
                            <td>${s.userName}</td>
                            <td>${s.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}</td>
                            <td>${s.paymentMethod.toUpperCase()}</td>
                            <td class="text-right bold">${Utils.formatCurrency(s.total)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <script>
                window.onload = function() {
                    window.print();
                };
            </script>
        </body>
        </html>
        `;

        win.document.open();
        win.document.write(html);
        win.document.close();
    }
}

window.BalancesController = BalancesController;
