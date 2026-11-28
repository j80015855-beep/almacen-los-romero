/**
 * KioscoControl - Controlador Principal de la Aplicación (App Controller)
 * Manejo de navegación, control de accesos (Dueño vs Empleado) y ciclo de vida.
 */

class AppController {
    constructor() {
        this.currentView = 'pos'; // 'pos', 'inventory', 'balances', 'shifts', 'users'
        this.init();
    }

    init() {
        // Inicializar controladores de cada módulo
        window.posController = new POSController();
        window.inventoryController = new InventoryController();
        window.shiftsController = new ShiftsController();
        window.balancesController = new BalancesController();
        window.usersController = new UsersController();

        this.initElements();
        this.bindEvents();
        this.startClock();
        this.updateStoreBrand();

        // Seguridad: cada vez que se inicie o recargue el programa, se cierra la sesión
        // y se cierra cualquier turno/caja previa para que nunca quede abierta al salir.
        window.appStore.autoCloseOpenShifts('Cierre automático al recargar o iniciar sistema');
        window.appStore.clearSession();
        this.showLoginScreen();
    }

    initElements() {
        // Pantalla de Login
        this.loginScreen = document.getElementById('screen-login');
        this.mainAppScreen = document.getElementById('screen-main-app');
        this.loginUserSelect = document.getElementById('login-user-select');
        this.loginPinInput = document.getElementById('login-pin-input');
        this.loginForm = document.getElementById('form-login');
        this.loginErrorMsg = document.getElementById('login-error-msg');
        this.loginUsersGrid = document.getElementById('login-users-grid');
        this.selectedUserId = 'usr_owner';

        // Header
        this.brandKioskName = document.getElementById('header-kiosk-name');
        this.clockDisplay = document.getElementById('header-live-clock');
        this.currentUserDisplay = document.getElementById('header-user-display');
        this.currentUserRoleBadge = document.getElementById('header-role-badge');
        this.btnLogout = document.getElementById('btn-header-logout');
        this.shiftStatusBadge = document.getElementById('header-shift-badge');
        this.drawerCashBadge = document.getElementById('header-drawer-cash');

        // Navegación (Tabs)
        this.navButtons = document.querySelectorAll('.nav-tab-btn');
        this.views = {
            pos: document.getElementById('view-pos'),
            inventory: document.getElementById('view-inventory'),
            balances: document.getElementById('view-balances'),
            shifts: document.getElementById('view-shifts'),
            users: document.getElementById('view-users')
        };
    }

