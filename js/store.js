/**
 * KioscoControl - Capa de almacenamiento y datos (Store)
 * Manejo de persistencia local en localStorage, migraciones, copias de seguridad y exportación.
 */

const STORAGE_KEY = 'kiosco_control_db_v1';
const SESSION_KEY = 'kiosco_control_session_v1';
const AUTOBACKUP_INDEX_KEY = 'kiosco_autobackup_index_v1';
const MAX_AUTOBACKUPS = 14; // Guarda hasta 14 días de respaldos automáticos locales

// Catálogo de categorías predefinidas para Almacén y Quiosco
const DEFAULT_CATEGORIES = [
    'Bebidas',
    'Fiambres y Lácteos',
    'Almacén y Comestibles',
    'Panadería y Galletitas',
    'Golosinas y Snacks',
    'Cigarrillos y Tabaco',
    'Limpieza y Perfumería',
    'Varios'
];

// Catálogo de categorías predefinidas para Salidas de Caja y Gastos
const DEFAULT_EXPENSE_CATEGORIES = [
    'Proveedores y Mercadería',
    'Servicios (Luz, Agua, Internet)',
    'Alquiler',
    'Mantenimiento y Reparaciones',
    'Limpieza y Artículos',
    'Retiro de Ganancias',
    'Sueldos y Adelantos',
    'Varios'
];

// Datos iniciales de Almacén Los Romero
const SEED_DATA = {
    config: {
        kioskName: 'Almacén Los Romero',
        ownerName: 'Gabriel',
        address: 'Local Comercial',
        phone: '',
        ticketMessage: '¡Gracias por su compra en Almacén Los Romero! Vuelva pronto.',
        currency: '$',
        lowStockAlert: true,
        soundEnabled: true,
        autoDownloadOnClose: false,
        firebaseUrl: 'https://almacen-los-romero-325ea-default-rtdb.firebaseio.com/',
        logoUrl: (typeof window !== 'undefined' && window.ALMACEN_LOGO) ? window.ALMACEN_LOGO : 'assets/logo.jpg'
    },
    users: [
        {
            id: 'usr_owner',
            username: 'Gabriel',
            pin: '1234',
            name: 'Gabriel',
            role: 'owner', // 'owner' o 'employee'
            phone: '',
            active: true,
            createdAt: new Date().toISOString()
        }
    ],
    categories: [...DEFAULT_CATEGORIES],
    products: [
        {
            id: 'prod_1',
            barcode: '7790895000997',
            name: 'Coca Cola 500ml',
            category: 'Bebidas',
            costPrice: 850,
            salePrice: 1500,
            stock: 24,
            minStock: 6,
            active: true
        },
        {
            id: 'prod_2',
            barcode: '7790895000881',
            name: 'Sprite 500ml',
            category: 'Bebidas',
            costPrice: 850,
            salePrice: 1500,
            stock: 18,
            minStock: 6,
            active: true
        },
        {
            id: 'prod_3',
            barcode: '7791234500012',
            name: 'Agua Mineral Villavicencio 500ml',
            category: 'Bebidas',
            costPrice: 500,
            salePrice: 1000,
            stock: 30,
            minStock: 10,
            active: true
        },
        {
            id: 'prod_4',
            barcode: '7790040112233',
            name: 'Alfajor Guaymallén Triple Chocolate',
            category: 'Golosinas y Chocolates',
            costPrice: 350,
            salePrice: 700,
            stock: 45,
            minStock: 12,
            active: true
        },
        {
            id: 'prod_5',
            barcode: '7790040112240',
            name: 'Alfajor Havanna Mar del Plata',
            category: 'Golosinas y Chocolates',
            costPrice: 1300,
            salePrice: 2200,
            stock: 15,
            minStock: 5,
            active: true
        },
        {
            id: 'prod_6',
            barcode: '7791234005521',
            name: 'Chicle Beldent Menta Fuerte',
            category: 'Golosinas y Chocolates',
            costPrice: 400,
            salePrice: 800,
            stock: 40,
            minStock: 10,
            active: true
        },
        {
            id: 'prod_7',
            barcode: '7790580123456',
            name: 'Cigarrillos Philip Morris Box 20',
            category: 'Cigarrillos y Tabaco',
            costPrice: 2400,
            salePrice: 2800,
            stock: 35,
            minStock: 10,
            active: true
        },
        {
            id: 'prod_8',
            barcode: '7790580654321',
            name: 'Cigarrillos Marlboro Box 20',
            category: 'Cigarrillos y Tabaco',
            costPrice: 2600,
            salePrice: 3100,
            stock: 28,
            minStock: 10,
            active: true
        },
        {
            id: 'prod_9',
            barcode: '7790070123111',
            name: 'Papas Fritas Lays Clásicas 85g',
            category: 'Galletitas y Snacks',
            costPrice: 1100,
            salePrice: 1900,
            stock: 14,
            minStock: 5,
            active: true
        },
        {
            id: 'prod_10',
            barcode: '7790070123222',
            name: 'Galletitas Oreo 118g',
            category: 'Galletitas y Snacks',
            costPrice: 900,
            salePrice: 1600,
            stock: 20,
            minStock: 5,
            active: true
        },
        {
            id: 'prod_11',
            barcode: '7790070123333',
            name: 'Turrón Arcor 25g',
            category: 'Golosinas y Chocolates',
            costPrice: 180,
            salePrice: 400,
            stock: 60,
            minStock: 15,
            active: true
        },
        {
            id: 'prod_12',
            barcode: '7790070123444',
            name: 'Cerveza Quilmes Clásica 473ml Lata',
            category: 'Bebidas',
            costPrice: 1100,
            salePrice: 1800,
            stock: 36,
            minStock: 12,
            active: true
        }
    ],
    sales: [],
    expenses: [],
    shifts: [],
    expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES]
};

