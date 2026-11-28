/**
 * KioscoControl - Módulo Punto de Venta (POS / Caja)
 */

class POSController {
    constructor() {
        this.cart = [];
        this.selectedCategory = 'TODAS';
        this.searchTerm = '';
        this.paymentMethod = 'efectivo'; // 'efectivo', 'mercadopago', 'mixto'
        this.cashGiven = 0;
        this.discount = 0;

        this.initElements();
        this.bindEvents();
    }

    initElements() {
        this.productSearchInput = document.getElementById('pos-search-input');
        this.categoryPillsContainer = document.getElementById('pos-categories-pills');
        this.productsGrid = document.getElementById('pos-products-grid');
        this.cartItemsList = document.getElementById('pos-cart-items');
        this.cartTotalEl = document.getElementById('pos-cart-total');
        this.cartCountBadge = document.getElementById('pos-cart-count');
        this.cartClearBtn = document.getElementById('pos-clear-cart-btn');
        this.payButton = document.getElementById('pos-pay-btn');

        // Modal de cobro
        this.checkoutModal = document.getElementById('modal-checkout');
        this.checkoutTotalDisplay = document.getElementById('checkout-total-display');
        this.cashAmountInput = document.getElementById('checkout-cash-given');
        this.changeDisplay = document.getElementById('checkout-change-display');
        this.changeContainer = document.getElementById('checkout-change-container');
        this.confirmPayBtn = document.getElementById('checkout-confirm-btn');
        this.closeCheckoutBtn = document.getElementById('checkout-close-btn');
        this.mpReferenceInput = document.getElementById('checkout-mp-ref');
    }

