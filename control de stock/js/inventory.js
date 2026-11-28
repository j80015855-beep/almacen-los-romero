/**
 * KioscoControl - Módulo de Inventario y Control de Stock
 */

class InventoryController {
    constructor() {
        this.searchTerm = '';
        this.selectedCategory = 'TODAS';
        this.filterLowStockOnly = false;
        this.editingProductId = null;

        this.initElements();
        this.bindEvents();
    }

    initElements() {
        this.searchInput = document.getElementById('inv-search-input');
        this.categoryFilter = document.getElementById('inv-category-filter');
        this.lowStockCheckbox = document.getElementById('inv-lowstock-filter');
        this.productsTableBody = document.getElementById('inv-table-body');
        this.newProductBtn = document.getElementById('inv-new-product-btn');
        this.exportExcelBtn = document.getElementById('inv-export-excel-btn');
        this.totalProductsBadge = document.getElementById('inv-total-products');
        this.totalValuationBadge = document.getElementById('inv-total-valuation');
        this.lowStockCountBadge = document.getElementById('inv-lowstock-count');

        // Modal de producto
        this.modal = document.getElementById('modal-product');
        this.modalTitle = document.getElementById('modal-product-title');
        this.modalForm = document.getElementById('product-form');
        this.modalCloseBtn = document.getElementById('modal-product-close');
        this.modalCancelBtn = document.getElementById('product-cancel-btn');

        // Campos del formulario
        this.fieldId = document.getElementById('prod-id');
        this.fieldBarcode = document.getElementById('prod-barcode');
        this.fieldName = document.getElementById('prod-name');
        this.fieldCategory = document.getElementById('prod-category');
        this.fieldCost = document.getElementById('prod-cost');
        this.fieldPrice = document.getElementById('prod-price');
        this.fieldStock = document.getElementById('prod-stock');
        this.fieldMinStock = document.getElementById('prod-min-stock');
        this.marginDisplay = document.getElementById('prod-margin-display');
        this.genBarcodeBtn = document.getElementById('btn-gen-barcode');
    }

