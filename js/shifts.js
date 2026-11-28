/**
 * KioscoControl - Módulo de Turnos, Gastos de Salida y Cierre de Caja
 */

class ShiftsController {
    constructor() {
        this.initElements();
        this.bindEvents();
    }

    initElements() {
        // Modal Apertura de Turno
        this.openShiftModal = document.getElementById('modal-open-shift');
        this.openShiftForm = document.getElementById('form-open-shift');
        this.openShiftCloseBtn = document.getElementById('modal-open-shift-close');
        this.openShiftSubmitBtn = document.getElementById('btn-open-shift-submit');
        this.openShiftUserSpan = document.getElementById('open-shift-user-name');
        this.initialCashInput = document.getElementById('open-shift-initial-cash');

        // Modal de Registro de Gastos de Salida
        this.expenseModal = document.getElementById('modal-expense');
        this.expenseForm = document.getElementById('form-expense');
        this.expenseCloseBtn = document.getElementById('modal-expense-close');
        this.expenseCancelBtn = document.getElementById('expense-cancel-btn');
        this.expenseAmountInput = document.getElementById('expense-amount');
        this.expenseCategorySelect = document.getElementById('expense-category');
        this.expenseDescriptionInput = document.getElementById('expense-description');
        this.expenseShiftInfo = document.getElementById('expense-shift-info');

        // Modal / Vista de Cierre de Caja por Turno
        this.closeShiftModal = document.getElementById('modal-close-shift');
        this.closeShiftForm = document.getElementById('form-close-shift');
        this.closeShiftCloseBtn = document.getElementById('modal-close-shift-close');
        this.closeShiftCancelBtn = document.getElementById('close-shift-cancel-btn');
        
        // Elementos del resumen de cierre
        this.closingEmployeeDisplay = document.getElementById('close-shift-employee');
        this.closingOpenTimeDisplay = document.getElementById('close-shift-opentime');
        this.closingInitialCashDisplay = document.getElementById('close-shift-initial-cash');
        this.closingCashSalesDisplay = document.getElementById('close-shift-cash-sales');
        this.closingMPSalesDisplay = document.getElementById('close-shift-mp-sales');
        this.closingExpensesDisplay = document.getElementById('close-shift-expenses');
        this.closingExpectedCashDisplay = document.getElementById('close-shift-expected-cash');
        this.closingActualCashInput = document.getElementById('close-shift-actual-cash');
        this.closingDifferenceDisplay = document.getElementById('close-shift-diff-display');
        this.closingDifferenceContainer = document.getElementById('close-shift-diff-container');
        this.closingNotesInput = document.getElementById('close-shift-notes');

        // Botones de acción rápida en cabecera o vistas
        this.btnNewExpense = document.getElementById('btn-header-expense');
        this.btnCloseShift = document.getElementById('btn-header-close-shift');

        // Tabla de cierres históricos (vista de Dueño)
        this.shiftsHistoryTableBody = document.getElementById('shifts-history-table-body');
        this.expensesHistoryTableBody = document.getElementById('expenses-history-table-body');
    }

    bindEvents() {
        // Apertura de turno submit y click
        const handleOpenShift = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            try {
                const session = window.appStore.currentSession;
                const user = (session && session.user)
                    ? session.user
                    : (window.appStore.getUsers().find(u => u.role === 'owner') || { id: 'usr_owner', name: 'Gabriel' });

                const rawVal = this.initialCashInput ? this.initialCashInput.value : '5000';
                const initialCash = Math.max(0, parseFloat(rawVal) || 0);

                window.appStore.openShift(user.id, user.name, initialCash);

                Utils.toast(`¡Caja abierta con fondo de ${Utils.formatCurrency(initialCash)}!`, 'success');
                if (this.openShiftModal) {
                    this.openShiftModal.classList.add('hidden');
                }
                window.appController?.refreshHeaderStats?.();
                window.posController?.render?.();
            } catch (err) {
                console.error('Error al abrir turno:', err);
                if (this.openShiftModal) {
                    this.openShiftModal.classList.add('hidden');
                }
            }
        };

