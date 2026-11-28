/**
 * KioscoControl - Utilidades, Audio, Notificaciones y Formateo
 */

const Utils = {
    // Formatear a moneda argentina ($ 1.500 o $ 1.500,50)
    formatCurrency(amount) {
        const num = Number(amount) || 0;
        return '$ ' + num.toLocaleString('es-AR', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });
    },

    // Formatear fecha y hora
    formatDateTime(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    formatDate(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    },

    formatTime(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleTimeString('es-AR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Generador de sonidos con Web Audio API (cero dependencias de archivos externos)
    playSound(type = 'beep') {
        const cfg = window.appStore?.getConfig();
        if (cfg && cfg.soundEnabled === false) return;

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            if (type === 'beep') {
                // Sonido corto de escaneo de código de barras
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1200, ctx.currentTime);
                gain.gain.setValueAtTime(0.15, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.08);
            } else if (type === 'success') {
                // Campanita de venta exitosa (2 tonos ascendentes)
                const playTone = (freq, start, duration) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
                    gain.gain.setValueAtTime(0.2, ctx.currentTime + start);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + start + duration);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + start);
                    osc.stop(ctx.currentTime + start + duration);
                };
                playTone(587.33, 0, 0.12); // D5
                playTone(880, 0.1, 0.25);   // A5
            } else if (type === 'error') {
                // Alerta de error
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, ctx.currentTime);
                gain.gain.setValueAtTime(0.25, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.25);
            }
        } catch (e) {
            // Silencioso en caso de bloqueo por política de navegador antes de interacción
        }
    },

    // Sistema de notificaciones toast flotantes no bloqueantes
    toast(message, type = 'info', duration = 3000) {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-white text-sm font-medium transition-all duration-300 transform translate-y-[-10px] opacity-0 ${
            type === 'success' ? 'bg-emerald-600' :
            type === 'error' ? 'bg-rose-600' :
            type === 'warning' ? 'bg-amber-600' :
            'bg-slate-800'
        }`;

        let iconSvg = '';
        if (type === 'success') {
            iconSvg = '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>';
        } else if (type === 'error') {
            iconSvg = '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
        } else {
            iconSvg = '<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
        }

        toast.innerHTML = `${iconSvg}<span>${message}</span>`;
        container.appendChild(toast);

        // Animar entrada
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-[-10px]', 'opacity-0');
            toast.classList.add('translate-y-0', 'opacity-100');
        });

        // Autodestruir
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-x-full');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    // Generador de ticket térmico imprimible para clientes
    printSaleTicket(sale) {
        const config = window.appStore.getConfig();
        const win = window.open('', '_blank', 'width=380,height=600');
        if (!win) {
            alert('Por favor permita las ventanas emergentes para imprimir comprobantes.');
            return;
        }

        let paymentLabel = 'EFECTIVO';
        if (sale.paymentMethod === 'mercadopago') paymentLabel = 'MERCADO PAGO';
        if (sale.paymentMethod === 'mixto') paymentLabel = 'MIXTO (EFVO + MP)';

        const itemsHtml = sale.items.map(it => `
            <tr>
                <td style="text-align: left; padding: 3px 0;">${it.quantity}x ${it.name}</td>
                <td style="text-align: right; padding: 3px 0;">${Utils.formatCurrency(it.subtotal)}</td>
            </tr>
        `).join('');

        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Ticket #${sale.id.slice(-6)}</title>
            <style>
                body {
                    font-family: 'Courier New', Courier, monospace;
                    font-size: 13px;
                    line-height: 1.3;
                    margin: 0;
                    padding: 15px;
                    color: #000;
                    width: 280px;
                }
                .text-center { text-align: center; }
                .text-right { text-align: right; }
                .bold { font-weight: bold; }
                .divider { border-top: 1px dashed #000; margin: 8px 0; }
                table { width: 100%; border-collapse: collapse; font-size: 12px; }
                @media print {
                    @page { margin: 0; }
                    body { padding: 10px; width: 100%; }
                }
            </style>
        </head>
        <body>
            <div class="text-center">
                <div class="bold" style="font-size: 16px;">${config.kioskName}</div>
                <div>${config.address || ''}</div>
                <div>Tel: ${config.phone || '-'}</div>
                <div class="divider"></div>
                <div>COMPROBANTE DE VENTA</div>
                <div>Ticket: <strong>#${sale.id.slice(-6).toUpperCase()}</strong></div>
                <div>Fecha: ${Utils.formatDateTime(sale.date)}</div>
                <div>Atendió: ${sale.userName || 'Caja'}</div>
                <div class="divider"></div>
            </div>

            <table>
                <thead>
                    <tr style="border-bottom: 1px solid #000;">
                        <th style="text-align: left; padding-bottom: 4px;">Detalle</th>
                        <th style="text-align: right; padding-bottom: 4px;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>

            <div class="divider"></div>

            <table>
                <tr class="bold" style="font-size: 15px;">
                    <td>TOTAL:</td>
                    <td class="text-right">${Utils.formatCurrency(sale.total)}</td>
                </tr>
                <tr>
                    <td>Forma de Pago:</td>
                    <td class="text-right bold">${paymentLabel}</td>
                </tr>
                ${sale.paymentMethod === 'efectivo' && sale.cashReceived > 0 ? `
                <tr>
                    <td>Abona con:</td>
                    <td class="text-right">${Utils.formatCurrency(sale.cashReceived)}</td>
                </tr>
                <tr>
                    <td>Su Vuelto:</td>
                    <td class="text-right bold">${Utils.formatCurrency(sale.changeGiven)}</td>
                </tr>
                ` : ''}
                ${sale.paymentMethod === 'mercadopago' && sale.mpReference ? `
                <tr>
                    <td>Ref. Operación:</td>
                    <td class="text-right">${sale.mpReference}</td>
                </tr>
                ` : ''}
            </table>

            <div class="divider"></div>
            <div class="text-center" style="margin-top: 10px; font-size: 11px;">
                ${config.ticketMessage || '¡Gracias por su visita!'}
            </div>

            <script>
                window.onload = function() {
                    window.print();
                    setTimeout(function() { window.close(); }, 500);
                };
            </script>
        </body>
        </html>
        `;

        win.document.open();
        win.document.write(html);
        win.document.close();
    },

    // Generador de ticket de cierre de caja por turno
    printShiftClosingTicket(shiftSummary) {
        const config = window.appStore.getConfig();
        const shift = shiftSummary.shift;
        const win = window.open('', '_blank', 'width=400,height=700');
        if (!win) {
            alert('Por favor permita las ventanas emergentes para imprimir el cierre.');
            return;
        }

        const diff = shift.closingData.difference;
        let diffLabel = 'EXACTO ($0)';
        if (diff > 0) diffLabel = `SOBRANTE: +${Utils.formatCurrency(diff)}`;
        if (diff < 0) diffLabel = `FALTANTE: ${Utils.formatCurrency(diff)}`;

        const expensesHtml = shiftSummary.expenses.length > 0 ? 
            shiftSummary.expenses.map(e => `
                <tr>
                    <td>${Utils.formatTime(e.date)} - ${e.description || e.category}</td>
                    <td class="text-right">-${Utils.formatCurrency(e.amount)}</td>
                </tr>
            `).join('') :
            '<tr><td colspan="2" style="text-align: center; color: #666;">(Sin gastos en el turno)</td></tr>';

        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Cierre de Turno #${shift.id.slice(-6)}</title>
            <style>
                body {
                    font-family: 'Courier New', Courier, monospace;
                    font-size: 13px;
                    line-height: 1.3;
                    margin: 0;
                    padding: 15px;
                    color: #000;
                    width: 320px;
                }
                .text-center { text-align: center; }
                .text-right { text-align: right; }
                .bold { font-weight: bold; }
                .divider { border-top: 1px dashed #000; margin: 8px 0; }
                table { width: 100%; border-collapse: collapse; font-size: 12px; margin: 4px 0; }
                .badge { padding: 3px 6px; border: 1px solid #000; font-weight: bold; display: inline-block; }
                @media print {
                    @page { margin: 0; }
                    body { padding: 10px; width: 100%; }
                }
            </style>
        </head>
        <body>
            <div class="text-center">
                <div class="bold" style="font-size: 16px;">${config.kioskName}</div>
                <div class="divider"></div>
                <div class="bold" style="font-size: 14px;">ACTA DE CIERRE DE TURNO</div>
                <div>Turno ID: <strong>#${shift.id.slice(-6).toUpperCase()}</strong></div>
                <div>Responsable: <strong>${shift.userName}</strong></div>
                <div>Apertura: ${Utils.formatDateTime(shift.openedAt)}</div>
                <div>Cierre: ${Utils.formatDateTime(shift.closedAt)}</div>
                <div class="divider"></div>
            </div>

            <table>
                <tr>
                    <td>(+) Fondo Inicial de Caja:</td>
                    <td class="text-right bold">${Utils.formatCurrency(shift.closingData.initialCash)}</td>
                </tr>
                <tr>
                    <td>(+) Ventas en EFECTIVO:</td>
                    <td class="text-right bold">${Utils.formatCurrency(shift.closingData.totalCashSales)}</td>
                </tr>
                <tr>
                    <td>(-) Gastos de Salida (Efectivo):</td>
                    <td class="text-right bold text-danger">-${Utils.formatCurrency(shift.closingData.totalExpensesCash)}</td>
                </tr>
                <tr style="border-top: 1px solid #000; font-size: 13px;">
                    <td class="bold">(=) EFECTIVO TEÓRICO EN CAJA:</td>
                    <td class="text-right bold">${Utils.formatCurrency(shift.closingData.expectedCash)}</td>
                </tr>
            </table>

            <div class="divider"></div>

            <table>
                <tr style="font-size: 14px;">
                    <td class="bold">EFECTIVO REAL CONTADO:</td>
                    <td class="text-right bold">${Utils.formatCurrency(shift.closingData.actualCash)}</td>
                </tr>
                <tr>
                    <td class="bold">DIFERENCIA DE CAJA:</td>
                    <td class="text-right bold">${diffLabel}</td>
                </tr>
            </table>

            <div class="divider"></div>

            <div class="bold">DIGITAL / MERCADO PAGO:</div>
            <table>
                <tr>
                    <td>Ventas registradas por Mercado Pago:</td>
                    <td class="text-right bold">${Utils.formatCurrency(shift.closingData.totalMPSales)}</td>
                </tr>
                <tr style="font-size: 11px; color: #555;">
                    <td colspan="2">* El dinero ingresó directamente a la cuenta digital.</td>
                </tr>
            </table>

            <div class="divider"></div>

            <div class="bold">RESUMEN GENERAL:</div>
            <table>
                <tr>
                    <td>Total Operaciones de Venta:</td>
                    <td class="text-right">${shift.closingData.salesCount}</td>
                </tr>
                <tr class="bold">
                    <td>TOTAL GENERAL VENDIDO:</td>
                    <td class="text-right">${Utils.formatCurrency(shift.closingData.totalSales)}</td>
                </tr>
            </table>

            <div class="divider"></div>
            <div class="bold">DETALLE DE GASTOS / SALIDAS:</div>
            <table>
                ${expensesHtml}
            </table>

            ${shift.notes ? `
            <div class="divider"></div>
            <div><strong>Observaciones del empleado:</strong></div>
            <div style="font-style: italic; margin-top: 4px;">"${shift.notes}"</div>
            ` : ''}

            <div class="divider" style="margin-top: 25px;"></div>
            <div style="margin-top: 40px; text-align: center;">
                ______________________________<br>
                Firma Empleado: ${shift.userName}
            </div>

            <script>
                window.onload = function() {
                    window.print();
                    setTimeout(function() { window.close(); }, 500);
                };
            </script>
        </body>
        </html>
        `;

        win.document.open();
        win.document.write(html);
        win.document.close();
    },

    // Exportador de tablas a archivo CSV compatible con Excel en Español
    exportToExcelCSV(filename, rows, headers) {
        // UTF-8 BOM para que Excel en Windows reconozca caracteres y tildes en español
        let csvContent = "\uFEFF";
        
        // Encabezados
        csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(";") + "\r\n";

        // Filas
        rows.forEach(row => {
            const line = row.map(val => {
                const clean = String(val ?? '').replace(/"/g, '""');
                return `"${clean}"`;
            }).join(";");
            csvContent += line + "\r\n";
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `${filename}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }
};

window.Utils = Utils;