    bindEvents() {
        if (this.searchInput) {
            this.searchInput.addEventListener('input', (e) => {
                this.searchTerm = e.target.value.toLowerCase().trim();
                this.renderTable();
            });
        }

        if (this.categoryFilter) {
            this.categoryFilter.addEventListener('change', (e) => {
                this.selectedCategory = e.target.value;
                this.renderTable();
            });
        }

        if (this.lowStockCheckbox) {
            this.lowStockCheckbox.addEventListener('change', (e) => {
                this.filterLowStockOnly = e.target.checked;
                this.renderTable();
            });
        }

        if (this.newProductBtn) {
            this.newProductBtn.addEventListener('click', () => {
                this.openModal();
            });
        }

        if (this.exportExcelBtn) {
            this.exportExcelBtn.addEventListener('click', () => {
                this.exportToExcel();
            });
        }

        if (this.modalCloseBtn) {
            this.modalCloseBtn.addEventListener('click', () => this.closeModal());
        }
        if (this.modalCancelBtn) {
            this.modalCancelBtn.addEventListener('click', () => this.closeModal());
        }

        // Cálculo de margen en tiempo real
        const calcMargin = () => {
            const cost = parseFloat(this.fieldCost.value) || 0;
            const price = parseFloat(this.fieldPrice.value) || 0;
            if (cost > 0 && price > 0) {
                const margin = ((price - cost) / cost) * 100;
                const gain = price - cost;
                this.marginDisplay.textContent = `Margen: +${margin.toFixed(1)}% (Ganancia: ${Utils.formatCurrency(gain)})`;
                this.marginDisplay.className = 'text-xs font-semibold text-emerald-600 mt-1';
            } else {
                this.marginDisplay.textContent = 'Ingrese costo y precio para ver el margen';
                this.marginDisplay.className = 'text-xs text-slate-400 mt-1';
            }
        };

        if (this.fieldCost) this.fieldCost.addEventListener('input', calcMargin);
        if (this.fieldPrice) this.fieldPrice.addEventListener('input', calcMargin);

        // Generar código de barras aleatorio para artículos caseros o sin código
        if (this.genBarcodeBtn) {
            this.genBarcodeBtn.addEventListener('click', () => {
                const randomCode = '779' + Math.floor(1000000000 + Math.random() * 9000000000);
                this.fieldBarcode.value = randomCode;
            });
        }

        // Envío del formulario
        if (this.modalForm) {
            this.modalForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveProduct();
            });
        }
    }

    render() {
        this.populateCategoryFilter();
        this.populateCategorySelectModal();
        this.renderTable();
        this.updateStats();
    }

    populateCategoryFilter() {
        if (!this.categoryFilter) return;
        const categories = window.appStore.data.categories || [];
        this.categoryFilter.innerHTML = `
            <option value="TODAS">Todas las categorías</option>
            ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
        `;
        this.categoryFilter.value = this.selectedCategory;
    }

    populateCategorySelectModal() {
        if (!this.fieldCategory) return;
        const categories = window.appStore.data.categories || [];
        this.fieldCategory.innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join('');
    }

    updateStats() {
        const products = window.appStore.getProducts();
        let totalValuation = 0;
        let lowStockCount = 0;

        products.forEach(p => {
            totalValuation += (Number(p.costPrice) || 0) * (Number(p.stock) || 0);
            if (p.stock <= (p.minStock || 5)) {
                lowStockCount++;
            }
        });

        if (this.totalProductsBadge) this.totalProductsBadge.textContent = products.length;
        if (this.totalValuationBadge) this.totalValuationBadge.textContent = Utils.formatCurrency(totalValuation);
        if (this.lowStockCountBadge) this.lowStockCountBadge.textContent = lowStockCount;
    }

    getFilteredProducts() {
        const products = window.appStore.getProducts();
        return products.filter(p => {
            const matchesCat = this.selectedCategory === 'TODAS' || p.category === this.selectedCategory;
            const isLow = p.stock <= (p.minStock || 5);
            const matchesLowStock = !this.filterLowStockOnly || isLow;

            const term = this.searchTerm;
            if (!term) return matchesCat && matchesLowStock;

            const matchesName = p.name.toLowerCase().includes(term);
            const matchesBarcode = p.barcode && p.barcode.toLowerCase().includes(term);
            return matchesCat && matchesLowStock && (matchesName || matchesBarcode);
        });
    }

    renderTable() {
        if (!this.productsTableBody) return;
        const products = this.getFilteredProducts();

        if (products.length === 0) {
            this.productsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-10 text-center text-slate-400">
                        No se encontraron productos con los filtros seleccionados.
                    </td>
                </tr>
            `;
            return;
        }

        this.productsTableBody.innerHTML = products.map(p => {
            const isOutOfStock = p.stock <= 0;
            const isLowStock = p.stock > 0 && p.stock <= (p.minStock || 5);

            let stockBadge = `<span class="px-2 py-1 rounded text-xs font-bold bg-emerald-100 text-emerald-800">${p.stock} un.</span>`;
            if (isOutOfStock) {
                stockBadge = `<span class="px-2 py-1 rounded text-xs font-bold bg-rose-100 text-rose-800">AGOTADO</span>`;
            } else if (isLowStock) {
                stockBadge = `<span class="px-2 py-1 rounded text-xs font-bold bg-amber-100 text-amber-800">${p.stock} un. (Bajo)</span>`;
            }

            const cost = Number(p.costPrice) || 0;
            const price = Number(p.salePrice) || 0;
            const margin = cost > 0 ? (((price - cost) / cost) * 100).toFixed(0) : '0';

            return `
                <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100">
                    <td class="py-3 px-4 font-mono text-xs text-slate-500">
                        ${p.barcode || '<span class="text-slate-300">S/C</span>'}
                    </td>
                    <td class="py-3 px-4">
                        <div class="font-bold text-slate-800">${p.name}</div>
                        <div class="text-xs text-slate-400">${p.category}</div>
                    </td>
                    <td class="py-3 px-4 text-slate-600 text-sm">
                        ${Utils.formatCurrency(p.costPrice)}
                    </td>
                    <td class="py-3 px-4 font-bold text-slate-900 text-sm">
                        ${Utils.formatCurrency(p.salePrice)}
                        <span class="text-[10px] text-emerald-600 block font-normal">+${margin}% marg.</span>
                    </td>
                    <td class="py-3 px-4 text-center">
                        ${stockBadge}
                    </td>
                    <td class="py-3 px-4">
                        <div class="flex items-center justify-center gap-1">
                            <button class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center btn-quick-stock" data-id="${p.id}" data-delta="-1" title="Restar 1">-</button>
                            <button class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center btn-quick-stock" data-id="${p.id}" data-delta="1" title="Sumar 1">+</button>
                            <button class="w-7 h-6 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center btn-quick-stock" data-id="${p.id}" data-delta="10" title="Sumar 10">+10</button>
                        </div>
                    </td>
                    <td class="py-3 px-4 text-right">
                        <div class="flex items-center justify-end gap-2">
                            <button class="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors btn-edit-prod" data-id="${p.id}" title="Editar artículo">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                            </button>
                            <button class="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors btn-del-prod" data-id="${p.id}" title="Eliminar artículo">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        // Eventos en botones de la tabla
        this.productsTableBody.querySelectorAll('.btn-quick-stock').forEach(btn => {
            btn.addEventListener('click', () => {
                const prodId = btn.dataset.id;
                const delta = parseInt(btn.dataset.delta, 10);
                const newStock = window.appStore.updateStock(prodId, delta);
                Utils.toast(`Stock actualizado: ${newStock} unidades`, 'info', 1500);
                this.render();
                // Actualizar POS si está en memoria
                window.posController?.renderProducts();
            });
        });

        this.productsTableBody.querySelectorAll('.btn-edit-prod').forEach(btn => {
            btn.addEventListener('click', () => {
                this.openModal(btn.dataset.id);
            });
        });

        this.productsTableBody.querySelectorAll('.btn-del-prod').forEach(btn => {
            btn.addEventListener('click', () => {
                const prod = window.appStore.getProductById(btn.dataset.id);
                if (prod && confirm(`¿Desea dar de baja el producto "${prod.name}"?`)) {
                    window.appStore.deleteProduct(prod.id);
                    Utils.toast('Producto eliminado del inventario', 'success');
                    this.render();
                    window.posController?.renderProducts();
                }
            });
        });
    }

    openModal(productId = null) {
        this.editingProductId = productId;
        this.populateCategorySelectModal();

        if (productId) {
            const p = window.appStore.getProductById(productId);
            if (!p) return;
            this.modalTitle.textContent = 'Editar Artículo';
            this.fieldId.value = p.id;
            this.fieldBarcode.value = p.barcode || '';
            this.fieldName.value = p.name;
            this.fieldCategory.value = p.category;
            this.fieldCost.value = p.costPrice;
            this.fieldPrice.value = p.salePrice;
            this.fieldStock.value = p.stock;
            this.fieldMinStock.value = p.minStock || 5;

            const margin = p.costPrice > 0 ? (((p.salePrice - p.costPrice) / p.costPrice) * 100).toFixed(1) : 0;
            this.marginDisplay.textContent = `Margen: +${margin}%`;
        } else {
            this.modalTitle.textContent = 'Nuevo Artículo para el Quiosco';
            this.modalForm.reset();
            this.fieldId.value = '';
            this.fieldStock.value = '10';
            this.fieldMinStock.value = '5';
            this.marginDisplay.textContent = 'Ingrese costo y precio para ver el margen';
        }

        this.modal.classList.remove('hidden');
        setTimeout(() => this.fieldName.focus(), 100);
    }

    closeModal() {
        if (this.modal) {
            this.modal.classList.add('hidden');
            this.editingProductId = null;
        }
    }

    saveProduct() {
        const name = this.fieldName.value.trim();
        const barcode = this.fieldBarcode.value.trim();
        const category = this.fieldCategory.value;
        const costPrice = parseFloat(this.fieldCost.value) || 0;
        const salePrice = parseFloat(this.fieldPrice.value) || 0;
        const stock = parseInt(this.fieldStock.value, 10) || 0;
        const minStock = parseInt(this.fieldMinStock.value, 10) || 5;

        if (!name) {
            Utils.toast('El nombre del producto es obligatorio', 'warning');
            return;
        }
        if (salePrice <= 0) {
            Utils.toast('El precio de venta debe ser mayor a 0', 'warning');
            return;
        }

        const productData = {
            id: this.fieldId.value || null,
            name,
            barcode,
            category,
            costPrice,
            salePrice,
            stock,
            minStock
        };

        try {
            window.appStore.saveProduct(productData);
            Utils.toast(this.fieldId.value ? '¡Producto actualizado correctamente!' : '¡Nuevo producto cargado al quiosco!', 'success');
            this.closeModal();
            this.render();
            window.posController?.render();
        } catch (err) {
            Utils.toast(err.message, 'error');
        }
    }

    exportToExcel() {
        const products = window.appStore.getProducts();
        const headers = ['Código de Barras', 'Nombre', 'Categoría', 'Precio Costo ($)', 'Precio Venta ($)', 'Stock Actual', 'Stock Mínimo', 'Margen %'];
        const rows = products.map(p => {
            const margin = p.costPrice > 0 ? (((p.salePrice - p.costPrice) / p.costPrice) * 100).toFixed(1) : '0';
            return [
                p.barcode || '',
                p.name,
                p.category,
                p.costPrice,
                p.salePrice,
                p.stock,
                p.minStock || 5,
                margin + '%'
            ];
        });

        Utils.exportToExcelCSV(`Inventario_Kiosco_${new Date().toISOString().slice(0, 10)}`, rows, headers);
        Utils.toast('Archivo Excel/CSV descargado con éxito', 'success');
    }
}

window.InventoryController = InventoryController;
