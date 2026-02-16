/**
 * Financial App Logic
 * Handles state, local storage persistence, and UI rendering.
 */

const app = {
    data: {
        currentView: 'gastos',
        currentGastosTab: 'anotar',
        expenses: [],
        participants: [],
        tempAttachments: {},
        maxRefIds: 1544,
        currentExpenseId: null
    },

    init: () => {
        // ---------------------------------------------------------
        // ROBUST DATA LOADING (THE "DATABASE" FIX)
        // ---------------------------------------------------------
        // 1. Try to load existing data from the browser's database (LocalStorage)
        const dbExpenses = localStorage.getItem('expenses');
        const dbParticipants = localStorage.getItem('participants');

        // 2. Load Participants
        if (dbParticipants) {
            try {
                app.data.participants = JSON.parse(dbParticipants);
                console.log("Database: Participants loaded.", app.data.participants.length);
            } catch (e) {
                console.error("Database Error: Could not parse participants.", e);
                // If corruption, we might need to reset, but let's try to keep what we can or regenerate
                app.data.participants = app.generateRandomParticipants(10);
                app.saveData();
            }
        } else {
            console.log("Database: No participants found. Generating new database.");
            app.data.participants = app.generateRandomParticipants(10);
            localStorage.setItem('participants', JSON.stringify(app.data.participants));
        }

        // 3. Load Expenses
        if (dbExpenses) {
            try {
                app.data.expenses = JSON.parse(dbExpenses);
                console.log("Database: Expenses loaded.", app.data.expenses.length);
            } catch (e) {
                console.error("Database Error: Could not parse expenses.", e);
                app.data.expenses = []; // Fallback to empty if corrupted
            }
        } else {
            console.log("Database: No expenses found. Starting fresh.");
            app.data.expenses = [];
        }

        // ---------------------------------------------------------
        // UI INITIALIZATION
        // ---------------------------------------------------------
        app.updateRefNumber();
        const dateInput = document.getElementById('date');
        if (dateInput) {
            dateInput.valueAsDate = new Date();
        }

        app.renderParticipantsDropdown();
        app.renderParticipantsTable();

        // Always render expenses at start to show what we have
        app.renderExpenses();

        // ---------------------------------------------------------
        // BROWSER HISTORY SETUP
        // ---------------------------------------------------------
        window.addEventListener('popstate', (event) => {
            if (event.state) {
                const { view, tab, expenseId } = event.state;
                if (expenseId) {
                    app.showExpenseDetail(expenseId, false);
                } else if (tab) {
                    app.switchGastosTab(tab, false);
                } else if (view) {
                    app.navigate(view, false);
                }
            } else {
                // Default state
                app.navigate('gastos', false);
            }
        });

        // Initial state
        history.replaceState({ view: 'gastos', tab: 'anotar' }, '', '');
    },

    /** HELPER: GENERATE RANDOM DATA */
    generateRandomParticipants: (count) => {
        const names = [
            "Usuario Generico 1", "Usuario Generico 2",
            "Usuario Generico 3", "Usuario Generico 4",
            "Usuario Generico 5", "Usuario Generico 6",
            "Usuario Generico 7", "Usuario Generico 8",
            "Usuario Generico 9", "Usuario Generico 10"
        ];

        const participants = [];
        for (let i = 0; i < count; i++) {
            const sex = Math.random() > 0.5 ? 'Masculino' : 'Femenino';
            const age = Math.floor(Math.random() * (60 - 18) + 18);

            // Generate 12 digit ID like 123 4567 8901
            const id1 = Math.floor(Math.random() * 900) + 100;
            const id2 = Math.floor(Math.random() * 9000) + 1000;
            const id3 = Math.floor(Math.random() * 9000) + 1000;

            participants.push({
                id: Date.now().toString() + i, // Unique ID
                name: names[i] || `Participante ${i}`,
                age: age,
                sex: sex,
                cedula: `${id1} ${id2} ${id3}`,
                isMember: 'Miembro',
                isDonor: Math.random() > 0.2,
                phone: `+51 9${Math.floor(Math.random() * 10)} ${Math.floor(Math.random() * 100)} ${Math.floor(Math.random() * 100)}`,
                email: `usuario_prueba_${i}@email.com`,
                address: `Av. Las Palmeras ${Math.floor(Math.random() * 1000)}, Lima`,
                dob: `${Math.floor(Math.random() * 28) + 1} ene. ${2026 - age}`
            });
        }
        return participants;
    },

    /** DATA HANDLING */
    saveData: () => {
        localStorage.setItem('expenses', JSON.stringify(app.data.expenses));
        localStorage.setItem('participants', JSON.stringify(app.data.participants));
    },

    navigate: (viewName, push = true) => {
        app.data.currentView = viewName;
        document.getElementById('view-gastos').classList.add('hidden');
        document.getElementById('view-participantes').classList.add('hidden');
        const detailView = document.getElementById('view-expense-detail');
        if (detailView) detailView.classList.add('hidden');

        document.getElementById(`view-${viewName}`).classList.remove('hidden');

        const titleMap = { 'gastos': 'Gastos', 'participantes': 'Participantes' };
        const pageTitle = document.getElementById('page-title');
        if (pageTitle) pageTitle.innerText = titleMap[viewName] || 'Sistema';

        if (push) {
            history.pushState({ view: viewName }, '', '');
        }
    },

    switchGastosTab: (tabName, push = true) => {
        app.data.currentGastosTab = tabName;
        const formSection = document.getElementById('gastos-form-section');
        const listSection = document.getElementById('gastos-list-section');
        const tabAnotar = document.getElementById('tab-anotar');
        const tabResumen = document.getElementById('tab-resumen');

        // Reset document review status when switching away from detail
        app.resetReviewStatus();

        // Ensure Detail is hidden when switching tabs
        const detailView = document.getElementById('view-expense-detail');
        if (detailView) detailView.classList.add('hidden');

        // Ensure Main View is visible
        document.getElementById('view-gastos').classList.remove('hidden');

        if (tabName === 'anotar') {
            formSection.classList.remove('hidden');
            listSection.classList.add('hidden');

            tabAnotar.classList.add('border-blue-600', 'text-blue-600');
            tabAnotar.classList.remove('border-transparent', 'text-gray-500');

            tabResumen.classList.remove('border-blue-600', 'text-blue-600');
            tabResumen.classList.add('border-transparent', 'text-gray-500');

            app.updateRefNumber();

        } else {
            formSection.classList.add('hidden');
            listSection.classList.remove('hidden');

            tabResumen.classList.add('border-blue-600', 'text-blue-600');
            tabResumen.classList.remove('border-transparent', 'text-gray-500');

            tabAnotar.classList.remove('border-blue-600', 'text-blue-600');
            tabAnotar.classList.add('border-transparent', 'text-gray-500');

            app.renderExpenses();
        }

        if (push) {
            history.pushState({ view: 'gastos', tab: tabName }, '', '');
        }
    },

    // ... (rest of code) ...

    /** LOGIC: EXPENSE DETAIL (FULL PAGE) */
    showExpenseDetail: (id, push = true) => {
        const item = app.data.expenses.find(e => e.id === id);
        if (!item) return;

        // Reset previous status if any
        app.resetReviewStatus();
        app.data.currentExpenseId = id;

        // VISIBILITY: Hide List, Show Detail
        document.getElementById('view-gastos').classList.add('hidden');
        const detailView = document.getElementById('view-expense-detail');
        detailView.classList.remove('hidden');

        // Scroll to top
        window.scrollTo(0, 0);

        if (push) {
            history.pushState({ view: 'gastos', tab: 'resumen', expenseId: id }, '', '');
        }

        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
        const setHTML = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

        setVal('modal-ref', item.ref);
        setVal('modal-amount', item.amount);
        setVal('modal-date', item.date);
        setHTML('modal-status', `<span class="px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-bold uppercase">${item.status}</span>`);
        setVal('modal-paid-to', item.paidToName);
        setVal('modal-purpose', item.purpose);

        // Render Attachments List (ENHANCED PREVIEWS)
        const list = document.getElementById('modal-attachments-list');
        if (list) {
            list.innerHTML = '';
            if (item.documents && item.documents.length > 0) {
                item.documents.forEach((doc, index) => {
                    const isImage = doc.data.startsWith('data:image') || /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.name);

                    const card = document.createElement('div');
                    card.className = "relative w-full h-64 rounded-lg overflow-hidden shadow-md group border border-gray-200 bg-gray-50";

                    let backgroundContent = '';
                    if (isImage) {
                        backgroundContent = `<img src="${doc.data}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110">`;
                    } else if (doc.data.startsWith('data:application/pdf') || doc.name.toLowerCase().endsWith('.pdf')) {
                        // PDF Preview using iframe
                        backgroundContent = `
                            <iframe src="${doc.data}#toolbar=0&navpanes=0&scrollbar=0&view=FitH" 
                                    class="w-full h-full border-none pointer-events-none bg-white">
                            </iframe>`;
                    } else {
                        backgroundContent = `
                            <div class="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
                                <i class="fas fa-file-alt text-5xl mb-2 text-gray-400"></i>
                                <span class="text-xs font-semibold px-4 text-center truncate w-full">${doc.name}</span>
                            </div>`;
                    }

                    card.innerHTML = `
                        ${backgroundContent}
                        
                        <!-- Overlay -->
                        <div class="absolute inset-0 bg-black bg-opacity-40 flex flex-col items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            
                            ${doc.reviewed
                            ? `<!-- REVIEWED STATE (Green Badge) -->
                                   <div class="bg-[#5cb85c] text-white px-8 py-3 rounded-md shadow-lg flex flex-col items-center animate-bounce-short">
                                        <div class="bg-white rounded-full p-1 mb-1">
                                            <i class="fas fa-check text-[#5cb85c] text-2xl"></i>
                                        </div>
                                        <span class="font-bold text-lg">Revisado</span>
                                   </div>`
                            : `<!-- INITIAL STATE (Blue Button) -->
                                   <button type="button" onclick="app.previewImage(${item.id}, ${index})" class="bg-[#2f7abb] hover:bg-[#256396] text-white font-bold py-2 px-6 rounded-md shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 flex items-center cursor-pointer">
                                     <i class="fas fa-check-circle mr-2"></i> Revisar
                                   </button>`
                        }

                            <!-- Eliminar Button (Text/Icon) -->
                            <button type="button" onclick="app.deleteAttachment(${item.id}, '${doc.type}')" class="text-white hover:text-red-300 font-medium text-lg flex items-center mt-2 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 delay-75 shadow-sm text-shadow">
                                <i class="far fa-trash-alt mr-2"></i> Eliminar
                            </button>

                             <!-- Tag Label -->
                             <span class="absolute bottom-3 left-3 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                                ${doc.type}
                             </span>
                        </div>
                    `;
                    list.appendChild(card);
                });
            } else {
                list.innerHTML = `
                    <div class="col-span-full flex flex-col items-center justify-center py-12 px-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-400 bg-gray-50/50">
                        <i class="fas fa-cloud-upload-alt text-4xl mb-3 text-gray-300"></i>
                        <p class="font-medium">No hay documentos adjuntos</p>
                        <p class="text-xs">Usa el botón "Adjuntar documentos" para agregar evidencias.</p>
                    </div>
                `;
            }
        }

        // Setup Dynamic Attachment Form
        const dynContainer = document.getElementById('modal-dynamic-attachments');
        if (dynContainer) {
            dynContainer.innerHTML = '';
            let docTypes = [];
            if (item.category === 'Presupuesto') docTypes = ['Solicitud de Presupuesto', 'Boleta - Presupuesto'];
            else if (item.category.includes('Ofrendas de ayuno')) docTypes = ['Hoja de Autosuficiencia', 'Boleta - Ofrendas de Ayuno'];
            else docTypes = ['Boleta General', 'Otro Documento'];

            docTypes.forEach(type => {
                const div = document.createElement('div');
                div.className = "border border-gray-200 rounded-lg bg-white p-4 hover:border-blue-300 transition shadow-sm";
                div.innerHTML = `
                    <label class="block text-sm font-bold text-gray-700 mb-2 flex items-center">
                        <i class="fas fa-upload text-blue-400 mr-2"></i> ${type}
                    </label>
                    <input type="file" onchange="app.handleDetailFileUpload(this, '${type}', ${item.id})" class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"/>
                `;
                dynContainer.appendChild(div);
            });
        }
    },

    closeExpenseDetail: () => {
        // Reset "reviewed" status before closing
        app.resetReviewStatus();

        // HIDE Detail, SHOW Gastos List
        const detailView = document.getElementById('view-expense-detail');
        if (detailView) detailView.classList.add('hidden');

        document.getElementById('view-gastos').classList.remove('hidden');

        // Ensure "Resumen" tab is active visually (it should be already but just in case)
        app.switchGastosTab('resumen', false);

        const form = document.getElementById('detail-attachment-form');
        if (form) form.classList.add('hidden');

        // Restore scroll
        window.scrollTo(0, 0);

        // Go back in history if possible (to maintain back button consistency)
        // If the user clicked "Volver", we want them to feel like they pressed the back button
        // However, we only do this if push was true previously. 
        // For simplicity, we just navigate to the list state.
        history.pushState({ view: 'gastos', tab: 'resumen' }, '', '');
    },

    resetReviewStatus: () => {
        if (app.data.currentExpenseId) {
            const expense = app.data.expenses.find(e => e.id === app.data.currentExpenseId);
            if (expense && expense.documents) {
                expense.documents.forEach(doc => doc.reviewed = false);
                app.saveData();
            }
            app.data.currentExpenseId = null;
        }
    },

    toggleDetailAttachmentForm: () => {
        const form = document.getElementById('detail-attachment-form');
        if (form) form.classList.toggle('hidden');
    },

    handleDetailFileUpload: (input, type, expenseId) => {
        const file = input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (e) {
            const newDoc = { type, name: file.name, data: e.target.result };
            const eIndex = app.data.expenses.findIndex(e => e.id === expenseId);
            if (eIndex > -1) {
                if (!app.data.expenses[eIndex].documents) app.data.expenses[eIndex].documents = [];
                app.data.expenses[eIndex].documents.push(newDoc);
                app.saveData();
                app.showExpenseDetail(expenseId);
                alert('Documento agregado correctamente.');
            }
        };
        reader.readAsDataURL(file);
    },

    /** LOGIC: ANOTAR GASTOS */
    handleCategoryChange: () => {
        const category = document.getElementById('category').value;
        const msgContainer = document.getElementById('default-attachment-msg');
        const dynContainer = document.getElementById('dynamic-attachments');

        // Reset
        dynContainer.innerHTML = '';
        app.data.tempAttachments = {};

        if (!category) {
            msgContainer.classList.remove('hidden');
            dynContainer.classList.add('hidden');
            return;
        }

        msgContainer.classList.add('hidden');
        dynContainer.classList.remove('hidden');

        let docTypes = [];
        if (category === 'Presupuesto') {
            docTypes = ['Solicitud de Presupuesto', 'Boleta - Presupuesto'];
        } else if (category.includes('Ofrendas de ayuno')) {
            docTypes = ['Hoja de Autosuficiencia', 'Boleta - Ofrendas de Ayuno'];
        } else {
            docTypes = ['Boleta General', 'Otro Documento'];
        }

        docTypes.forEach(type => {
            const div = document.createElement('div');
            div.className = "border border-gray-200 rounded-lg p-4 bg-white shadow-sm flex flex-col justify-between";
            const inputId = `file-${type.replace(/\s/g, '-')}`;

            div.innerHTML = `
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-2">${type}</label>
                    <input type="file" id="${inputId}" onchange="app.handleFileUpload(this, '${type}')" class="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                </div>
                <div id="preview-${inputId}" class="mt-3 text-xs text-green-600 hidden font-medium flex items-center">
                    <i class="fas fa-check-circle mr-1"></i> Archivo listo
                </div>
            `;
            dynContainer.appendChild(div);
        });
    },

    handleFileUpload: (input, type) => {
        const file = input.files[0];
        const previewId = `preview-${input.id}`;

        if (!file) {
            delete app.data.tempAttachments[type];
            document.getElementById(previewId).classList.add('hidden');
            return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            app.data.tempAttachments[type] = {
                type: type,
                name: file.name,
                data: e.target.result // Base64
            };
            document.getElementById(previewId).classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    },

    updateRefNumber: () => {
        // Calculate next ID based on current list
        let maxId = 1543;
        if (app.data.expenses && app.data.expenses.length > 0) {
            const currentIds = app.data.expenses.map(item => parseInt(item.ref || 0));
            maxId = Math.max(maxId, ...currentIds);
        }
        const refInput = document.getElementById('ref-number');
        if (refInput) refInput.value = maxId + 1;
    },

    resetForm: () => {
        const form = document.getElementById('expense-form');
        if (form) form.reset();

        const dateInput = document.getElementById('date');
        if (dateInput) dateInput.valueAsDate = new Date();

        app.handleCategoryChange();
        app.updateRefNumber();
    },

    saveExpense: () => {
        const ref = document.getElementById('ref-number').value;
        const date = document.getElementById('date').value;
        const paidToId = document.getElementById('paid-to').value;
        const purpose = document.getElementById('purpose').value;
        const category = document.getElementById('category').value;
        const amount = document.getElementById('amount').value;

        const documents = Object.values(app.data.tempAttachments);

        if (!paidToId || !category || !amount) {
            alert('Por favor complete todos los campos obligatorios.');
            return;
        }

        const newExpense = {
            id: Date.now(),
            ref,
            date,
            paidToId,
            paidToName: app.getParticipantName(paidToId),
            purpose,
            category,
            amount: parseFloat(amount).toFixed(2),
            documents,
            status: 'Aprobado', // AUTO-APPROVE REQUESTED BY USER
            paymentType: 'TEF',
            timestamp: Date.now()
        };

        app.data.expenses.unshift(newExpense);
        app.saveData(); // SAVE TO DATABASE

        alert('Gasto guardado correctamente.');
        app.resetForm();
        // Stay on form
    },

    /** LOGIC: RESUMEN DE GASTOS */
    clearFilters: () => {
        document.getElementById('search-filter').value = '';
        document.getElementById('date-filter').value = 'all';
        // document.getElementById('category-filter') - removed if not in HTML, verify ID
        document.getElementById('doc-filter').value = 'all';

        // Reset date inputs if they exist
        const dStart = document.getElementById('date-start');
        const dEnd = document.getElementById('date-end');
        if (dStart) dStart.value = '';
        if (dEnd) dEnd.value = '';

        app.renderExpenses();
    },

    renderExpenses: () => {
        const tbody = document.getElementById('expenses-table-body');
        if (!tbody) return;

        tbody.innerHTML = '';

        const searchInput = document.getElementById('search-filter');
        const docFilterInput = document.getElementById('doc-filter');
        const dateFilterInput = document.getElementById('date-filter');

        const search = searchInput ? searchInput.value.toLowerCase() : '';
        const docFilter = docFilterInput ? docFilterInput.value : 'all';
        const dateFilter = dateFilterInput ? dateFilterInput.value : 'all';

        // Custom dates
        const dateStartInput = document.getElementById('date-start');
        const dateEndInput = document.getElementById('date-end');
        const dateStart = dateStartInput ? dateStartInput.value : '';
        const dateEnd = dateEndInput ? dateEndInput.value : '';

        const customDateContainer = document.getElementById('custom-date-container');
        if (customDateContainer) {
            if (dateFilter === 'custom') customDateContainer.classList.remove('hidden');
            else customDateContainer.classList.add('hidden');
        }

        if (!app.data.expenses || app.data.expenses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="px-6 py-12 text-center text-gray-400 italic">No tienes gastos registrados aún.</td></tr>';
            return;
        }

        const filtered = app.data.expenses.filter(item => {
            const matchesSearch = (item.purpose || '').toLowerCase().includes(search) ||
                (item.paidToName || '').toLowerCase().includes(search) ||
                (item.ref || '').toString().includes(search);

            // Note: Category filter was in HTML in screenshot but maybe not in code logic, adding generic check if exists
            // const matchesCategory = catFilter === 'all' || item.category === catFilter;

            const matchesDoc = docFilter === 'all' || (item.documents && item.documents.some(d => d.type === docFilter));

            let matchesDate = true;
            if (dateFilter === '2026') matchesDate = item.date.startsWith('2026');
            if (dateFilter === '2025') matchesDate = item.date.startsWith('2025');
            if (dateFilter === 'custom' && dateStart && dateEnd) matchesDate = item.date >= dateStart && item.date <= dateEnd;

            return matchesSearch && matchesDoc && matchesDate;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="px-6 py-12 text-center text-gray-400 italic">No se encontraron gastos con estos filtros.</td></tr>';
            return;
        }

        filtered.forEach(item => {
            const row = document.createElement('tr');
            row.className = "hover:bg-blue-50 transition border-b border-gray-100 group align-top";

            // Build Document Links
            let docLinks = '';

            if (item.documents && item.documents.length > 0) {
                item.documents.forEach(doc => {
                    let iconClass = 'fa-file';
                    if (doc.type.includes('Boleta')) iconClass = 'fa-receipt';
                    if (doc.type.includes('Solicitud')) iconClass = 'fa-file-contract';

                    docLinks += `
                        <div class="flex items-center justify-between bg-gray-50 rounded px-2 py-1 mb-1 border border-gray-100">
                            <a href="${doc.data}" download="${doc.name}" class="text-xs text-blue-600 hover:underline flex items-center truncate max-w-[120px]" title="${doc.name}">
                                <i class="fas ${iconClass} mr-1 text-gray-400"></i> ${doc.type.split(' - ')[0]}
                            </a>
                            <button onclick="app.deleteAttachment(${item.id}, '${doc.type}')" class="text-gray-300 hover:text-red-500 ml-2" title="Eliminar">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `;
                });
            } else {
                docLinks = '<span class="text-xs text-gray-300">-</span>';
            }

            const statusClass = item.status === 'Emitido' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
            // Note: We are using "Aprobado" now by default

            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">${item.date}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-bold cursor-pointer hover:underline" onclick="app.showExpenseDetail(${item.id})">${item.ref}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">${item.category}</td>
                <td class="px-6 py-4 text-sm text-gray-900">
                    <div class="font-medium">${item.paidToName ? item.paidToName.split(',')[0] : 'Unknown'}</div>
                    <div class="text-xs text-gray-500">${item.paidToName && item.paidToName.split(',')[1] ? item.paidToName.split(',')[1] : ''}</div>
                </td>
                <td class="px-6 py-4 text-sm text-gray-500"><div class="truncate max-w-xs" title="${item.purpose}">${item.purpose || '-'}</div></td>
                <td class="px-6 py-4 text-sm w-48">${docLinks}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-gray-900">S/. ${item.amount}</td>
            `;
            tbody.appendChild(row);
        });
    },

    /** LOGIC: PARTICIPANTES DETAIL */
    getParticipantName: (id) => {
        const p = app.data.participants.find(p => p.id == id);
        return p ? p.name : 'Desconocido';
    },

    renderParticipantsDropdown: () => {
        const select = document.getElementById('paid-to');
        if (!select) return;
        select.innerHTML = '<option value="">Seleccione uno</option>';
        app.data.participants.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.innerText = p.name;
            select.appendChild(opt);
        });
    },

    renderParticipantsTable: () => {
        const tbody = document.getElementById('participants-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        app.data.participants.forEach(p => {
            const row = document.createElement('tr');
            row.className = "hover:bg-blue-50 transition border-b border-gray-100 cursor-pointer group";
            row.onclick = () => app.showParticipantDetail(p.id);

            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600 group-hover:underline">${p.name}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${p.sex}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${p.age}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">${p.cedula}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${p.isMember}</td>
                <td class="px-6 py-4 whitespace-nowrap text-center text-sm">
                    ${p.isDonor ? '<i class="fas fa-check-circle text-green-500"></i>' : '<span class="text-gray-300">-</span>'}
                </td>
            `;
            tbody.appendChild(row);
        });
    },

    showParticipantDetail: (id) => {
        const p = app.data.participants.find(p => p.id == id);
        if (!p) return;

        const modal = document.getElementById('participant-detail-modal');
        const content = document.getElementById('p-detail-content');

        content.innerHTML = `
            <div>
                <h2 class="text-3xl font-light text-gray-800 mb-1">${p.name}</h2>
                <div class="text-gray-500 mb-8 font-mono text-lg">${p.cedula}</div>

                <div class="border-b border-gray-200 mb-8">
                    <nav class="-mb-px flex space-x-8">
                        <button class="border-b-2 border-blue-600 pb-3 px-1 text-sm font-medium text-blue-600">Participante</button>
                        <button class="border-transparent pb-3 px-1 text-sm font-medium text-gray-500 hover:text-gray-700">Donativos</button>
                        <button class="border-transparent pb-3 px-1 text-sm font-medium text-gray-500 hover:text-gray-700">Transacciones del beneficiario</button>
                        <button class="border-transparent pb-3 px-1 text-sm font-medium text-gray-500 hover:text-gray-700">Transacciones del destinatario</button>
                    </nav>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-24 gap-y-8">
                    <div class="space-y-6">
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Tipo de miembro</label>
                            <div class="text-gray-900 text-sm font-medium">${p.isMember}</div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Fecha de nacimiento</label>
                            <div class="text-gray-900 text-sm font-medium">${p.dob} (${p.age})</div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Sexo</label>
                            <div class="text-gray-900 text-sm font-medium">${p.sex}</div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Donante en línea</label>
                            <div class="text-gray-900 text-sm font-medium">${p.isDonor ? 'Sí' : 'No'}</div>
                        </div>
                    </div>
                    <div class="space-y-6">
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Teléfono celular</label>
                            <div class="text-blue-600 text-sm font-medium hover:underline cursor-pointer">${p.phone}</div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Correo electrónico</label>
                            <div class="text-gray-900 text-sm font-medium">${p.email}</div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Dirección</label>
                            <div class="text-gray-900 text-sm font-medium w-2/3 leading-relaxed">${p.address}</div>
                        </div>
                    </div>
                </div>
                
                <div class="mt-12 border-t border-gray-100 pt-8">
                    <h3 class="font-serif text-xl text-gray-800 mb-4 font-bold">Métodos De TEF</h3>
                    <button class="text-blue-500 hover:underline text-sm font-medium">Agregar datos de transferencia electrónica de fondos (TEF)</button>
                </div>
                
                <div class="mt-8 flex justify-end">
                    <button class="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 transition">Editar</button>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
    },

    closeParticipantDetail: () => {
        document.getElementById('participant-detail-modal').classList.add('hidden');
    },

    toggleParticipantForm: () => {
        document.getElementById('participant-form').classList.toggle('hidden');
    },

    saveParticipant: () => {
        const name = document.getElementById('p-name').value;
        const cedula = document.getElementById('p-cedula').value;
        const age = document.getElementById('p-age').value;
        const sex = document.getElementById('p-sex').value;

        // Auto-generate extra fields for completeness
        const id1 = Math.floor(Math.random() * 900) + 100;
        const id2 = Math.floor(Math.random() * 9000) + 1000;
        const id3 = Math.floor(Math.random() * 9000) + 1000;

        const newP = {
            id: Date.now().toString(),
            name,
            cedula: cedula || `${id1} ${id2} ${id3}`,
            age: age || '25',
            sex,
            isMember: 'Miembro',
            isDonor: true,
            phone: `+51 9${Math.floor(Math.random() * 10)} 123 456`,
            email: `${name.split(' ')[0].toLowerCase()}@email.com`,
            address: 'Dirección generada automáticamente',
            dob: `01 ene. ${2026 - (age || 25)}`
        };

        app.data.participants.push(newP);
        app.saveData();
        app.toggleParticipantForm();
        app.renderParticipantsTable();
        app.renderParticipantsDropdown();
    },

    deleteAttachment: (expenseId, docType) => {
        if (!confirm('¿Seguro que desea eliminar este documento?')) return;
        const eIndex = app.data.expenses.findIndex(e => e.id === expenseId);
        if (eIndex > -1) {
            app.data.expenses[eIndex].documents = app.data.expenses[eIndex].documents.filter(d => d.type !== docType);
            app.saveData();
            // Refresh logic: Check if we are in detail view
            const detailView = document.getElementById('view-expense-detail');
            if (detailView && !detailView.classList.contains('hidden')) {
                app.showExpenseDetail(expenseId);
            } else {
                app.renderExpenses();
            }
        }
    },

    /** LOGIC: IMAGE PREVIEW */
    currentRotation: 0,
    currentPreview: null,
    isZoomed: false,

    previewImage: (expenseId, docIndex) => {
        const item = app.data.expenses.find(e => e.id === expenseId);
        if (!item || !item.documents) return;

        const doc = item.documents[docIndex];
        if (!doc) return;

        // Store context for actions
        app.currentPreview = { expenseId, docIndex };

        const modal = document.getElementById('view-image-preview');
        const img = document.getElementById('preview-image');
        const iframe = document.getElementById('preview-frame');
        const filename = document.getElementById('preview-filename');
        const rotateBtn = document.getElementById('preview-rotate-btn');
        const downloadLink = document.getElementById('preview-download-link'); // Added this back from original

        if (modal && img && iframe) {
            const isImage = doc.data.startsWith('data:image') || /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.name);

            if (isImage) {
                // SETUP IMAGE MODE
                img.src = doc.data;
                app.currentRotation = 0;
                app.isZoomed = true; // Default to detailed view (Zoomed In)
                img.style.transform = `rotate(0deg)`;

                // Detailed View Classes (Scrollable Receipt)
                img.className = "w-full max-w-3xl h-auto shadow-lg rounded-sm cursor-zoom-out transition-transform duration-300";

                img.onclick = app.toggleZoom;

                img.classList.remove('hidden');
                iframe.classList.add('hidden');
                if (rotateBtn) rotateBtn.classList.remove('hidden');

            } else {
                // SETUP PDF/FRAME MODE
                iframe.src = doc.data;

                img.classList.add('hidden');
                iframe.classList.remove('hidden');
                if (rotateBtn) rotateBtn.classList.add('hidden');
            }

            if (filename) filename.innerText = doc.name;

            if (downloadLink) { // Added this back from original
                downloadLink.href = doc.data;
                downloadLink.download = doc.name;
            }

            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        }
    },

    closeImagePreview: () => {
        const modal = document.getElementById('view-image-preview');
        if (modal) {
            modal.classList.add('hidden');
            document.body.style.overflow = '';

            // Clean sources
            const img = document.getElementById('preview-image');
            const iframe = document.getElementById('preview-frame');
            if (img) img.src = '';
            if (iframe) iframe.src = '';

            app.currentPreview = null;
        }
    },

    rotateImage: () => {
        const img = document.getElementById('preview-image');
        if (img && !img.classList.contains('hidden')) {
            app.currentRotation += 90;
            if (app.currentRotation >= 360) app.currentRotation = 0;
            img.style.transform = `rotate(${app.currentRotation}deg)`;
        }
    },

    toggleZoom: () => {
        const img = document.getElementById('preview-image');
        if (!img) return;

        app.isZoomed = !app.isZoomed;

        if (app.isZoomed) {
            // Zoom In (Detailed / Scrollable)
            img.className = "w-full max-w-3xl h-auto shadow-lg rounded-sm cursor-zoom-out transition-all duration-300";
            img.style.transform = `rotate(${app.currentRotation}deg)`;
        } else {
            // Zoom Out (Fit to Screen)
            img.className = "max-h-[85vh] w-auto max-w-full object-contain shadow-md rounded-sm cursor-zoom-in transition-all duration-300";
            img.style.transform = `rotate(${app.currentRotation}deg)`;
        }
    },

    markAsReviewed: () => {
        if (!app.currentPreview) return;
        const { expenseId, docIndex } = app.currentPreview;

        const item = app.data.expenses.find(e => e.id === expenseId);
        if (!item || !item.documents || !item.documents[docIndex]) return;

        // Mark as reviewed
        item.documents[docIndex].reviewed = true;
        app.saveData();

        // Close modal
        app.closeImagePreview();

        // Refresh Detail View
        const detailView = document.getElementById('view-expense-detail');
        if (detailView && !detailView.classList.contains('hidden')) {
            app.showExpenseDetail(expenseId);
        }
    }
};

document.addEventListener('DOMContentLoaded', app.init);