    bindEvents() {
        // Formulario de login
        if (this.loginForm) {
            this.loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.performLogin();
            });
        }

        // Teclado numérico en pantalla de login para pantallas táctiles
        const pinKeys = document.querySelectorAll('.login-pin-key');
        pinKeys.forEach(key => {
            key.addEventListener('click', () => {
                const val = key.dataset.key;
                if (val === 'backspace') {
                    this.loginPinInput.value = this.loginPinInput.value.slice(0, -1);
                } else if (val === 'clear') {
                    this.loginPinInput.value = '';
                } else {
                    if (this.loginPinInput.value.length < 8) {
                        this.loginPinInput.value += val;
                        this.checkAutoLogin();
                    }
                }
            });
        });

        // Input físico con teclado en el campo de PIN
        if (this.loginPinInput) {
            this.loginPinInput.addEventListener('input', () => {
                this.checkAutoLogin();
            });
        }

        // Botón Logout
        if (this.btnLogout) {
            this.btnLogout.addEventListener('click', () => {
                this.logout();
            });
        }

        // Al salir o recargar la ventana/pestaña, auto-cerrar caja y sesión
        window.addEventListener('beforeunload', () => {
            window.appStore.autoCloseOpenShifts('Cierre de caja automático por salida del sistema');
            window.appStore.clearSession();
        });

        // Navegación entre pestañas
        this.navButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetView = btn.dataset.view;
                this.switchView(targetView);
            });
        });
    }

    startClock() {
        const update = () => {
            const now = new Date();
            const dateStr = now.toLocaleDateString('es-AR', {
                weekday: 'short',
                day: '2-digit',
                month: 'short'
            });
            const timeStr = now.toLocaleTimeString('es-AR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            if (this.clockDisplay) {
                this.clockDisplay.textContent = `${dateStr.toUpperCase()} • ${timeStr}`;
            }
        };
        update();
        setInterval(update, 1000);
    }

    updateStoreBrand() {
        const cfg = window.appStore.getConfig();
        const name = cfg.kioskName || 'Almacén Los Romero';
        if (this.brandKioskName) {
            this.brandKioskName.textContent = name;
        }
        document.title = `${name} - Control de Ventas y Stock`;

        // Aplicar logo en toda la app
        if (window.ALMACEN_LOGO) {
            document.querySelectorAll('.app-brand-logo').forEach(img => {
                img.src = window.ALMACEN_LOGO;
            });
        }
    }

    // ==============================================
    // AUTENTICACIÓN Y ROLES
    // ==============================================
    showLoginScreen() {
        this.mainAppScreen.classList.add('hidden');
        this.loginScreen.classList.remove('hidden');
        this.loginPinInput.value = '';
        if (this.loginErrorMsg) this.loginErrorMsg.classList.add('hidden');

        // Renderizar lista rápida de usuarios para seleccionar fácilmente
        this.renderLoginUsers();
    }

    checkAutoLogin() {
        const pin = (this.loginPinInput?.value || '').trim();
        if (!pin) return;

        const users = window.appStore.getUsers().filter(u => u && u.active !== false);
        const selectedId = this.loginUserSelect?.value || this.selectedUserId;
        const selectedUser = users.find(u => u.id === selectedId);

        // Longitud esperada del PIN para autologin (o 4 dígitos por defecto)
        const expectedLen = selectedUser && selectedUser.pin ? String(selectedUser.pin).length : 4;

        if (pin.length >= expectedLen) {
            this.performLogin();
        }
    }

    renderLoginUsers() {
        const users = window.appStore.getUsers().filter(u => u.active !== false);

        // Renderizar selector dropdown
        if (this.loginUserSelect) {
            this.loginUserSelect.innerHTML = `
                <option value="">Seleccione su usuario...</option>
                ${users.map(u => `
                    <option value="${u.id}">${u.name} (${u.role === 'owner' ? 'Dueño' : 'Empleado'})</option>
                `).join('')}
            `;
        }

        // Renderizar botones rápidos de perfiles
        if (this.loginUsersGrid) {
            this.loginUsersGrid.innerHTML = users.map(u => {
                const isOwner = u.role === 'owner';
                return `
                    <button type="button" class="btn-select-user p-3.5 rounded-xl border text-left transition-all duration-200 flex items-center justify-between gap-3 ${
                        isOwner ? 'border-amber-200 bg-amber-50/50 hover:bg-amber-100/60' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }" data-id="${u.id}">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg flex-shrink-0 ${
                                isOwner ? 'bg-amber-500 text-white shadow-sm' : 'bg-blue-600 text-white shadow-sm'
                            }">
                                ${isOwner ? '👑' : u.name.charAt(0).toUpperCase()}
                            </div>
                            <div class="min-w-0 flex-1">
                                <h4 class="font-bold text-slate-800 text-sm truncate">${u.name}</h4>
                                <span class="text-xs ${isOwner ? 'text-amber-700 font-semibold' : 'text-slate-500'}">
                                    ${isOwner ? 'Acceso Total (Dueño)' : 'Perfil Empleado / Caja'}
                                </span>
                            </div>
                        </div>
                        <div class="flex-shrink-0 text-slate-400">
                            <span class="user-check-indicator inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-400 font-bold text-xs">
                                →
                            </span>
                        </div>
                    </button>
                `;
            }).join('');

            const selectUser = (userId) => {
                this.selectedUserId = userId;
                if (this.loginUserSelect) this.loginUserSelect.value = userId;

                this.loginUsersGrid.querySelectorAll('.btn-select-user').forEach(b => {
                    const indicator = b.querySelector('.user-check-indicator');
                    if (b.dataset.id === userId) {
                        b.classList.add('ring-2', 'ring-blue-600', 'bg-blue-50/80', 'border-blue-300');
                        if (indicator) {
                            indicator.className = 'user-check-indicator inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs shadow-sm';
                            indicator.innerHTML = '✓';
                        }
                    } else {
                        b.classList.remove('ring-2', 'ring-blue-600', 'bg-blue-50/80', 'border-blue-300');
                        if (indicator) {
                            indicator.className = 'user-check-indicator inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-400 font-bold text-xs';
                            indicator.innerHTML = '→';
                        }
                    }
                });

                this.loginPinInput?.focus();
            };

            this.loginUsersGrid.querySelectorAll('.btn-select-user').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectUser(btn.dataset.id);
                });
            });

            // Seleccionar automáticamente el primer usuario por defecto (Dueño)
            if (users.length > 0) {
                selectUser(users[0].id);
            }
        }
    }

    performLogin() {
        const userId = this.loginUserSelect?.value || this.selectedUserId;
        const pin = (this.loginPinInput?.value || '').trim();

        if (!pin) {
            this.showLoginError('Ingrese su clave o PIN de acceso');
            return;
        }

        const user = window.appStore.authenticate(pin, userId);
        if (!user) {
            this.showLoginError('Clave o PIN incorrecto. Intente nuevamente.');
            Utils.playSound('error');
            this.loginPinInput.value = '';
            this.loginPinInput.focus();
            return;
        }

        // Login exitoso
        window.appStore.saveSession({ user, loginTime: new Date().toISOString() });
        Utils.playSound('success');
        this.handleUserLoggedIn(user);
    }

    showLoginError(msg) {
        if (this.loginErrorMsg) {
            this.loginErrorMsg.textContent = msg;
            this.loginErrorMsg.classList.remove('hidden');
        }
    }

    handleUserLoggedIn(user) {
        this.loginScreen.classList.add('hidden');
        this.mainAppScreen.classList.remove('hidden');

        // Mostrar usuario en barra superior
        if (this.currentUserDisplay) {
            this.currentUserDisplay.textContent = user.name;
        }

        const isOwner = user.role === 'owner';
        if (this.currentUserRoleBadge) {
            this.currentUserRoleBadge.textContent = isOwner ? '👑 DUEÑO' : '👤 EMPLEADO';
            this.currentUserRoleBadge.className = isOwner
                ? 'px-2 py-0.5 rounded text-[11px] font-black bg-amber-100 text-amber-800'
                : 'px-2 py-0.5 rounded text-[11px] font-black bg-blue-100 text-blue-800';
        }

        // Restricciones de pestañas según rol:
        // Dueño tiene acceso a todo. Empleado solo a Punto de Venta (y apertura/cierre/gastos).
        const ownerOnlyElements = document.querySelectorAll('.owner-only');
        ownerOnlyElements.forEach(el => {
            if (isOwner) {
                el.classList.remove('hidden');
            } else {
                el.classList.add('hidden');
            }
        });

        // Actualizar datos del turno
        this.refreshHeaderStats();

        // Ir a Punto de Venta por defecto
        this.switchView('pos');

        // Si no tiene turno abierto, sugerir apertura
        window.shiftsController?.checkOrPromptShift(user);
    }

    logout() {
        // Al cerrar sesión, cerrar automáticamente la caja activa para que nunca quede abierta si sales
        window.appStore.autoCloseOpenShifts('Cierre de caja automático por cierre de sesión');
        window.appStore.clearSession();
        window.posController?.clearCart();
        window.appStore.syncCloudBackup();
        Utils.toast('Sesión y caja cerradas correctamente', 'info');
        this.showLoginScreen();
    }

    // ==============================================
    // ENRUTADOR DE VISTAS (TABS)
    // ==============================================
    switchView(viewName) {
        const user = window.appStore.currentSession?.user;
        const isOwner = user?.role === 'owner';

        // Protección de vistas de dueño
        if (!isOwner && (viewName === 'balances' || viewName === 'users' || viewName === 'inventory')) {
            Utils.toast('Esta sección está reservada exclusivamente para el perfil de Dueño', 'warning');
            return;
        }

        this.currentView = viewName;

        // Ocultar todas las vistas y mostrar la deseada
        Object.keys(this.views).forEach(key => {
            if (this.views[key]) {
                if (key === viewName) {
                    this.views[key].classList.remove('hidden');
                } else {
                    this.views[key].classList.add('hidden');
                }
            }
        });

        // Actualizar estilo activo en botones de la barra de navegación
        this.navButtons.forEach(btn => {
            if (btn.dataset.view === viewName) {
                btn.classList.add('active', 'border-blue-600', 'text-blue-600', 'font-bold');
                btn.classList.remove('border-transparent', 'text-slate-600');
            } else {
                btn.classList.remove('active', 'border-blue-600', 'text-blue-600', 'font-bold');
                btn.classList.add('border-transparent', 'text-slate-600');
            }
        });

        // Renderizar vista correspondiente
        if (viewName === 'pos') {
            window.posController?.render();
            setTimeout(() => window.posController?.productSearchInput?.focus(), 100);
        } else if (viewName === 'inventory') {
            window.inventoryController?.render();
        } else if (viewName === 'balances') {
            window.balancesController?.render();
        } else if (viewName === 'shifts') {
            window.shiftsController?.renderHistory();
        } else if (viewName === 'users') {
            window.usersController?.render();
        }

        this.refreshHeaderStats();
    }

    refreshHeaderStats() {
        const user = window.appStore.currentSession?.user;
        if (!user) return;

        const activeShift = window.appStore.getActiveShift(user.id);
        if (activeShift) {
            const summary = window.appStore.getShiftSummary(activeShift.id);
            if (this.shiftStatusBadge) {
                this.shiftStatusBadge.innerHTML = `
                    <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Turno Activo (#${activeShift.id.slice(-4)})</span>
                `;
                this.shiftStatusBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200';
            }

            if (this.drawerCashBadge) {
                this.drawerCashBadge.textContent = `Caja Teórica: ${Utils.formatCurrency(summary.expectedCash)}`;
                this.drawerCashBadge.classList.remove('hidden');
            }
        } else {
            if (this.shiftStatusBadge) {
                this.shiftStatusBadge.innerHTML = `
                    <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span>Sin Turno Abierto</span>
                `;
                this.shiftStatusBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 cursor-pointer';
                this.shiftStatusBadge.onclick = () => window.shiftsController?.promptOpenShift(user);
            }
            if (this.drawerCashBadge) {
                this.drawerCashBadge.classList.add('hidden');
            }
        }
    }
}

// Inicializar al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
    window.appController = new AppController();
});