    bindEvents() {
        if (!this.productSearchInput) return;

        // Búsqueda en tiempo real
        this.productSearchInput.addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase().trim();
            this.renderProducts();
        });

        // Soporte de pistola lectora de código de barras (Enter directo en el buscador)
        this.productSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const term = this.productSearchInput.value.trim();
                if (!term) return;

                // Buscar coincidencia exacta por código de barras primero
                const barcodeMatch = window.appStore.getProductByBarcode(term);
                if (barcodeMatch) {
                    this.addToCart(barcodeMatch);
                    this.productSearchInput.value = '';
                    this.searchTerm = '';
                    this.renderProducts();
                    Utils.playSound('beep');
                    Utils.toast(`⚡ Escaneado: ${barcodeMatch.name}`, 'success', 2000);
                    return;
                }

                // Si no es por código exacto pero hay 1 solo resultado filtrado
                const filtered = this.getFilteredProducts();
                if (filtered.length === 1) {
                    this.addToCart(filtered[0]);
                    this.productSearchInput.value = '';
                    this.searchTerm = '';
                    this.renderProducts();
                    Utils.playSound('beep');
                    Utils.toast(`⚡ Agregado: ${filtered[0].name}`, 'success', 2000);
                } else if (filtered.length === 0) {
                    Utils.playSound('error');
                    Utils.toast(`⚠️ No se encontró "${term}"`, 'warning', 2500);
                }
            }
        });

        // Vaciar carrito
        if (this.cartClearBtn) {
            this.cartClearBtn.addEventListener('click', () => {
                if (this.cart.length === 0) return;
                if (confirm('¿Desea vaciar el carrito actual?')) {
                    this.clearCart();
                }
            });
        }

        // Botón principal cobrar
        if (this.payButton) {
            this.payButton.addEventListener('click', () => {
                this.openCheckoutModal('efectivo');
            });
        }

        // Cierre de modal
        if (this.closeCheckoutBtn) {
            this.closeCheckoutBtn.addEventListener('click', () => {
                this.closeCheckoutModal();
            });
        }

        // Cambio de método de pago en modal
        const methodButtons = document.querySelectorAll('.payment-method-tab');
        methodButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const method = btn.dataset.method;
                this.setPaymentMethod(method);
            });
        });

        // Entrada de efectivo dado por cliente
        if (this.cashAmountInput) {
            this.cashAmountInput.addEventListener('input', (e) => {
                this.cashGiven = parseFloat(e.target.value) || 0;
                this.calculateChange();
            });

            // Enter en el input de efectivo para finalizar cobro
            this.cashAmountInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.finalizeSale();
                }
            });
        }

        // Botones rápidos de billetes ($1.000, $2.000, $5.000, $10.000, $20.000, Exacto)
        const fastCashBtns = document.querySelectorAll('.btn-fast-cash');
        fastCashBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const total = this.getCartTotal();
                const val = btn.dataset.cash;
                if (val === 'exact') {
                    this.cashGiven = total;
                } else if (val === 'next-1000') {
                    this.cashGiven = Math.ceil(total / 1000) * 1000;
                } else {
                    const bill = Number(val);
                    if (bill < total) {
                        // Sumar si presiona varias veces
                        this.cashGiven = (this.cashGiven || 0) + bill;
                    } else {
                        this.cashGiven = bill;
                    }
                }
                this.cashAmountInput.value = this.cashGiven;
                this.calculateChange();
            });
        });

        // Confirmar cobro
        if (this.confirmPayBtn) {
            this.confirmPayBtn.addEventListener('click', () => {
                this.finalizeSale();
            });
        }

        // ========================================================
        // LECTOR LÁSER AUTOMÁTICO GLOBAL (SIN MOVER EL CURSOR)
        // Detecta el disparo del escáner en cualquier parte de la pantalla
        // ========================================================
        let scanBuffer = '';
        let lastCharTime = 0;

        window.addEventListener('keydown', (e) => {
            // Solo actuar si estamos en la vista de POS
            const posView = document.getElementById('view-pos');
            if (!posView || posView.classList.contains('hidden')) return;

            // Si está abierto un modal secundario (gastos, cierre, apertura, nuevo producto, empleado), no interceptar
            const blockingModal = document.querySelector('#modal-expense:not(.hidden), #modal-close-shift:not(.hidden), #modal-open-shift:not(.hidden), #modal-product:not(.hidden), #modal-employee:not(.hidden)');
            if (blockingModal) return;

            // Si el modal de cobro está abierto, el Enter es para confirmar cobro
            if (this.checkoutModal && !this.checkoutModal.classList.contains('hidden')) {
                return;
            }

            const now = Date.now();
            const elapsed = now - lastCharTime;
            lastCharTime = now;

            // Si el cursor no está en un input/textarea, permitimos un tiempo de espera más amplio
            const isTypingInInput = document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA');
            const maxInterval = isTypingInInput ? 90 : 250;

            if (elapsed > maxInterval) {
                scanBuffer = '';
            }

            if (e.key === 'Enter') {
                const code = scanBuffer.trim();
                if (code.length >= 3) {
                    const product = window.appStore.getProductByBarcode(code);
                    if (product) {
                        e.preventDefault();
                        e.stopPropagation();
                        this.addToCart(product);
                        Utils.playSound('beep');
                        Utils.toast(`⚡ Escaneado: ${product.name}`, 'success', 2000);

                        // Si el cursor estaba en el input de búsqueda, limpiarlo
                        if (this.productSearchInput) {
                            this.productSearchInput.value = '';
                            this.searchTerm = '';
                            this.renderProducts();
                        }
                        scanBuffer = '';
                        return;
                    } else if (/^\d{4,}$/.test(code)) {
                        // Es un código de barras numérico que no existe en inventario
                        e.preventDefault();
                        e.stopPropagation();
                        Utils.playSound('error');
                        Utils.toast(`⚠️ Código de barras "${code}" no registrado en el quiosco`, 'warning', 3500);
                        if (this.productSearchInput) {
                            this.productSearchInput.value = '';
                            this.searchTerm = '';
                            this.renderProducts();
                        }
                        scanBuffer = '';
                        return;
                    }
                }
                scanBuffer = '';
            } else if (e.key.length === 1) {
                // Acumular caracteres alfanuméricos
                scanBuffer += e.key;
            }
        }, true);

        // Atajos de teclado globales en el POS
        window.addEventListener('keydown', (e) => {
            // Solo actuar si estamos en la vista de POS
            const posView = document.getElementById('view-pos');
            if (!posView || posView.classList.contains('hidden')) return;

            if (e.key === 'F2') {
                e.preventDefault();
                this.productSearchInput?.focus();
                this.productSearchInput?.select();
            } else if (e.key === 'F4') {
                e.preventDefault();
                if (this.cart.length > 0) this.openCheckoutModal('efectivo');
            } else if (e.key === 'F8') {
                e.preventDefault();
                if (this.cart.length > 0) this.openCheckoutModal('mercadopago');
            } else if (e.key === 'Escape') {
                if (this.checkoutModal && !this.checkoutModal.classList.contains('hidden')) {
                    this.closeCheckoutModal();
                }
            }
        });
    }

    render() {
        this.renderCategories();
        this.renderProducts();
        this.renderCart();
    }

    renderCategories() {
        if (!this.categoryPillsContainer) return;
        const categories = ['TODAS', ...(window.appStore.data.categories || [])];

        this.categoryPillsContainer.innerHTML = categories.map(cat => `
            <button class="px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all duration-150 ${
                this.selectedCategory === cat 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }" data-category="${cat}">
                ${cat}
            </button>
        `).join('');

        this.categoryPillsContainer.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectedCategory = btn.dataset.category;
                this.renderCategories();
                this.renderProducts();
            });
        });
    }

    getFilteredProducts() {
        const products = window.appStore.getProducts();
        return products.filter(p => {
            const matchesCat = this.selectedCategory === 'TODAS' || p.category === this.selectedCategory;
            const term = this.searchTerm;
            if (!term) return matchesCat;

            const matchesName = p.name.toLowerCase().includes(term);
            const matchesBarcode = p.barcode && p.barcode.toLowerCase().includes(term);
            const matchesCatText = p.category && p.category.toLowerCase().includes(term);
            return matchesCat && (matchesName || matchesBarcode || matchesCatText);
        });
    }

    renderProducts() {
        if (!this.productsGrid) return;
        const products = this.getFilteredProducts();

        if (products.length === 0) {
            this.productsGrid.innerHTML = `
                <div class="col-span-full py-12 text-center text-slate-400">
                    <svg class="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                    </svg>
                    <p class="font-medium">No se encontraron productos</p>
                    <p class="text-xs text-slate-400 mt-1">Pruebe con otro nombre o agregue el artículo en la pestaña de Stock.</p>
                </div>
            `;
            return;
        }

        this.productsGrid.innerHTML = products.map(p => {
            const isOutOfStock = p.stock <= 0;
            const isLowStock = p.stock > 0 && p.stock <= (p.minStock || 5);

            let stockBadge = `
                <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">
                    Stock: ${p.stock}
                </span>
            `;
            if (isOutOfStock) {
                stockBadge = `
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800">
                        SIN STOCK
                    </span>
                `;
            } else if (isLowStock) {
                stockBadge = `
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">
                        Quedan: ${p.stock}
                    </span>
                `;
            }

            return `
                <div class="product-card bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all p-3.5 flex flex-col justify-between cursor-pointer group select-none ${
                    isOutOfStock ? 'opacity-60 pointer-events-none' : ''
                }" data-product-id="${p.id}">
                    <div>
                        <div class="flex items-start justify-between gap-1 mb-1">
                            <span class="text-[11px] font-medium text-slate-500 uppercase tracking-wider truncate">${p.category}</span>
                            ${stockBadge}
                        </div>
                        <h4 class="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors text-sm line-clamp-2 leading-snug">
                            ${p.name}
                        </h4>
                        ${p.barcode ? `<span class="text-[10px] text-slate-400 block mt-0.5">Cod: ${p.barcode}</span>` : ''}
                    </div>

                    <div class="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span class="text-lg font-black text-slate-900">
                            ${Utils.formatCurrency(p.salePrice)}
                        </span>
                        <button class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        this.productsGrid.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => {
                const prodId = card.dataset.productId;
                const prod = window.appStore.getProductById(prodId);
                if (prod) {
                    this.addToCart(prod);
                    Utils.playSound('beep');
                }
            });
        });
    }

    addToCart(product, qty = 1) {
        if (product.stock <= 0) {
            Utils.toast(`"${product.name}" no tiene stock disponible`, 'warning');
            Utils.playSound('error');
            return;
        }

        const existing = this.cart.find(it => it.productId === product.id);
        const currentQty = existing ? existing.quantity : 0;

        if (currentQty + qty > product.stock) {
            Utils.toast(`No hay más stock disponible de "${product.name}" (Máx: ${product.stock})`, 'warning');
            Utils.playSound('error');
            return;
        }

        if (existing) {
            existing.quantity += qty;
            existing.subtotal = existing.quantity * existing.price;
        } else {
            this.cart.push({
                productId: product.id,
                name: product.name,
                category: product.category,
                price: Number(product.salePrice),
                costPrice: Number(product.costPrice) || 0,
                quantity: qty,
                subtotal: Number(product.salePrice) * qty,
                maxStock: product.stock
            });
        }

        this.renderCart();
    }

    updateItemQty(productId, newQty) {
        const item = this.cart.find(it => it.productId === productId);
        if (!item) return;

        const product = window.appStore.getProductById(productId);
        if (!product) return;

        const val = parseInt(newQty, 10);
        if (isNaN(val) || val <= 0) {
            this.removeItem(productId);
            return;
        }

        if (val > product.stock) {
            Utils.toast(`Stock máximo disponible: ${product.stock}`, 'warning');
            item.quantity = product.stock;
        } else {
            item.quantity = val;
        }

        item.subtotal = item.quantity * item.price;
        this.renderCart();
    }

    removeItem(productId) {
        this.cart = this.cart.filter(it => it.productId !== productId);
        this.renderCart();
    }

    clearCart() {
        this.cart = [];
        this.renderCart();
    }

    getCartTotal() {
        const subtotal = this.cart.reduce((sum, it) => sum + it.subtotal, 0);
        return Math.max(0, subtotal - this.discount);
    }

    getCartItemCount() {
        return this.cart.reduce((sum, it) => sum + it.quantity, 0);
    }

    renderCart() {
        if (!this.cartItemsList) return;

        const total = this.getCartTotal();
        const itemCount = this.getCartItemCount();

        if (this.cartTotalEl) this.cartTotalEl.textContent = Utils.formatCurrency(total);
        if (this.cartCountBadge) this.cartCountBadge.textContent = `${itemCount} art.`;

        if (this.payButton) {
            this.payButton.disabled = this.cart.length === 0;
            if (this.cart.length === 0) {
                this.payButton.classList.add('opacity-50', 'cursor-not-allowed');
            } else {
                this.payButton.classList.remove('opacity-50', 'cursor-not-allowed');
            }
        }

        if (this.cart.length === 0) {
            this.cartItemsList.innerHTML = `
                <div class="h-full flex flex-col items-center justify-center text-slate-400 py-10">
                    <svg class="w-14 h-14 mb-2 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                    </svg>
                    <p class="font-medium text-sm">El carrito está vacío</p>
                    <p class="text-xs text-slate-400">Escanee o elija artículos de la lista</p>
                </div>
            `;
            return;
        }

        this.cartItemsList.innerHTML = this.cart.map(item => `
            <div class="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors flex items-center justify-between gap-3">
                <div class="flex-1 min-w-0">
                    <h5 class="font-bold text-slate-800 text-sm truncate">${item.name}</h5>
                    <div class="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span>${Utils.formatCurrency(item.price)} c/u</span>
                    </div>
                </div>

                <div class="flex items-center gap-1.5">
                    <button class="w-7 h-7 rounded-lg bg-white border border-slate-300 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-700 btn-cart-dec" data-id="${item.productId}">-</button>
                    <input type="number" min="1" max="${item.maxStock}" value="${item.quantity}" class="w-10 h-7 text-center font-bold text-sm bg-white border border-slate-300 rounded-lg input-cart-qty" data-id="${item.productId}">
                    <button class="w-7 h-7 rounded-lg bg-white border border-slate-300 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-700 btn-cart-inc" data-id="${item.productId}">+</button>
                </div>

                <div class="text-right min-w-[70px]">
                    <span class="block font-black text-slate-900 text-sm">${Utils.formatCurrency(item.subtotal)}</span>
                    <button class="text-xs text-rose-500 hover:text-rose-700 underline btn-cart-remove" data-id="${item.productId}">Quitar</button>
                </div>
            </div>
        `).join('');

        // Eventos en items del carrito
        this.cartItemsList.querySelectorAll('.btn-cart-inc').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = this.cart.find(it => it.productId === btn.dataset.id);
                if (item) this.updateItemQty(item.productId, item.quantity + 1);
            });
        });

        this.cartItemsList.querySelectorAll('.btn-cart-dec').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = this.cart.find(it => it.productId === btn.dataset.id);
                if (item) this.updateItemQty(item.productId, item.quantity - 1);
            });
        });

        this.cartItemsList.querySelectorAll('.input-cart-qty').forEach(inp => {
            inp.addEventListener('change', () => {
                this.updateItemQty(inp.dataset.id, inp.value);
            });
        });

        this.cartItemsList.querySelectorAll('.btn-cart-remove').forEach(btn => {
            btn.addEventListener('click', () => {
                this.removeItem(btn.dataset.id);
            });
        });
    }

    // Modal de cobro
    openCheckoutModal(defaultMethod = 'efectivo') {
        if (this.cart.length === 0) {
            Utils.toast('Agregue artículos al carrito para cobrar', 'warning');
            return;
        }

        const total = this.getCartTotal();
        this.checkoutTotalDisplay.textContent = Utils.formatCurrency(total);
        this.setPaymentMethod(defaultMethod);

        if (this.cashAmountInput) {
            this.cashAmountInput.value = '';
            this.cashGiven = 0;
        }
        if (this.mpReferenceInput) {
            this.mpReferenceInput.value = '';
        }

        this.calculateChange();
        this.checkoutModal.classList.remove('hidden');

        // Focus al input apropiado
        setTimeout(() => {
            if (this.paymentMethod === 'efectivo') {
                this.cashAmountInput?.focus();
            } else if (this.paymentMethod === 'mercadopago') {
                this.mpReferenceInput?.focus();
            }
        }, 100);
    }

    closeCheckoutModal() {
        if (this.checkoutModal) {
            this.checkoutModal.classList.add('hidden');
        }
    }

    setPaymentMethod(method) {
        this.paymentMethod = method;
        const buttons = document.querySelectorAll('.payment-method-tab');
        buttons.forEach(btn => {
            const isSelected = btn.dataset.method === method;
            if (isSelected) {
                btn.classList.add('active', 'border-blue-600', 'bg-blue-50', 'text-blue-700');
                btn.classList.remove('border-slate-200', 'bg-white', 'text-slate-600');
            } else {
                btn.classList.remove('active', 'border-blue-600', 'bg-blue-50', 'text-blue-700');
                btn.classList.add('border-slate-200', 'bg-white', 'text-slate-600');
            }
        });

        const cashContainer = document.getElementById('checkout-cash-container');
        const mpContainer = document.getElementById('checkout-mp-container');

        if (method === 'efectivo') {
            cashContainer?.classList.remove('hidden');
            mpContainer?.classList.add('hidden');
            this.cashAmountInput?.focus();
        } else if (method === 'mercadopago') {
            cashContainer?.classList.add('hidden');
            mpContainer?.classList.remove('hidden');
            this.mpReferenceInput?.focus();
        }

        this.calculateChange();
    }

    calculateChange() {
        const total = this.getCartTotal();
        if (this.paymentMethod === 'efectivo') {
            const given = this.cashGiven || 0;
            const change = given - total;

            if (given <= 0) {
                this.changeDisplay.textContent = '$ 0';
                this.changeContainer.classList.remove('bg-emerald-50', 'border-emerald-300', 'bg-rose-50', 'border-rose-300');
                this.changeContainer.classList.add('bg-slate-50', 'border-slate-200');
            } else if (change >= 0) {
                this.changeDisplay.textContent = Utils.formatCurrency(change);
                this.changeContainer.classList.remove('bg-slate-50', 'border-slate-200', 'bg-rose-50', 'border-rose-300');
                this.changeContainer.classList.add('bg-emerald-50', 'border-emerald-300');
            } else {
                this.changeDisplay.textContent = `Faltan ${Utils.formatCurrency(Math.abs(change))}`;
                this.changeContainer.classList.remove('bg-slate-50', 'border-slate-200', 'bg-emerald-50', 'border-emerald-300');
                this.changeContainer.classList.add('bg-rose-50', 'border-rose-300');
            }
        }
    }

    finalizeSale() {
        const total = this.getCartTotal();
        const user = window.appStore.currentSession?.user;
        const activeShift = window.appStore.getActiveShift(user?.id);

        if (!activeShift) {
            Utils.toast('Debe abrir un turno de caja antes de registrar ventas', 'error');
            Utils.playSound('error');
            return;
        }

        if (this.paymentMethod === 'efectivo' && this.cashGiven > 0 && this.cashGiven < total) {
            Utils.toast(`El monto entregado (${Utils.formatCurrency(this.cashGiven)}) es menor al total (${Utils.formatCurrency(total)})`, 'warning');
            Utils.playSound('error');
            return;
        }

        const change = this.paymentMethod === 'efectivo' && this.cashGiven >= total 
            ? this.cashGiven - total 
            : 0;

        const saleData = {
            shiftId: activeShift.id,
            userId: user.id,
            userName: user.name,
            items: [...this.cart],
            subtotal: total + this.discount,
            discount: this.discount,
            total: total,
            paymentMethod: this.paymentMethod,
            cashReceived: this.paymentMethod === 'efectivo' ? (this.cashGiven || total) : 0,
            changeGiven: change,
            mpReference: this.mpReferenceInput?.value?.trim() || ''
        };

        try {
            const recordedSale = window.appStore.recordSale(saleData);
            Utils.playSound('success');
            Utils.toast('¡Venta registrada con éxito!', 'success');

            // Preguntar o imprimir ticket
            this.closeCheckoutModal();
            this.clearCart();
            this.renderProducts();

            // Abrir popup de ticket
            setTimeout(() => {
                if (confirm('¿Desea imprimir el comprobante de venta para el cliente?')) {
                    Utils.printSaleTicket(recordedSale);
                }
            }, 100);

            // Refrescar vistas si están abiertas
            window.appController?.refreshHeaderStats();

        } catch (err) {
            Utils.toast(err.message, 'error');
            Utils.playSound('error');
        }
    }
}

window.POSController = POSController;