class Store {
    constructor() {
        this.listeners = [];
        this.cloudListeners = [];
        this.cloudSyncTimeout = null;
        this.data = this.loadData();
        this.currentSession = this.loadSession();
        // Cierre de seguridad: nunca dejar caja abierta al iniciar o recargar
        this.autoCloseOpenShifts('Cierre automático previo al iniciar o recargar el sistema');
        this.cloudStatus = (this.data && this.data.config && this.data.config.firebaseUrl) ? 'connecting' : 'local';

        // Guardar snapshot de respaldo automático diario
        this.saveAutoDailySnapshot();

        // Sincronización inteligente en la nube al iniciar si está configurada
        setTimeout(() => {
            if (this.getConfig().firebaseUrl) {
                this.initCloudSync();
            }
        }, 150);

        // Sincronizar periódicamente y al volver a la pestaña
        if (typeof window !== 'undefined') {
            window.addEventListener('focus', () => {
                if (this.getConfig().firebaseUrl) {
                    this.initCloudSync();
                }
            });
            window.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && this.getConfig().firebaseUrl) {
                    this.initCloudSync();
                } else if (document.visibilityState === 'hidden' && this.cloudSyncTimeout) {
                    clearTimeout(this.cloudSyncTimeout);
                    this.syncCloudBackup();
                }
            });
            window.addEventListener('pagehide', () => {
                if (this.cloudSyncTimeout) {
                    clearTimeout(this.cloudSyncTimeout);
                    this.syncCloudBackup();
                }
            });
            setInterval(() => {
                if (this.getConfig().firebaseUrl && document.visibilityState === 'visible') {
                    this.initCloudSync();
                }
            }, 15000);
        }
    }

    sanitizeData(raw) {
        let parsed = (raw && typeof raw === 'object') ? raw : {};

        if (!parsed.config || typeof parsed.config !== 'object') {
            parsed.config = { ...SEED_DATA.config };
        }
        if (!parsed.config.kioskName || parsed.config.kioskName === 'Quiosco & Drugstore El Paso' || parsed.config.kioskName === 'Quiosco') {
            parsed.config.kioskName = 'Almacén Los Romero';
        }
        if (!parsed.config.ownerName || parsed.config.ownerName === 'Dueño') {
            parsed.config.ownerName = 'Gabriel';
        }
        if (!parsed.config.ticketMessage || parsed.config.ticketMessage.includes('Conserve este comprobante')) {
            parsed.config.ticketMessage = '¡Gracias por su compra en Almacén Los Romero! Vuelva pronto.';
        }
        if (!parsed.config.logoUrl) {
            parsed.config.logoUrl = (typeof window !== 'undefined' && window.ALMACEN_LOGO) ? window.ALMACEN_LOGO : 'assets/logo.jpg';
        }
        if (parsed.config.autoDownloadOnClose === undefined) parsed.config.autoDownloadOnClose = false;
        parsed.config.firebaseUrl = 'https://almacen-los-romero-325ea-default-rtdb.firebaseio.com/';

        if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
            parsed.users = JSON.parse(JSON.stringify(SEED_DATA.users));
        } else {
            const owner = parsed.users.find(u => u && u.role === 'owner');
            if (owner) {
                if (!owner.name || owner.name === 'Dueño (Administrador)' || owner.name === 'Dueño') {
                    owner.name = 'Gabriel';
                }
                if (!owner.username || owner.username === 'admin') {
                    owner.username = 'Gabriel';
                }
            }
        }

        if (!Array.isArray(parsed.products) || parsed.products.length === 0) {
            parsed.products = JSON.parse(JSON.stringify(SEED_DATA.products));
        }
        if (!Array.isArray(parsed.categories) || parsed.categories.length === 0) {
            parsed.categories = [...DEFAULT_CATEGORIES];
        }
        if (!Array.isArray(parsed.expenseCategories) || parsed.expenseCategories.length === 0) {
            parsed.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
        }
        if (!Array.isArray(parsed.sales)) parsed.sales = [];
        if (!Array.isArray(parsed.expenses)) parsed.expenses = [];
        if (!Array.isArray(parsed.shifts)) parsed.shifts = [];

        return parsed;
    }

    loadData() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                const fresh = this.sanitizeData(JSON.parse(JSON.stringify(SEED_DATA)));
                localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
                return fresh;
            }
            const parsed = JSON.parse(raw);
            const sanitized = this.sanitizeData(parsed);
            return sanitized;
        } catch (e) {
            console.error('Error cargando datos de localStorage, restaurando predeterminados:', e);
            const fresh = this.sanitizeData(JSON.parse(JSON.stringify(SEED_DATA)));
            localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
            return fresh;
        }
    }

    saveData(customData = null) {
        try {
            const toSave = customData || this.data;
            if (!toSave) return false;
            toSave.updatedAt = new Date().toISOString();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
            if (this.listeners) this.notify();

            // Respaldo automático diario
            if (this.saveAutoDailySnapshot) this.saveAutoDailySnapshot();

            // Respaldo continuo en la nube (debounced ultra-rápido 300ms)
            const cfg = (toSave && toSave.config) || this.getConfig();
            if (cfg && cfg.firebaseUrl) {
                if (this.cloudSyncTimeout) clearTimeout(this.cloudSyncTimeout);
                this.cloudSyncTimeout = setTimeout(() => {
                    this.syncCloudBackup(toSave);
                }, 300);
            }

            return true;
        } catch (e) {
            console.error('Error guardando en localStorage:', e);
            return false;
        }
    }

    subscribe(callback) {
        this.listeners.push(callback);
    }

    notify() {
        this.listeners.forEach(cb => {
            try { cb(this.data); } catch (e) { console.error(e); }
        });
    }

    onCloudStatusChange(callback) {
        this.cloudListeners.push(callback);
        callback(this.cloudStatus);
    }

    setCloudStatus(status, details = '') {
        this.cloudStatus = status;
        this.cloudListeners.forEach(cb => {
            try { cb(status, details); } catch (e) { console.error(e); }
        });
    }

    // ==========================================
    // RESPALDO CONTINUO EN LA NUBE (FIREBASE REST)
    // ==========================================
    async initCloudSync() {
        const cfg = this.getConfig();
        const firebaseUrl = (cfg.firebaseUrl || '').trim();
        if (!firebaseUrl) {
            this.setCloudStatus('local', 'Modo local seguro');
            return;
        }

        let endpoint = firebaseUrl.replace(/\/+$/, '');
        if (!endpoint.endsWith('.json')) {
            endpoint += '/almacen_los_romero.json';
        }

        try {
            this.setCloudStatus('syncing', 'Sincronizando con la nube...');
            const res = await fetch(endpoint);
            if (res.ok) {
                const cloudJson = await res.json();
                if (cloudJson && cloudJson.data) {
                    const cloudTime = new Date(cloudJson.updatedAt || 0).getTime();
                    const localTime = new Date(this.data.updatedAt || 0).getTime();

                    // Si la nube tiene datos más recientes (o este dispositivo está limpio)
                    const isLocalClean = !this.data.sales || this.data.sales.length === 0;
                    if (cloudTime > localTime || (isLocalClean && (cloudJson.data.sales?.length > 0 || cloudJson.data.products?.length > (this.data.products?.length || 0)))) {
                        console.log('Descargando datos más recientes desde la nube...');
                        this.data = this.sanitizeData(cloudJson.data);
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
                        this.notify();
                        window.posController?.render?.();
                        window.inventoryController?.render?.();
                        window.balancesController?.render?.();
                        window.shiftsController?.renderHistory?.();
                        window.usersController?.render?.();
                        window.appController?.refreshHeaderStats?.();
                        window.appController?.renderLoginUsers?.();
                    } else if (localTime > cloudTime) {
                        // Si este equipo tiene datos más nuevos, subirlos a la nube
                        await this.syncCloudBackup();
                    }
                } else if (!cloudJson || Object.keys(cloudJson).length === 0) {
                    // La nube está recién creada / vacía, subir el catálogo actual
                    await this.syncCloudBackup();
                }
                const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                this.setCloudStatus('synced', `Nube activa (${now})`);
            }
        } catch (err) {
            console.warn('Error en sincronización inicial de nube:', err);
            this.setCloudStatus('offline', 'Modo local (sin internet)');
        }
    }

    async syncCloudBackup(dataToSync = null) {
        const cfg = this.getConfig();
        const firebaseUrl = (cfg.firebaseUrl || '').trim();
        if (!firebaseUrl) {
            this.setCloudStatus('local', 'Modo local seguro');
            return false;
        }

        let endpoint = firebaseUrl.replace(/\/+$/, '');
        if (!endpoint.endsWith('.json')) {
            endpoint += '/almacen_los_romero.json';
        }

        try {
            this.setCloudStatus('syncing', 'Sincronizando...');
            const payload = dataToSync || this.data;
            if (!payload.updatedAt) payload.updatedAt = new Date().toISOString();

            const res = await fetch(endpoint, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    updatedAt: payload.updatedAt,
                    kioskName: cfg.kioskName || 'Almacén Los Romero',
                    data: payload
                })
            });

            if (res.ok) {
                const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                this.setCloudStatus('synced', `Nube activa (${now})`);
                return true;
            } else {
                this.setCloudStatus('error', 'Error en URL de Firebase');
                return false;
            }
        } catch (err) {
            console.warn('Error sincronizando con Firebase:', err);
            this.setCloudStatus('offline', 'Sin conexión a la nube');
            return false;
        }
    }

    async restoreFromCloud() {
        const cfg = this.getConfig();
        const firebaseUrl = (cfg.firebaseUrl || '').trim();
        if (!firebaseUrl) {
            throw new Error('Primero ingrese la URL de su base de datos Firebase');
        }

        let endpoint = firebaseUrl.replace(/\/+$/, '');
        if (!endpoint.endsWith('.json')) {
            endpoint += '/almacen_los_romero.json';
        }

        const res = await fetch(endpoint);
        if (!res.ok) {
            throw new Error('No se pudo conectar a la base de datos de Firebase (código ' + res.status + ')');
        }

        const json = await res.json();
        if (!json || (!json.data && !json.products)) {
            throw new Error('La base de datos en la nube está vacía');
        }

        const restoredData = json.data || json;
        this.data = this.sanitizeData(restoredData);
        this.saveData(this.data);
        return true;
    }

    // ==========================================
    // RESPALDOS AUTOMÁTICOS LOCALES (SNAPSHOTS)
    // ==========================================
    saveAutoDailySnapshot() {
        try {
            const today = new Date().toISOString().slice(0, 10);
            const snapshotKey = `kiosco_snap_${today}`;

            const metadata = {
                date: today,
                timestamp: new Date().toISOString(),
                productsCount: (this.data.products || []).filter(p => p.active !== false).length,
                salesCount: (this.data.sales || []).length,
                shiftsCount: (this.data.shifts || []).length
            };

            // Guardar o actualizar snapshot del día
            localStorage.setItem(snapshotKey, JSON.stringify({
                metadata,
                data: this.data
            }));

            // Actualizar índice de snapshots
            let index = [];
            try {
                index = JSON.parse(localStorage.getItem(AUTOBACKUP_INDEX_KEY)) || [];
            } catch (e) {
                index = [];
            }

            const existingIdx = index.findIndex(i => i.date === today);
            if (existingIdx !== -1) {
                index[existingIdx] = metadata;
            } else {
                index.unshift(metadata);
            }

            // Purgar snapshots más viejos que MAX_AUTOBACKUPS
            if (index.length > MAX_AUTOBACKUPS) {
                const toRemove = index.slice(MAX_AUTOBACKUPS);
                toRemove.forEach(old => {
                    localStorage.removeItem(`kiosco_snap_${old.date}`);
                });
                index = index.slice(0, MAX_AUTOBACKUPS);
            }

            localStorage.setItem(AUTOBACKUP_INDEX_KEY, JSON.stringify(index));
        } catch (e) {
            console.warn('No se pudo crear el snapshot automático diario:', e);
        }
    }

    getAutoBackups() {
        try {
            const raw = localStorage.getItem(AUTOBACKUP_INDEX_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }

    restoreAutoBackup(dateStr) {
        try {
            const raw = localStorage.getItem(`kiosco_snap_${dateStr}`);
            if (!raw) throw new Error(`No se encontró el respaldo para la fecha ${dateStr}`);
            const parsed = JSON.parse(raw);
            if (!parsed.data) throw new Error('Estructura de datos inválida en el respaldo seleccionado');
            this.data = parsed.data;
            this.saveData();
            return true;
        } catch (e) {
            console.error('Error al restaurar respaldo automático:', e);
            throw e;
        }
    }

    // ==========================================
    // AUTENTICACIÓN Y SESIÓN
    // ==========================================
    loadSession() {
        // La sesión no persiste entre recargas ni reinicios por seguridad:
        // cada vez que se inicie el programa o se recargue, se debe autenticar nuevamente.
        try {
            sessionStorage.removeItem(SESSION_KEY);
            localStorage.removeItem(SESSION_KEY);
        } catch (e) {}
        this.currentSession = null;
        return null;
    }

    saveSession(sessionData, remember = false) {
        this.currentSession = sessionData;
        // Solo guardamos en memoria volátil de la sesión actual
        try {
            sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
        } catch (e) {}
    }

    clearSession() {
        this.currentSession = null;
        try {
            localStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_KEY);
        } catch (e) {}
    }

    autoCloseOpenShifts(reason = 'Cierre de caja automático por cierre de sesión o salida') {
        if (!Array.isArray(this.data.shifts)) return;
        const openShifts = this.data.shifts.filter(s => s && s.status === 'open');
        openShifts.forEach(shift => {
            const summary = this.getShiftSummary(shift.id);
            const expectedCash = summary ? summary.expectedCash : (Number(shift.initialCash) || 0);
            shift.status = 'closed';
            shift.closedAt = new Date().toISOString();
            shift.notes = reason;
            shift.closingData = {
                totalCashSales: summary ? summary.totalCashSales : 0,
                totalMPSales: summary ? summary.totalMPSales : 0,
                totalSales: summary ? summary.totalSales : 0,
                totalExpensesCash: summary ? summary.totalExpensesCash : 0,
                initialCash: summary ? summary.initialCash : (Number(shift.initialCash) || 0),
                expectedCash: expectedCash,
                actualCash: expectedCash,
                difference: 0,
                salesCount: summary ? summary.salesCount : 0
            };
        });
        if (openShifts.length > 0) {
            this.saveData();
        }
    }

    authenticate(pinOrPassword, usernameOrId = null) {
        const cleanPin = String(pinOrPassword || '').trim();
        const users = this.getUsers().filter(u => u && u.active !== false);

        if (usernameOrId) {
            const cleanId = String(usernameOrId).trim().toLowerCase();
            const user = users.find(u => {
                const matchId = u.id && u.id.toLowerCase() === cleanId;
                const matchUser = u.username && String(u.username).toLowerCase() === cleanId;
                const matchName = u.name && String(u.name).toLowerCase() === cleanId;
                const matchPin = String(u.pin).trim() === cleanPin;
                return (matchId || matchUser || matchName) && matchPin;
            });
            if (user) return user;
        }

        // Búsqueda directa por PIN
        const match = users.find(u => String(u.pin).trim() === cleanPin);
        return match || null;
    }

    // ==========================================
    // PERFIL DE DUEÑO Y CONFIGURACIÓN
    // ==========================================
    getConfig() {
        return (this.data && this.data.config) ? this.data.config : (SEED_DATA.config || {});
    }

    updateConfig(newConfig) {
        if (!this.data) this.data = this.loadData();
        this.data.config = { ...this.data.config, ...newConfig };
        // Si se actualizó el nombre o PIN del dueño en config, reflejar en usr_owner
        const ownerUser = (this.data.users || []).find(u => u.role === 'owner');
        if (ownerUser) {
            if (newConfig.ownerName) ownerUser.name = newConfig.ownerName;
            if (newConfig.ownerPin) ownerUser.pin = String(newConfig.ownerPin).trim();
            if (newConfig.phone) ownerUser.phone = newConfig.phone;
        }
        this.saveData();
    }

    // ==========================================
    // GESTIÓN DE EMPLEADOS Y USUARIOS
    // ==========================================
    getUsers() {
        return (this.data && this.data.users) ? this.data.users : (SEED_DATA.users || []);
    }

    getUserById(id) {
        return this.getUsers().find(u => u.id === id);
    }

    saveUser(userData) {
        if (!userData.id) {
            userData.id = 'usr_' + Date.now();
            userData.createdAt = new Date().toISOString();
            userData.active = true;
            this.data.users.push(userData);
        } else {
            const idx = this.data.users.findIndex(u => u.id === userData.id);
            if (idx !== -1) {
                this.data.users[idx] = { ...this.data.users[idx], ...userData };
            } else {
                this.data.users.push(userData);
            }
        }
        this.saveData();
        return userData;
    }

    deleteUser(id) {
        // No permitir borrar el perfil principal de dueño
        const user = this.getUserById(id);
        if (user && user.role === 'owner') {
            throw new Error('No se puede eliminar el perfil principal de Dueño.');
        }
        this.data.users = this.data.users.filter(u => u.id !== id);
        this.saveData();
    }

    toggleUserStatus(id) {
        const user = this.getUserById(id);
        if (user && user.role !== 'owner') {
            user.active = !user.active;
            this.saveData();
        }
    }

    // ==========================================
    // GESTIÓN DE CATEGORÍAS (PRODUCTOS Y GASTOS)
    // ==========================================
    getCategories() {
        if (!Array.isArray(this.data.categories) || this.data.categories.length === 0) {
            this.data.categories = [...DEFAULT_CATEGORIES];
        }
        return this.data.categories;
    }

    addCategory(name) {
        const clean = (name || '').trim();
        if (!clean) throw new Error('El nombre de la categoría no puede estar vacío');
        if (!Array.isArray(this.data.categories)) this.data.categories = [...DEFAULT_CATEGORIES];
        if (this.data.categories.some(c => c.toLowerCase() === clean.toLowerCase())) {
            throw new Error(`La categoría "${clean}" ya existe`);
        }
        this.data.categories.push(clean);
        this.saveData();
        return this.data.categories;
    }

    deleteCategory(name) {
        if (!Array.isArray(this.data.categories)) this.data.categories = [...DEFAULT_CATEGORIES];
        this.data.categories = this.data.categories.filter(c => c.toLowerCase() !== name.toLowerCase());
        this.saveData();
        return this.data.categories;
    }

    getExpenseCategories() {
        if (!Array.isArray(this.data.expenseCategories) || this.data.expenseCategories.length === 0) {
            this.data.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
        }
        return this.data.expenseCategories;
    }

    addExpenseCategory(name) {
        const clean = (name || '').trim();
        if (!clean) throw new Error('El nombre de la categoría de gasto no puede estar vacío');
        if (!Array.isArray(this.data.expenseCategories)) this.data.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
        if (this.data.expenseCategories.some(c => c.toLowerCase() === clean.toLowerCase())) {
            throw new Error(`La categoría de gasto "${clean}" ya existe`);
        }
        this.data.expenseCategories.push(clean);
        this.saveData();
        return this.data.expenseCategories;
    }

    deleteExpenseCategory(name) {
        if (!Array.isArray(this.data.expenseCategories)) this.data.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
        this.data.expenseCategories = this.data.expenseCategories.filter(c => c.toLowerCase() !== name.toLowerCase());
        this.saveData();
        return this.data.expenseCategories;
    }

    // ==========================================
    // GESTIÓN DE PRODUCTOS Y STOCK
    // ==========================================
    getProducts() {
        return this.data.products.filter(p => p.active !== false);
    }

    getAllProducts() {
        return this.data.products;
    }

    getProductById(id) {
        return this.data.products.find(p => p.id === id);
    }

    getProductByBarcode(barcode) {
        if (!barcode) return null;
        const clean = String(barcode).trim();
        return this.data.products.find(p => p.active !== false && String(p.barcode).trim() === clean);
    }

    saveProduct(product) {
        const cleanBarcode = product.barcode ? String(product.barcode).trim() : '';
        
        // Validar código de barras duplicado si tiene código
        if (cleanBarcode) {
            const existing = this.data.products.find(p => 
                p.id !== product.id && 
                p.active !== false && 
                p.barcode && 
                String(p.barcode).trim() === cleanBarcode
            );
            if (existing) {
                throw new Error(`El código de barras ya pertenece a "${existing.name}".`);
            }
        }

        if (!product.id) {
            product.id = 'prod_' + Date.now();
            product.active = true;
            product.createdAt = new Date().toISOString();
            this.data.products.unshift(product);
        } else {
            const idx = this.data.products.findIndex(p => p.id === product.id);
            if (idx !== -1) {
                this.data.products[idx] = { ...this.data.products[idx], ...product };
            } else {
                this.data.products.unshift(product);
            }
        }
        this.saveData();
        return product;
    }

    deleteProduct(id) {
        const p = this.getProductById(id);
        if (p) {
            p.active = false; // Borrado lógico para mantener historial de ventas
            this.saveData();
        }
    }

    updateStock(productId, deltaQty) {
        const p = this.getProductById(productId);
        if (p) {
            p.stock = Math.max(0, (Number(p.stock) || 0) + deltaQty);
            this.saveData();
            return p.stock;
        }
        return 0;
    }

    // ==========================================
    // GESTIÓN DE TURNOS Y CIERRES DE CAJA
    // ==========================================
    getActiveShift(userId = null) {
        if (!Array.isArray(this.data.shifts)) this.data.shifts = [];
        // Busca si hay un turno abierto
        if (userId) {
            return this.data.shifts.find(s => s && s.status === 'open' && s.userId === userId) || null;
        }
        return this.data.shifts.find(s => s && s.status === 'open') || null;
    }

    openShift(userId, userName, initialCash = 0) {
        if (!Array.isArray(this.data.shifts)) this.data.shifts = [];
        const existing = this.getActiveShift(userId);
        if (existing) return existing;

        const newShift = {
            id: 'shift_' + Date.now(),
            userId,
            userName,
            openedAt: new Date().toISOString(),
            closedAt: null,
            status: 'open',
            initialCash: Math.max(0, Number(initialCash) || 0),
            notes: '',
            closingData: null
        };

        this.data.shifts.unshift(newShift);
        this.saveData();
        return newShift;
    }

    getShiftSummary(shiftId) {
        if (!Array.isArray(this.data.shifts)) this.data.shifts = [];
        if (!Array.isArray(this.data.sales)) this.data.sales = [];
        if (!Array.isArray(this.data.expenses)) this.data.expenses = [];
        const shift = this.data.shifts.find(s => s && s.id === shiftId);
        if (!shift) return null;

        const activeSales = this.data.sales.filter(s => s && s.shiftId === shiftId && s.status !== 'cancelled');
        const allShiftSales = this.data.sales.filter(s => s && s.shiftId === shiftId);
        const expenses = this.data.expenses.filter(e => e && e.shiftId === shiftId);

        let totalCashSales = 0;
        let totalMPSales = 0;
        let totalSales = 0;

        activeSales.forEach(s => {
            const total = Number(s.total) || 0;
            totalSales += total;
            if (s.paymentMethod === 'efectivo') {
                totalCashSales += total;
            } else if (s.paymentMethod === 'mercadopago') {
                totalMPSales += total;
            } else if (s.paymentMethod === 'mixto') {
                totalCashSales += Number(s.cashPart) || 0;
                totalMPSales += Number(s.mpPart) || 0;
            }
        });

        let totalExpensesCash = 0;
        let totalExpensesTransfer = 0;
        let totalExpenses = 0;
        expenses.forEach(e => {
            const amt = Number(e.amount) || 0;
            totalExpenses += amt;
            if (e.paymentSource === 'transferencia' || e.paymentMethod === 'transferencia') {
                totalExpensesTransfer += amt;
            } else {
                totalExpensesCash += amt;
            }
        });

        const initialCash = Number(shift.initialCash) || 0;
        const expectedCash = initialCash + totalCashSales - totalExpensesCash;

        return {
            shift,
            salesCount: activeSales.length,
            totalSales,
            totalCashSales,
            totalMPSales,
            totalExpensesCash,
            totalExpensesTransfer,
            totalExpenses,
            initialCash,
            expectedCash,
            sales: allShiftSales,
            expenses
        };
    }

    closeShift(shiftId, actualCashCounted, notes = '') {
        if (!Array.isArray(this.data.shifts)) this.data.shifts = [];
        const shift = this.data.shifts.find(s => s && s.id === shiftId);
        if (!shift) throw new Error('Turno no encontrado.');

        const summary = this.getShiftSummary(shiftId);
        const actualCash = Number(actualCashCounted) || 0;
        const diff = actualCash - summary.expectedCash;

        shift.status = 'closed';
        shift.closedAt = new Date().toISOString();
        shift.notes = notes;
        shift.closingData = {
            totalCashSales: summary.totalCashSales,
            totalMPSales: summary.totalMPSales,
            totalSales: summary.totalSales,
            totalExpensesCash: summary.totalExpensesCash,
            totalExpensesTransfer: summary.totalExpensesTransfer,
            totalExpenses: summary.totalExpenses,
            initialCash: summary.initialCash,
            expectedCash: summary.expectedCash,
            actualCash: actualCash,
            difference: diff, // 0 = exacto, > 0 = sobrante, < 0 = faltante
            salesCount: summary.salesCount
        };

        this.saveData();

        // Si está configurada la descarga automática de copia al cerrar turno
        if (this.data.config && this.data.config.autoDownloadOnClose) {
            try {
                setTimeout(() => {
                    this.exportJSON(`Respaldo_Turno_${shift.id.slice(-6)}_${new Date().toISOString().slice(0, 10)}.json`);
                }, 300);
            } catch (e) {
                console.warn('Error en descarga automática de respaldo:', e);
            }
        }

        return shift;
    }

    getShifts() {
        if (!Array.isArray(this.data.shifts)) this.data.shifts = [];
        return this.data.shifts;
    }

    // ==========================================
    // VENTAS Y PUNTO DE VENTA (POS)
    // ==========================================
    recordSale(saleData) {
        if (!Array.isArray(this.data.sales)) this.data.sales = [];
        // Verificar stock de cada producto
        for (const item of saleData.items) {
            const product = this.getProductById(item.productId);
            if (!product) {
                throw new Error(`El producto "${item.name}" ya no existe.`);
            }
            if (product.stock < item.quantity) {
                throw new Error(`Stock insuficiente para "${product.name}". Disponible: ${product.stock}`);
            }
        }

        // Descontar stock
        for (const item of saleData.items) {
            this.updateStock(item.productId, -item.quantity);
        }

        const newSale = {
            id: 'vta_' + Date.now(),
            shiftId: saleData.shiftId || null,
            userId: saleData.userId,
            userName: saleData.userName,
            date: new Date().toISOString(),
            items: saleData.items,
            subtotal: Number(saleData.subtotal) || 0,
            discount: Number(saleData.discount) || 0,
            total: Number(saleData.total) || 0,
            paymentMethod: saleData.paymentMethod, // 'efectivo', 'mercadopago', 'mixto'
            cashReceived: Number(saleData.cashReceived) || 0,
            changeGiven: Number(saleData.changeGiven) || 0,
            cashPart: Number(saleData.cashPart) || 0,
            mpPart: Number(saleData.mpPart) || 0,
            mpReference: saleData.mpReference || '',
            notes: saleData.notes || ''
        };

        this.data.sales.unshift(newSale);
        this.saveData();
        return newSale;
    }

    getSales(filterFn = null) {
        if (!Array.isArray(this.data.sales)) this.data.sales = [];
        if (!filterFn) return this.data.sales;
        return this.data.sales.filter(filterFn);
    }

    cancelSale(saleId, cancelReason = 'Cancelación solicitada por el cliente') {
        if (!Array.isArray(this.data.sales)) this.data.sales = [];
        const sale = this.data.sales.find(s => s && s.id === saleId);
        if (!sale) throw new Error('Venta no encontrada.');
        if (sale.status === 'cancelled') throw new Error('Esta venta ya fue anulada previamente.');

        // Devolver stock de cada artículo vendido
        if (Array.isArray(sale.items)) {
            sale.items.forEach(it => {
                const qty = Number(it.quantity) || 1;
                this.updateStock(it.productId, qty);
            });
        }

        sale.status = 'cancelled';
        sale.cancelledAt = new Date().toISOString();
        sale.cancelReason = cancelReason;

        this.saveData();
        return sale;
    }

    // ==========================================
    // GASTOS DE SALIDA (SALIDAS DE CAJA)
    // ==========================================
    recordExpense(expenseData) {
        if (!Array.isArray(this.data.expenses)) this.data.expenses = [];
        const newExpense = {
            id: 'exp_' + Date.now(),
            shiftId: expenseData.shiftId || null,
            userId: expenseData.userId,
            userName: expenseData.userName,
            date: new Date().toISOString(),
            amount: Number(expenseData.amount) || 0,
            category: expenseData.category || 'Varios',
            description: expenseData.description || '',
            paymentSource: (expenseData.paymentSource === 'transferencia' ? 'transferencia' : 'efectivo')
        };

        this.data.expenses.unshift(newExpense);
        this.saveData();
        return newExpense;
    }

    getExpenses(filterFn = null) {
        if (!Array.isArray(this.data.expenses)) this.data.expenses = [];
        if (!filterFn) return this.data.expenses;
        return this.data.expenses.filter(filterFn);
    }

    deleteExpense(id) {
        this.data.expenses = this.data.expenses.filter(e => e.id !== id);
        this.saveData();
    }

    // ==========================================
    // REPORTES Y BALANCES (DIARIO, SEMANAL, MENSUAL)
    // ==========================================
    getBalanceMetrics(period = 'daily', customDate = new Date()) {
        const now = new Date(customDate);
        let startDate, endDate;

        if (period === 'daily') {
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
            endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (period === 'weekly') {
            // Últimos 7 días
            endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
            startDate = new Date(endDate.getTime() - 6 * 24 * 60 * 60 * 1000);
            startDate.setHours(0, 0, 0, 0);
        } else if (period === 'monthly') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        }

        const salesInPeriod = this.data.sales.filter(s => {
            const d = new Date(s.date);
            return d >= startDate && d <= endDate;
        });

        const activeSalesInPeriod = salesInPeriod.filter(s => s && s.status !== 'cancelled');

        const expensesInPeriod = this.data.expenses.filter(e => {
            const d = new Date(e.date);
            return d >= startDate && d <= endDate;
        });

        let totalSales = 0;
        let totalCash = 0;
        let totalMercadoPago = 0;
        let totalCost = 0;

        activeSalesInPeriod.forEach(s => {
            totalSales += Number(s.total) || 0;
            if (s.paymentMethod === 'efectivo') {
                totalCash += Number(s.total) || 0;
            } else if (s.paymentMethod === 'mercadopago') {
                totalMercadoPago += Number(s.total) || 0;
            } else if (s.paymentMethod === 'mixto') {
                totalCash += Number(s.cashPart) || 0;
                totalMercadoPago += Number(s.mpPart) || 0;
            }

            // Calcular costo de mercadería vendida para estimar ganancia bruta
            if (Array.isArray(s.items)) {
                s.items.forEach(it => {
                    const prod = this.getProductById(it.productId);
                    const unitCost = prod ? Number(prod.costPrice) || 0 : (Number(it.costPrice) || 0);
                    totalCost += unitCost * (Number(it.quantity) || 1);
                });
            }
        });

        let totalExpenses = 0;
        expensesInPeriod.forEach(e => {
            totalExpenses += Number(e.amount) || 0;
        });

        const grossProfit = totalSales - totalCost; // Ganancia bruta
        const netProfit = totalSales - totalCost - totalExpenses; // Ganancia neta

        return {
            period,
            startDate,
            endDate,
            salesCount: activeSalesInPeriod.length,
            expensesCount: expensesInPeriod.length,
            totalSales,
            totalCash,
            totalMercadoPago,
            totalCost,
            totalExpenses,
            grossProfit,
            netProfit,
            sales: salesInPeriod,
            expenses: expensesInPeriod
        };
    }

    // ==========================================
    // BACKUP, EXPORTACIÓN E IMPORTACIÓN
    // ==========================================
    exportJSON(customFilename = null) {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.data, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        const filename = customFilename || `Backup_Kiosco_${new Date().toISOString().slice(0, 10)}.json`;
        downloadAnchor.setAttribute("download", filename);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }

    importJSON(jsonString) {
        try {
            const parsed = JSON.parse(jsonString);
            if (!parsed.config || !parsed.users || !parsed.products) {
                throw new Error('El archivo no posee una estructura válida del sistema de quiosco.');
            }
            this.data = parsed;
            this.saveData();
            return true;
        } catch (e) {
            console.error('Error importando backup:', e);
            throw e;
        }
    }

    resetToDemoData() {
        this.data = JSON.parse(JSON.stringify(SEED_DATA));
        // A la hora de reiniciar datos, solo aparece el usuario administrador Gabriel
        this.data.users = [
            {
                id: 'usr_owner',
                username: 'Gabriel',
                pin: '1234',
                name: 'Gabriel',
                role: 'owner',
                phone: '',
                active: true,
                createdAt: new Date().toISOString()
            }
        ];
        this.saveData();
    }
}

// Instancia global
window.appStore = new Store();
