/**
 * KioscoControl - Módulo de Gestión de Perfil de Dueño y Perfiles de Empleados
 */

class UsersController {
    constructor() {
        this.editingUserId = null;
        this.initElements();
        this.bindEvents();
    }

    initElements() {
        // Formulario de Perfil de Dueño y Configuración
        this.ownerForm = document.getElementById('form-owner-profile');
        this.ownerKioskName = document.getElementById('cfg-kiosk-name');
        this.ownerName = document.getElementById('cfg-owner-name');
        this.ownerPhone = document.getElementById('cfg-owner-phone');
        this.ownerAddress = document.getElementById('cfg-owner-address');
        this.ownerPin = document.getElementById('cfg-owner-pin');
        this.ownerTicketMsg = document.getElementById('cfg-ticket-msg');
        this.ownerSoundToggle = document.getElementById('cfg-sound-toggle');
        this.ownerAutoDownload = document.getElementById('cfg-auto-download-close');
        this.ownerFirebaseUrl = document.getElementById('cfg-firebase-url');
        this.cloudBackupBadge = document.getElementById('cloud-backup-badge');
        this.btnTestCloud = document.getElementById('btn-test-cloud');
        this.btnRestoreCloud = document.getElementById('btn-restore-cloud');
        this.autoBackupsContainer = document.getElementById('auto-backups-container');
        this.btnBackupJson = document.getElementById('btn-backup-json');
        this.fileRestoreInput = document.getElementById('file-restore-input');
        this.btnRestoreJson = document.getElementById('btn-restore-json');
        this.btnResetDemo = document.getElementById('btn-reset-demo');

        // Tabla y Modal de Empleados
        this.employeesTableBody = document.getElementById('employees-table-body');
        this.btnNewEmployee = document.getElementById('btn-new-employee');
        this.modalEmployee = document.getElementById('modal-employee');
        this.modalEmployeeTitle = document.getElementById('modal-employee-title');
        this.formEmployee = document.getElementById('form-employee');
        this.empCloseBtn = document.getElementById('modal-emp-close');
        this.empCancelBtn = document.getElementById('emp-cancel-btn');

        // Campos del formulario de empleado
        this.fieldEmpId = document.getElementById('emp-id');
        this.fieldEmpName = document.getElementById('emp-name');
        this.fieldEmpUsername = document.getElementById('emp-username');
        this.fieldEmpPin = document.getElementById('emp-pin');
        this.fieldEmpPhone = document.getElementById('emp-phone');

        // Categorías de productos y gastos
        this.formAddCategory = document.getElementById('form-add-category');
        this.inputNewCategory = document.getElementById('input-new-category');
        this.productCategoriesList = document.getElementById('product-categories-list');

        this.formAddExpenseCategory = document.getElementById('form-add-expense-category');
        this.inputNewExpenseCategory = document.getElementById('input-new-expense-category');
        this.expenseCategoriesList = document.getElementById('expense-categories-list');
    }