        if (this.openShiftForm) {
            this.openShiftForm.addEventListener('submit', handleOpenShift);
        }
        if (this.openShiftSubmitBtn) {
            this.openShiftSubmitBtn.addEventListener('click', (e) => {
                handleOpenShift(e);
            });
        }
        if (this.openShiftCloseBtn) {
            this.openShiftCloseBtn.addEventListener('click', () => {
                if (this.openShiftModal) this.openShiftModal.classList.add('hidden');
            });
        }

        // Abrir modal de gastos
        if (this.btnNewExpense) {
            this.btnNewExpense.addEventListener('click', () => {
                this.openExpenseModal();
            });
        }
        if (this.expenseCloseBtn) {
            this.expenseCloseBtn.addEventListener('click', () => this.closeExpenseModal());
        }
        if (this.expenseCancelBtn) {
            this.expenseCancelBtn.addEventListener('click', () => this.closeExpenseModal());
        }

        // Submit de gasto de salida
        if (this.expenseForm) {
            this.expenseForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveExpense();
            });
        }

        // Abrir modal de cierre de turno
        if (this.btnCloseShift) {
            this.btnCloseShift.addEventListener('click', () => {
                this.openCloseShiftModal();
            });
        }
        if (this.closeShiftCloseBtn) {
            this.closeShiftCloseBtn.addEventListener('click', () => this.closeCloseShiftModal());
        }
        if (this.closeShiftCancelBtn) {
            this.closeShiftCancelBtn.addEventListener('click', () => this.closeCloseShiftModal());
        }

        // Cálculo dinámico de diferencia de caja mientras se cuenta el dinero físico
        if (this.closingActualCashInput) {
            this.closingActualCashInput.addEventListener('input', () => {
                this.recalculateClosingDifference();
            });
        }

        // Submit del cierre de turno
        if (this.closeShiftForm) {
            this.closeShiftForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.confirmCloseShift();
            });
        }
    }

    // ==============================================
    // GESTIÓN DE APERTURA DE TURNO
    // ==============================================
    checkOrPromptShift(user) {
        const activeShift = window.appStore.getActiveShift(user.id);
        if (!activeShift) {
            this.promptOpenShift(user);
            return false;
        }
        return true;
    }

    promptOpenShift(user) {
        if (!this.openShiftModal) return;
        this.openShiftUserSpan.textContent = user.name;
        this.initialCashInput.value = '5000'; // Sugerencia de fondo habitual
        this.openShiftModal.classList.remove('hidden');
        setTimeout(() => this.initialCashInput.focus(), 100);
    }

    // ==============================================
    // GASTOS DE SALIDA (SALIDAS DE CAJA)
    // ==============================================
    openExpenseModal() {
        const session = window.appStore.currentSession;
        if (!session || !session.user) return;

        const activeShift = window.appStore.getActiveShift(session.user.id);
        if (!activeShift) {
            Utils.toast('Debe tener un turno abierto para registrar salidas de caja', 'warning');
            return;
        }

        this.expenseShiftInfo.textContent = `Turno: ${session.user.name} (${Utils.formatTime(activeShift.openedAt)})`;
        if (this.expenseCategorySelect) {
            const expCategories = window.appStore.getExpenseCategories();
            this.expenseCategorySelect.innerHTML = expCategories.map(c => `<option value="${c}">${c}</option>`).join('');
        }
        this.expenseAmountInput.value = '';
        this.expenseDescriptionInput.value = '';
        this.expenseModal.classList.remove('hidden');
        setTimeout(() => this.expenseAmountInput.focus(), 100);
    }

    closeExpenseModal() {
        if (this.expenseModal) this.expenseModal.classList.add('hidden');
    }

    saveExpense() {
        const session = window.appStore.currentSession;
        const activeShift = window.appStore.getActiveShift(session?.user?.id);
        const amount = parseFloat(this.expenseAmountInput.value) || 0;
        const category = this.expenseCategorySelect.value;
        const description = this.expenseDescriptionInput.value.trim();
        const paymentSourceEl = document.querySelector('input[name="expense-payment-source"]:checked');
        const paymentSource = paymentSourceEl ? paymentSourceEl.value : 'efectivo';

        if (amount <= 0) {
            Utils.toast('El importe del gasto debe ser mayor a 0', 'warning');
            return;
        }
        if (!description) {
            Utils.toast('Ingrese el motivo o descripción del gasto (ej. Proveedor pan, hielo, etc.)', 'warning');
            return;
        }

        const expenseData = {
            shiftId: activeShift ? activeShift.id : null,
            userId: session.user.id,
            userName: session.user.name,
            amount: amount,
            category: category,
            description: description,
            paymentSource: paymentSource
        };

        window.appStore.recordExpense(expenseData);
        Utils.playSound('beep');
        const sourceLabel = paymentSource === 'transferencia' ? 'en transferencia' : 'en efectivo de caja';
        Utils.toast(`Gasto por ${Utils.formatCurrency(amount)} (${sourceLabel}) registrado`, 'success');
        this.closeExpenseModal();

        window.appController?.refreshHeaderStats();
        this.renderHistory();
    }

    // ==============================================
    // CIERRE DE CAJA POR TURNO
    // ==============================================
    openCloseShiftModal() {
        const session = window.appStore.currentSession;
        if (!session || !session.user) return;

        const activeShift = window.appStore.getActiveShift(session.user.id);
        if (!activeShift) {
            Utils.toast('No tiene un turno abierto actualmente para cerrar', 'warning');
            return;
        }

        const summary = window.appStore.getShiftSummary(activeShift.id);
        this.currentClosingSummary = summary;

        this.closingEmployeeDisplay.textContent = summary.shift.userName;
        this.closingOpenTimeDisplay.textContent = Utils.formatDateTime(summary.shift.openedAt);
        this.closingInitialCashDisplay.textContent = Utils.formatCurrency(summary.initialCash);
        this.closingCashSalesDisplay.textContent = Utils.formatCurrency(summary.totalCashSales);
        this.closingMPSalesDisplay.textContent = Utils.formatCurrency(summary.totalMPSales);
        this.closingExpensesDisplay.textContent = `-${Utils.formatCurrency(summary.totalExpensesCash)}`;
        this.closingExpectedCashDisplay.textContent = Utils.formatCurrency(summary.expectedCash);

        this.closingActualCashInput.value = '';
        this.closingNotesInput.value = '';
        this.recalculateClosingDifference();

        this.closeShiftModal.classList.remove('hidden');
        setTimeout(() => this.closingActualCashInput.focus(), 150);
    }

    closeCloseShiftModal() {
        if (this.closeShiftModal) this.closeShiftModal.classList.add('hidden');
    }

    recalculateClosingDifference() {
        if (!this.currentClosingSummary) return;

        const expected = this.currentClosingSummary.expectedCash;
        const actualStr = this.closingActualCashInput.value;
        const actual = parseFloat(actualStr);

        if (isNaN(actual) || actualStr === '') {
            this.closingDifferenceDisplay.textContent = 'Ingrese el monto contado';
            this.closingDifferenceContainer.className = 'p-3 rounded-xl border bg-slate-50 border-slate-200 text-slate-500 font-medium text-center';
            return;
        }

        const diff = actual - expected;

        if (Math.abs(diff) < 0.01) {
            this.closingDifferenceDisplay.textContent = '✓ CAJA EXACTA ($ 0 de diferencia)';
            this.closingDifferenceContainer.className = 'p-3 rounded-xl border bg-emerald-50 border-emerald-300 text-emerald-700 font-bold text-center';
        } else if (diff > 0) {
            this.closingDifferenceDisplay.textContent = `▲ SOBRANTE DE CAJA: +${Utils.formatCurrency(diff)}`;
            this.closingDifferenceContainer.className = 'p-3 rounded-xl border bg-blue-50 border-blue-300 text-blue-700 font-bold text-center';
        } else {
            this.closingDifferenceDisplay.textContent = `▼ FALTANTE DE CAJA: ${Utils.formatCurrency(diff)}`;
            this.closingDifferenceContainer.className = 'p-3 rounded-xl border bg-rose-50 border-rose-300 text-rose-700 font-bold text-center';
        }
    }

    confirmCloseShift() {
        if (!this.currentClosingSummary) return;

        const actualStr = this.closingActualCashInput.value;
        const actual = parseFloat(actualStr);
        if (isNaN(actual) || actual < 0) {
            Utils.toast('Debe ingresar el efectivo físico contado en la caja', 'warning');
            return;
        }

        const notes = this.closingNotesInput.value.trim();
        const shiftId = this.currentClosingSummary.shift.id;

        try {
            const closedShift = window.appStore.closeShift(shiftId, actual, notes);
            Utils.playSound('success');
            Utils.toast('¡Cierre de caja registrado exitosamente!', 'success');
            this.closeCloseShiftModal();

            // Preguntar para imprimir comprobante de cierre
            setTimeout(() => {
                const summaryForPrint = {
                    shift: closedShift,
                    expenses: this.currentClosingSummary.expenses
                };
                if (confirm('¿Desea imprimir el comprobante del cierre de caja?')) {
                    Utils.printShiftClosingTicket(summaryForPrint);
                }
            }, 150);

            // Cerrar la sesión del empleado para entregar la caja al siguiente turno
            setTimeout(() => {
                Utils.toast('Turno finalizado. Entregando caja...', 'info');
                window.appController?.logout();
            }, 800);

        } catch (err) {
            Utils.toast(err.message, 'error');
        }
    }

    // ==============================================
    // RENDERIZADO DE HISTORIAL DE CIERRES (DUEÑO)
    // ==============================================
    renderHistory() {
        this.renderShiftsTable();
        this.renderExpensesTable();
    }

    renderShiftsTable() {
        if (!this.shiftsHistoryTableBody) return;
        const shifts = window.appStore.getShifts();

        if (shifts.length === 0) {
            this.shiftsHistoryTableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="py-8 text-center text-slate-400">
                        No hay cierres de caja registrados aún.
                    </td>
                </tr>
            `;
            return;
        }

        this.shiftsHistoryTableBody.innerHTML = shifts.map(s => {
            const isOpen = s.status === 'open';
            const closing = s.closingData;

            let statusBadge = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 animate-pulse">TURNO EN CURSO</span>`;
            let diffBadge = '-';

            if (!isOpen && closing) {
                statusBadge = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700">CERRADO</span>`;
                const diff = closing.difference;
                if (Math.abs(diff) < 0.01) {
                    diffBadge = `<span class="text-xs font-bold text-emerald-600">Exacto</span>`;
                } else if (diff > 0) {
                    diffBadge = `<span class="text-xs font-bold text-blue-600">+${Utils.formatCurrency(diff)} (Sobrante)</span>`;
                } else {
                    diffBadge = `<span class="text-xs font-bold text-rose-600">${Utils.formatCurrency(diff)} (Faltante)</span>`;
                }
            }

            return `
                <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100 text-sm">
                    <td class="py-3 px-4 font-mono text-xs text-slate-500">
                        #${s.id.slice(-6).toUpperCase()}
                    </td>
                    <td class="py-3 px-4">
                        <div class="font-bold text-slate-800">${s.userName}</div>
                        <div class="text-[11px] text-slate-400">Inicio: ${Utils.formatDateTime(s.openedAt)}</div>
                        ${s.closedAt ? `<div class="text-[11px] text-slate-400">Fin: ${Utils.formatDateTime(s.closedAt)}</div>` : ''}
                    </td>
                    <td class="py-3 px-4 text-center">
                        ${statusBadge}
                    </td>
                    <td class="py-3 px-4 text-right font-medium text-slate-700">
                        ${Utils.formatCurrency(isOpen ? s.initialCash : closing.initialCash)}
                    </td>
                    <td class="py-3 px-4 text-right font-bold text-emerald-700">
                        ${isOpen ? 'En curso' : Utils.formatCurrency(closing.totalCashSales)}
                    </td>
                    <td class="py-3 px-4 text-right font-bold text-sky-700">
                        ${isOpen ? 'En curso' : Utils.formatCurrency(closing.totalMPSales)}
                    </td>
                    <td class="py-3 px-4 text-right font-bold text-rose-600">
                        ${isOpen ? '-' : '-' + Utils.formatCurrency(closing.totalExpensesCash)}
                    </td>
                    <td class="py-3 px-4 text-center">
                        ${diffBadge}
                    </td>
                    <td class="py-3 px-4 text-right">
                        ${!isOpen ? `
                            <button class="px-2.5 py-1 text-xs rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold btn-reprint-shift" data-id="${s.id}">
                                Ticket
                            </button>
                        ` : ''}
                    </td>
                </tr>
            `;
        }).join('');

        this.shiftsHistoryTableBody.querySelectorAll('.btn-reprint-shift').forEach(btn => {
            btn.addEventListener('click', () => {
                const shiftId = btn.dataset.id;
                const shift = window.appStore.getShifts().find(s => s.id === shiftId);
                if (shift) {
                    const expenses = window.appStore.getExpenses(e => e.shiftId === shiftId);
                    Utils.printShiftClosingTicket({ shift, expenses });
                }
            });
        });
    }

    renderExpensesTable() {
        if (!this.expensesHistoryTableBody) return;
        const expenses = window.appStore.getExpenses();

        if (expenses.length === 0) {
            this.expensesHistoryTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="py-8 text-center text-slate-400">
                        No hay gastos de salida registrados.
                    </td>
                </tr>
            `;
            return;
        }

        this.expensesHistoryTableBody.innerHTML = expenses.map(e => {
            const isCash = (!e.paymentSource || e.paymentSource === 'efectivo');
            return `
            <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100 text-sm">
                <td class="py-3 px-4 text-xs text-slate-500">
                    ${Utils.formatDateTime(e.date)}
                </td>
                <td class="py-3 px-4 font-medium text-slate-800">
                    ${e.userName}
                </td>
                <td class="py-3 px-4">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                        ${e.category}
                    </span>
                    <span class="ml-2 text-slate-600">${e.description}</span>
                </td>
                <td class="py-3 px-4">
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isCash ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }">
                        ${isCash ? '💵 Efectivo (Caja)' : '📱 Transferencia'}
                    </span>
                </td>
                <td class="py-3 px-4 text-right font-black text-rose-600">
                    -${Utils.formatCurrency(e.amount)}
                </td>
                <td class="py-3 px-4 text-right">
                    <button class="text-rose-500 hover:text-rose-700 text-xs underline btn-delete-expense" data-id="${e.id}">
                        Eliminar
                    </button>
                </td>
            </tr>
            `;
        }).join('');

        this.expensesHistoryTableBody.querySelectorAll('.btn-delete-expense').forEach(btn => {
            btn.addEventListener('click', () => {
                const session = window.appStore.currentSession;
                if (session?.user?.role !== 'owner') {
                    Utils.toast('Solo el Dueño puede anular gastos de salida históricos', 'error');
                    return;
                }
                if (confirm('¿Desea anular este gasto de salida?')) {
                    window.appStore.deleteExpense(btn.dataset.id);
                    Utils.toast('Gasto eliminado', 'info');
                    this.renderHistory();
                    window.appController?.refreshHeaderStats();
                }
            });
        });
    }
}

window.ShiftsController = ShiftsController;