    bindEvents() {
        // Guardar Perfil de Dueño
        if (this.ownerForm) {
            this.ownerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveOwnerProfile();
            });
        }

        // Agregar categoría de producto
        if (this.formAddCategory) {
            this.formAddCategory.addEventListener('submit', (e) => {
                e.preventDefault();
                const val = (this.inputNewCategory?.value || '').trim();
                if (!val) return;
                try {
                    window.appStore.addCategory(val);
                    this.inputNewCategory.value = '';
                    Utils.toast(`Categoría "${val}" agregada`, 'success');
                    this.renderCategories();
                    window.inventoryController?.populateCategoryFilter?.();
                    window.inventoryController?.populateCategorySelectModal?.();
                    window.posController?.renderCategories?.();
                } catch (err) {
                    Utils.toast(err.message, 'warning');
                }
            });
        }

        // Agregar categoría de gasto
        if (this.formAddExpenseCategory) {
            this.formAddExpenseCategory.addEventListener('submit', (e) => {
                e.preventDefault();
                const val = (this.inputNewExpenseCategory?.value || '').trim();
                if (!val) return;
                try {
                    window.appStore.addExpenseCategory(val);
                    this.inputNewExpenseCategory.value = '';
                    Utils.toast(`Categoría de gasto "${val}" agregada`, 'success');
                    this.renderExpenseCategories();
                } catch (err) {
                    Utils.toast(err.message, 'warning');
                }
            });
        }

        // Respaldo y Restauración de Base de Datos
        if (this.btnBackupJson) {
            this.btnBackupJson.addEventListener('click', () => {
                window.appStore.exportJSON();
                Utils.toast('Copia de seguridad descargada en tu computadora', 'success');
            });
        }

        if (this.btnRestoreJson && this.fileRestoreInput) {
            this.btnRestoreJson.addEventListener('click', () => {
                this.fileRestoreInput.click();
            });

            this.fileRestoreInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = (evt) => {
                    try {
                        window.appStore.importJSON(evt.target.result);
                        Utils.toast('¡Copia de seguridad restaurada exitosamente!', 'success');
                        setTimeout(() => window.location.reload(), 1000);
                    } catch (err) {
                        Utils.toast('Error al restaurar archivo: ' + err.message, 'error');
                    }
                };
                reader.readAsText(file);
            });
        }

        if (this.btnResetDemo) {
            this.btnResetDemo.addEventListener('click', () => {
                if (confirm('¿Restablecer los datos de ejemplo del quiosco? Se mantendrán los productos básicos predeterminados.')) {
                    window.appStore.resetToDemoData();
                    Utils.toast('Datos restablecidos a los valores iniciales', 'info');
                    setTimeout(() => window.location.reload(), 800);
                }
            });
        }

        // Nube / Firebase
        if (this.btnTestCloud) {
            this.btnTestCloud.addEventListener('click', async () => {
                const url = this.ownerFirebaseUrl?.value.trim();
                if (!url) {
                    Utils.toast('Ingrese la URL de su Firebase primero', 'warning');
                    return;
                }
                window.appStore.updateConfig({ firebaseUrl: url });
                this.btnTestCloud.disabled = true;
                this.btnTestCloud.textContent = 'Enviando...';
                const ok = await window.appStore.syncCloudBackup();
                this.btnTestCloud.disabled = false;
                this.btnTestCloud.textContent = '☁️ Respaldar Ahora';
                if (ok) {
                    Utils.toast('¡Respaldo en la nube exitoso!', 'success');
                } else {
                    Utils.toast('No se pudo conectar a Firebase. Verifique la URL.', 'error');
                }
            });
        }

        if (this.btnRestoreCloud) {
            this.btnRestoreCloud.addEventListener('click', async () => {
                const url = this.ownerFirebaseUrl?.value.trim();
                if (!url) {
                    Utils.toast('Ingrese la URL de su Firebase primero', 'warning');
                    return;
                }
                if (confirm('¿Restaurar todos los datos desde la nube? Se reemplazarán los datos locales con la copia de Firebase.')) {
                    try {
                        this.btnRestoreCloud.disabled = true;
                        this.btnRestoreCloud.textContent = 'Restaurando...';
                        await window.appStore.restoreFromCloud();
                        Utils.toast('¡Datos restaurados desde la nube exitosamente!', 'success');
                        setTimeout(() => window.location.reload(), 1000);
                    } catch (e) {
                        this.btnRestoreCloud.disabled = false;
                        this.btnRestoreCloud.textContent = '🔄 Restaurar de la Nube';
                        Utils.toast('Error: ' + e.message, 'error');
                    }
                }
            });
        }

        // Suscripción al estado de la nube
        window.appStore.onCloudStatusChange((status, details) => {
            if (!this.cloudBackupBadge) return;
            if (status === 'synced') {
                this.cloudBackupBadge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800';
                this.cloudBackupBadge.textContent = '🟢 Conectado y Sincronizado';
            } else if (status === 'syncing') {
                this.cloudBackupBadge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800';
                this.cloudBackupBadge.textContent = '🟡 Respaldando...';
            } else if (status === 'error' || status === 'offline') {
                this.cloudBackupBadge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800';
                this.cloudBackupBadge.textContent = '🔴 ' + (details || 'Sin conexión');
            } else {
                this.cloudBackupBadge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-600';
                this.cloudBackupBadge.textContent = 'Modo Local';
            }
        });

        // Gestión de Empleados
        if (this.btnNewEmployee) {
            this.btnNewEmployee.addEventListener('click', () => {
                this.openEmployeeModal();
            });
        }

        if (this.empCloseBtn) this.empCloseBtn.addEventListener('click', () => this.closeEmployeeModal());
        if (this.empCancelBtn) this.empCancelBtn.addEventListener('click', () => this.closeEmployeeModal());

        if (this.formEmployee) {
            this.formEmployee.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveEmployee();
            });
        }
    }

    render() {
        this.loadOwnerProfile();
        this.renderEmployeesTable();
        this.renderAutoBackups();
        this.renderCategories();
        this.renderExpenseCategories();
    }

    renderCategories() {
        if (!this.productCategoriesList) return;
        const categories = window.appStore.getCategories();
        this.productCategoriesList.innerHTML = categories.map(cat => `
            <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs">
                <span>🏷️ ${cat}</span>
                <button type="button" class="ml-1 p-0.5 text-slate-400 hover:text-rose-600 font-black rounded hover:bg-slate-200 transition-colors btn-del-category" data-cat="${cat}" title="Eliminar categoría">✕</button>
            </div>
        `).join('');

        this.productCategoriesList.querySelectorAll('.btn-del-category').forEach(btn => {
            btn.addEventListener('click', () => {
                const cat = btn.dataset.cat;
                if (confirm(`¿Eliminar la categoría de productos "${cat}"?`)) {
                    window.appStore.deleteCategory(cat);
                    this.renderCategories();
                    window.inventoryController?.populateCategoryFilter?.();
                    window.inventoryController?.populateCategorySelectModal?.();
                    window.posController?.renderCategories?.();
                    Utils.toast(`Categoría "${cat}" eliminada`, 'info');
                }
            });
        });
    }

    renderExpenseCategories() {
        if (!this.expenseCategoriesList) return;
        const categories = window.appStore.getExpenseCategories();
        this.expenseCategoriesList.innerHTML = categories.map(cat => `
            <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 shadow-2xs">
                <span>💸 ${cat}</span>
                <button type="button" class="ml-1 p-0.5 text-emerald-500 hover:text-rose-600 font-black rounded hover:bg-emerald-100 transition-colors btn-del-expense-cat" data-cat="${cat}" title="Eliminar categoría de gasto">✕</button>
            </div>
        `).join('');

        this.expenseCategoriesList.querySelectorAll('.btn-del-expense-cat').forEach(btn => {
            btn.addEventListener('click', () => {
                const cat = btn.dataset.cat;
                if (confirm(`¿Eliminar la categoría de gastos "${cat}"?`)) {
                    window.appStore.deleteExpenseCategory(cat);
                    this.renderExpenseCategories();
                    Utils.toast(`Categoría de gastos "${cat}" eliminada`, 'info');
                }
            });
        });
    }

    loadOwnerProfile() {
        const config = window.appStore.getConfig();
        const ownerUser = window.appStore.getUsers().find(u => u.role === 'owner');

        if (this.ownerKioskName) this.ownerKioskName.value = config.kioskName || 'Almacén Los Romero';
        if (this.ownerName) this.ownerName.value = config.ownerName || (ownerUser ? ownerUser.name : 'Gabriel');
        if (this.ownerPhone) this.ownerPhone.value = config.phone || '';
        if (this.ownerAddress) this.ownerAddress.value = config.address || '';
        if (this.ownerPin) this.ownerPin.value = ownerUser ? ownerUser.pin : (config.ownerPin || '1234');
        if (this.ownerTicketMsg) this.ownerTicketMsg.value = config.ticketMessage || '¡Gracias por su compra en Almacén Los Romero!';
        if (this.ownerSoundToggle) this.ownerSoundToggle.checked = config.soundEnabled !== false;
        if (this.ownerAutoDownload) this.ownerAutoDownload.checked = config.autoDownloadOnClose === true;
        if (this.ownerFirebaseUrl) this.ownerFirebaseUrl.value = config.firebaseUrl || 'https://almacen-los-romero-325ea-default-rtdb.firebaseio.com/';

        this.renderAutoBackups();
    }

    renderAutoBackups() {
        if (!this.autoBackupsContainer) return;
        const backups = window.appStore.getAutoBackups();

        if (backups.length === 0) {
            this.autoBackupsContainer.innerHTML = `
                <div class="text-[11px] text-slate-400 p-2 text-center bg-slate-50 rounded-lg">
                    Aún no hay respaldos diarios generados. Se crearán automáticamente con el uso.
                </div>
            `;
            return;
        }

        this.autoBackupsContainer.innerHTML = backups.map(b => `
            <div class="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs transition-colors">
                <div>
                    <span class="font-bold text-slate-800">${b.date}</span>
                    <span class="text-[10px] text-slate-500 ml-1.5">(${b.productsCount} arts • ${b.salesCount} vtas)</span>
                </div>
                <button type="button" class="btn-restore-autobackup px-2 py-1 text-[11px] font-bold rounded bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors" data-date="${b.date}">
                    Restaurar
                </button>
            </div>
        `).join('');

        this.autoBackupsContainer.querySelectorAll('.btn-restore-autobackup').forEach(btn => {
            btn.addEventListener('click', () => {
                const date = btn.dataset.date;
                if (confirm(`¿Restaurar el respaldo automático del día ${date}? Se recuperarán todos los artículos, ventas y turnos de esa fecha.`)) {
                    try {
                        window.appStore.restoreAutoBackup(date);
                        Utils.toast(`¡Respaldo del día ${date} restaurado con éxito!`, 'success');
                        setTimeout(() => window.location.reload(), 900);
                    } catch (e) {
                        Utils.toast('Error al restaurar: ' + e.message, 'error');
                    }
                }
            });
        });
    }

    saveOwnerProfile() {
        const newPin = this.ownerPin.value.trim();
        if (!newPin) {
            Utils.toast('El PIN / Clave del dueño no puede estar vacío', 'warning');
            return;
        }

        const newConfig = {
            kioskName: this.ownerKioskName.value.trim() || 'Almacén Los Romero',
            ownerName: this.ownerName.value.trim() || 'Gabriel',
            phone: this.ownerPhone.value.trim(),
            address: this.ownerAddress.value.trim(),
            ownerPin: newPin,
            ticketMessage: this.ownerTicketMsg.value.trim() || '¡Gracias por su compra en Almacén Los Romero!',
            soundEnabled: this.ownerSoundToggle.checked,
            autoDownloadOnClose: this.ownerAutoDownload ? this.ownerAutoDownload.checked : false,
            firebaseUrl: this.ownerFirebaseUrl ? this.ownerFirebaseUrl.value.trim() : ''
        };

        window.appStore.updateConfig(newConfig);

        // Si el usuario actual en sesión es el dueño, actualizar en memoria
        if (window.appStore.currentSession?.user?.role === 'owner') {
            window.appStore.currentSession.user.name = newConfig.ownerName;
            window.appStore.currentSession.user.pin = newPin;
            window.appStore.saveSession(window.appStore.currentSession);
        }

        Utils.toast('¡Perfil y configuración guardados correctamente!', 'success');
        window.appController?.updateStoreBrand();
    }

    renderEmployeesTable() {
        if (!this.employeesTableBody) return;
        const users = window.appStore.getUsers().filter(u => u.role === 'employee');

        if (users.length === 0) {
            this.employeesTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="py-8 text-center text-slate-400">
                        No hay empleados dados de alta. Presione "+ Agregar Empleado" para crear uno.
                    </td>
                </tr>
            `;
            return;
        }

        this.employeesTableBody.innerHTML = users.map(u => {
            const statusBadge = u.active !== false 
                ? `<span class="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">Activo</span>`
                : `<span class="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800">Pausado</span>`;

            return `
                <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100 text-sm">
                    <td class="py-3 px-4">
                        <div class="font-bold text-slate-800">${u.name}</div>
                        <div class="text-xs text-slate-400">Tel: ${u.phone || 'No registrado'}</div>
                    </td>
                    <td class="py-3 px-4 font-mono text-slate-600">
                        ${u.username}
                    </td>
                    <td class="py-3 px-4">
                        <div class="flex items-center gap-2">
                            <span class="font-mono font-bold bg-slate-100 px-2 py-1 rounded text-slate-800 text-xs tracking-wider emp-pin-text" data-pin="${u.pin}">••••</span>
                            <button type="button" class="text-slate-400 hover:text-slate-600 text-xs btn-toggle-pin" title="Ver / Ocultar PIN">
                                👁
                            </button>
                        </div>
                    </td>
                    <td class="py-3 px-4 text-center">
                        ${statusBadge}
                    </td>
                    <td class="py-3 px-4 text-right">
                        <div class="flex items-center justify-end gap-2">
                            <button class="px-2.5 py-1 text-xs rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold btn-edit-emp" data-id="${u.id}">
                                Editar
                            </button>
                            <button class="px-2.5 py-1 text-xs rounded ${u.active !== false ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'} font-semibold btn-toggle-emp" data-id="${u.id}">
                                ${u.active !== false ? 'Pausar' : 'Activar'}
                            </button>
                            <button class="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors btn-del-emp" data-id="${u.id}" title="Eliminar">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        // Eventos en botones de empleados
        this.employeesTableBody.querySelectorAll('.btn-toggle-pin').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const parent = btn.closest('td');
                const pinSpan = parent.querySelector('.emp-pin-text');
                const realPin = pinSpan.dataset.pin;
                if (pinSpan.textContent === '••••') {
                    pinSpan.textContent = realPin;
                } else {
                    pinSpan.textContent = '••••';
                }
            });
        });

        this.employeesTableBody.querySelectorAll('.btn-edit-emp').forEach(btn => {
            btn.addEventListener('click', () => {
                this.openEmployeeModal(btn.dataset.id);
            });
        });

        this.employeesTableBody.querySelectorAll('.btn-toggle-emp').forEach(btn => {
            btn.addEventListener('click', () => {
                window.appStore.toggleUserStatus(btn.dataset.id);
                this.renderEmployeesTable();
                Utils.toast('Estado del empleado actualizado', 'info');
            });
        });

        this.employeesTableBody.querySelectorAll('.btn-del-emp').forEach(btn => {
            btn.addEventListener('click', () => {
                const u = window.appStore.getUserById(btn.dataset.id);
                if (u && confirm(`¿Desea eliminar definitivamente al empleado "${u.name}"?`)) {
                    window.appStore.deleteUser(u.id);
                    Utils.toast('Empleado eliminado', 'info');
                    this.renderEmployeesTable();
                }
            });
        });
    }

    openEmployeeModal(userId = null) {
        this.editingUserId = userId;

        if (userId) {
            const user = window.appStore.getUserById(userId);
            if (!user) return;
            this.modalEmployeeTitle.textContent = 'Editar Perfil de Empleado';
            this.fieldEmpId.value = user.id;
            this.fieldEmpName.value = user.name;
            this.fieldEmpUsername.value = user.username;
            this.fieldEmpPin.value = user.pin;
            this.fieldEmpPhone.value = user.phone || '';
        } else {
            this.modalEmployeeTitle.textContent = 'Nuevo Perfil de Empleado';
            this.formEmployee.reset();
            this.fieldEmpId.value = '';
            // Generar PIN sugerido de 4 dígitos
            this.fieldEmpPin.value = Math.floor(1000 + Math.random() * 9000);
        }

        this.modalEmployee.classList.remove('hidden');
        setTimeout(() => this.fieldEmpName.focus(), 100);
    }

    closeEmployeeModal() {
        if (this.modalEmployee) {
            this.modalEmployee.classList.add('hidden');
            this.editingUserId = null;
        }
    }

    saveEmployee() {
        const name = this.fieldEmpName.value.trim();
        const username = this.fieldEmpUsername.value.trim().toLowerCase();
        const pin = this.fieldEmpPin.value.trim();
        const phone = this.fieldEmpPhone.value.trim();

        if (!name || !username || !pin) {
            Utils.toast('Nombre, usuario y clave/PIN son obligatorios', 'warning');
            return;
        }

        // Validar username único
        const users = window.appStore.getUsers();
        const duplicate = users.find(u => u.id !== this.fieldEmpId.value && u.username.toLowerCase() === username);
        if (duplicate) {
            Utils.toast(`El usuario "${username}" ya está en uso. Elija otro nombre de usuario.`, 'warning');
            return;
        }

        const employeeData = {
            id: this.fieldEmpId.value || null,
            name,
            username,
            pin,
            phone,
            role: 'employee'
        };

        window.appStore.saveUser(employeeData);
        Utils.toast(this.fieldEmpId.value ? '¡Perfil de empleado actualizado!' : '¡Nuevo empleado registrado con su clave asignada!', 'success');
        this.closeEmployeeModal();
        this.renderEmployeesTable();
    }
}

window.UsersController = UsersController;
