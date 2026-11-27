/**
 * FinNexus SPA Controller, Theme Manager, Router & Views
 */

/* --------------------------------------------------------------------------
   1. GESTOR DE TEMA CLARO / OSCURO (Persistente y sin fallos)
   -------------------------------------------------------------------------- */
const ThemeManager = {
    init() {
        const saved = Storage.get(CONFIG.STORAGE_KEYS.THEME);
        const initial = saved === 'light' ? 'light' : 'dark';
        this.apply(initial);
    },

    apply(theme) {
        const html = document.documentElement;
        const iconSlot = document.getElementById('theme-icon-slot');

        if (theme === 'light') {
            html.classList.remove('dark');
            html.classList.add('light');
            if (iconSlot) iconSlot.innerHTML = Icons.get('moon');
        } else {
            html.classList.remove('light');
            html.classList.add('dark');
            if (iconSlot) iconSlot.innerHTML = Icons.get('sun');
        }
        Storage.set(CONFIG.STORAGE_KEYS.THEME, theme);
    },

    toggle() {
        const isLight = document.documentElement.classList.contains('light');
        this.apply(isLight ? 'dark' : 'light');
    }
};

/* --------------------------------------------------------------------------
   2. NOTIFICACIONES Y MODALES
   -------------------------------------------------------------------------- */
const NotificationSystem = {
    show(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const colors = {
            success: 'var(--success)',
            error: 'var(--danger)',
            warning: 'var(--warning)',
            info: 'var(--brand-primary)'
        };

        const toast = document.createElement('div');
        toast.className = 'toast-item';
        toast.style.borderLeft = `4px solid ${colors[type] || colors.info}`;
        toast.innerHTML = `
            <span>${Utils.sanitize(message)}</span>
            <button type="button" onclick="this.parentElement.remove()" aria-label="Cerrar">${Icons.get('close')}</button>
        `;
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentElement) toast.remove();
        }, 4000);
    }
};

const ModalSystem = {
    show(html) {
        const backdrop = document.getElementById('global-modal');
        const content = document.getElementById('modal-content');
        if (!backdrop || !content) return;
        content.innerHTML = html;
        backdrop.classList.remove('hidden');
        Icons.hydrate(content);
    },

    hide() {
        const backdrop = document.getElementById('global-modal');
        if (backdrop) backdrop.classList.add('hidden');
    }
};

/* --------------------------------------------------------------------------
   3. AUTENTICACIÓN DISCRETA (Atajo Ctrl+Shift+A o enlace discreto en footer)
   -------------------------------------------------------------------------- */
const Auth = {
    login(user, pass) {
        if (user.trim() === 'admin' && pass === 'admin0001') {
            Storage.set(CONFIG.STORAGE_KEYS.ADMIN_SESSION, { user: 'admin', ts: Date.now() });
            return true;
        }
        return false;
    },

    logout() {
        Storage.remove(CONFIG.STORAGE_KEYS.ADMIN_SESSION);
        Router.navigate('home');
        NotificationSystem.show('Sesión administrativa cerrada.', 'info');
    },

    isAdmin() {
        return Storage.get(CONFIG.STORAGE_KEYS.ADMIN_SESSION) !== null;
    },

    requireAdmin() {
        if (!this.isAdmin()) {
            NotificationSystem.show('Acceso restringido al personal autorizado.', 'error');
            Router.navigate('admin-login');
            return false;
        }
        return true;
    }
};

/* --------------------------------------------------------------------------
   4. ESTADO GLOBAL Y ENRUTADOR SPA
   -------------------------------------------------------------------------- */
const AppState = {
    currentRoute: 'home',
    activeStep: 1,
    selectedAppId: null,
    lastCreatedApp: null,
    trackedApp: null,
    loanData: {
        personal: {},
        socioeconomic: {},
        guarantor: { hasGuarantor: false },
        loan: { amount: 250000, months: 12 }
    }
};

const Router = {
    navigate(route, param = null) {
        AppState.currentRoute = route;
        if (param) AppState.selectedAppId = param;
        window.scrollTo(0, 0);
        this.render();
    },

    render() {
        const container = document.getElementById('app-container');
        const headerActions = document.getElementById('header-actions');
        if (!container) return;

        // Acciones del header limpias y discretas (sin exponer botón de Admin al público)
        if (AppState.currentRoute.startsWith('admin') && AppState.currentRoute !== 'admin-login') {
            headerActions.innerHTML = `
                <button type="button" onclick="Auth.logout()" class="btn btn-secondary btn-sm">
                    ${Icons.get('logout')} <span>Salir</span>
                </button>
            `;
        } else if (AppState.currentRoute === 'loan-flow') {
            headerActions.innerHTML = `
                <button type="button" onclick="Router.navigate('home')" class="btn btn-secondary btn-sm">
                    ${Icons.get('close')} <span>Cancelar</span>
                </button>
            `;
        } else {
            headerActions.innerHTML = '';
        }

        switch (AppState.currentRoute) {
            case 'home':
                container.innerHTML = Views.renderHome();
                break;
            case 'track':
                container.innerHTML = Views.renderTrack();
                break;
            case 'loan-flow':
                container.innerHTML = Views.renderLoanFlow();
                break;
            case 'loan-processing':
                container.innerHTML = Views.renderProcessing();
                LoanController.processApplication();
                break;
            case 'loan-result':
                container.innerHTML = Views.renderResult();
                break;
            case 'admin-login':
                container.innerHTML = Views.renderAdminLogin();
                break;
            case 'admin-dashboard':
                if (Auth.requireAdmin()) AdminController.renderDashboard();
                break;
            case 'admin-detail':
                if (Auth.requireAdmin()) AdminController.renderDetail(AppState.selectedAppId);
                break;
            default:
                container.innerHTML = Views.renderHome();
        }

        Icons.hydrate(container);
    }
};

/* --------------------------------------------------------------------------
   5. PLANTILLAS DE VISTAS
   -------------------------------------------------------------------------- */
const Views = {
    renderHome() {
        return `
            <section class="hero-section">
                <div class="hero-badge">
                    ${Icons.get('sparkles')}
                    <span>Motor de Evaluación Crediticia 2026</span>
                </div>
                <h1 class="hero-title">
                    Simulación Financiera <br>
                    <span class="text-gradient">Inteligente y Transparente</span>
                </h1>
                <p class="hero-desc">
                    Calcula tus cuotas mensuales con tabla de amortización real, evalúa tu capacidad de pago al instante y consulta el estado de tu solicitud sin depender de conexión externa.
                </p>

                <!-- Flujo 100% enfocado al usuario (sin botón admin visible aquí) -->
                <div class="action-grid">
                    <div class="feature-card" onclick="LoanController.startNew()" role="button" tabindex="0">
                        <div>
                            <div class="feature-icon">${Icons.get('loan')}</div>
                            <h2>Solicitar Préstamo</h2>
                            <p>Completa tu perfil paso a paso, ajusta el monto y plazo deseado y genera tu plan de amortización.</p>
                        </div>
                        <div class="feature-cta">
                            <span>Iniciar simulación</span>
                            ${Icons.get('arrowRight')}
                        </div>
                    </div>

                    <div class="feature-card" onclick="Router.navigate('track')" role="button" tabindex="0">
                        <div>
                            <div class="feature-icon indigo">${Icons.get('search')}</div>
                            <h2>Consultar Mi Solicitud</h2>
                            <p>Ingresa tu código de referencia (ej. FNX-849201) para verificar el estado y dictamen de tu crédito.</p>
                        </div>
                        <div class="feature-cta" style="color: var(--accent-indigo);">
                            <span>Rastrear expediente</span>
                            ${Icons.get('arrowRight')}
                        </div>
                    </div>
                </div>
            </section>
        `;
    },

    renderTrack() {
        const app = AppState.trackedApp;
        return `
            <div class="wizard-wrapper">
                <div class="panel-box">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                        <h2 class="section-title" style="margin:0;">Consulta de Expediente</h2>
                        <button type="button" onclick="Router.navigate('home')" class="btn btn-secondary btn-sm">
                            ${Icons.get('arrowLeft')} Inicio
                        </button>
                    </div>
                    <p class="section-subtitle">Introduce el código único generado al finalizar tu solicitud.</p>

                    <form onsubmit="event.preventDefault(); TrackController.search();" style="display:flex; gap:10px; margin-bottom:24px;">
                        <input type="text" id="track-code-input" class="form-control" placeholder="Ej: FNX-849201" value="${app ? Utils.sanitize(app.id) : ''}" required style="text-transform:uppercase; font-family:var(--font-mono);">
                        <button type="submit" class="btn btn-primary">
                            ${Icons.get('search')} <span>Buscar</span>
                        </button>
                    </form>

                    ${app ? `
                        <div class="sim-result-box">
                            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                                <div>
                                    <span class="metric-label">Expediente</span>
                                    <strong style="font-family:var(--font-mono); font-size:18px;">${Utils.sanitize(app.id)}</strong>
                                </div>
                                <span class="status-badge badge-${app.status}">${app.status}</span>
                            </div>
                            <div class="grid-2" style="padding-top:12px; border-top:1px solid var(--border-color); font-size:13px;">
                                <div><span class="metric-label">Titular</span><strong>${Utils.sanitize(app.personal.name)} ${Utils.sanitize(app.personal.lastname)}</strong></div>
                                <div><span class="metric-label">Fecha de Registro</span><strong>${new Date(app.date).toLocaleDateString('es-DO')}</strong></div>
                                <div><span class="metric-label">Monto Solicitado</span><strong style="color:var(--brand-primary);">${Utils.formatMoney(app.loan.amount)}</strong></div>
                                <div><span class="metric-label">Cuota Mensual</span><strong>${Utils.formatMoney(app.loan.cuota)} (${app.loan.months} meses)</strong></div>
                            </div>
                            <div style="margin-top:16px; padding-top:12px; border-top:1px solid var(--border-color);">
                                <span class="metric-label" style="margin-bottom:8px;">Última actualización</span>
                                <p style="font-size:13px;">${Utils.sanitize(app.history[app.history.length - 1].action)}</p>
                            </div>
                        </div>
                    ` : `
                        <div style="text-align:center; padding:24px; color:var(--text-muted); font-size:13px; border:1px dashed var(--border-color); border-radius:var(--radius-lg);">
                            Códigos de prueba disponibles: <strong>FNX-849201</strong> o <strong>FNX-902143</strong>
                        </div>
                    `}
                </div>
            </div>
        `;
    },

    renderLoanFlow() {
        const step = AppState.activeStep;
        const progress = (step / 5) * 100;

        return `
            <div class="wizard-wrapper">
                <div class="stepper-header">
                    <div class="stepper-meta">
                        <span>Paso ${step} de 5</span>
                        <span>${Math.round(progress)}% Completado</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill" style="width: ${progress}%"></div>
                    </div>
                </div>

                <div class="panel-box">
                    ${this.renderStepContent(step)}
                </div>
            </div>
        `;
    },

    renderStepContent(step) {
        const p = AppState.loanData.personal || {};
        const s = AppState.loanData.socioeconomic || {};
        const g = AppState.loanData.guarantor || {};
        const l = AppState.loanData.loan || {};

        if (step === 1) {
            return `
                <h2 class="section-title">Datos Personales</h2>
                <p class="section-subtitle">Completa tu información de identificación y contacto.</p>
                <form onsubmit="event.preventDefault(); LoanController.saveStep1();" class="form-stack">
                    <div class="grid-2">
                        <div class="field-group">
                            <label for="p-name">Nombre</label>
                            <div class="input-wrap">
                                <span class="input-icon">${Icons.get('user')}</span>
                                <input type="text" id="p-name" class="form-control has-icon" required value="${Utils.sanitize(p.name || '')}" placeholder="Ej: Juan">
                            </div>
                        </div>
                        <div class="field-group">
                            <label for="p-lastname">Apellidos</label>
                            <div class="input-wrap">
                                <span class="input-icon">${Icons.get('user')}</span>
                                <input type="text" id="p-lastname" class="form-control has-icon" required value="${Utils.sanitize(p.lastname || '')}" placeholder="Ej: Pérez García">
                            </div>
                        </div>
                    </div>

                    <div class="grid-2">
                        <div class="field-group">
                            <label for="p-cedula">Cédula de Identidad</label>
                            <div class="input-wrap">
                                <span class="input-icon">${Icons.get('idCard')}</span>
                                <input type="text" id="p-cedula" class="form-control has-icon" required value="${Utils.sanitize(p.cedula || '')}" oninput="Validator.formatCedula(this)" placeholder="001-0000000-1" maxlength="13">
                            </div>
                        </div>
                        <div class="field-group">
                            <label for="p-phone">Teléfono Móvil</label>
                            <div class="input-wrap">
                                <span class="input-icon">${Icons.get('phone')}</span>
                                <input type="text" id="p-phone" class="form-control has-icon" required value="${Utils.sanitize(p.phone || '')}" oninput="Validator.formatPhone(this)" placeholder="809-555-0000" maxlength="12">
                            </div>
                        </div>
                    </div>

                    <div class="field-group">
                        <label for="p-address">Dirección Residencial</label>
                        <div class="input-wrap">
                            <span class="input-icon">${Icons.get('mapPin')}</span>
                            <input type="text" id="p-address" class="form-control has-icon" required value="${Utils.sanitize(p.address || '')}" placeholder="Ej: Av. Principal #45, Santo Domingo">
                        </div>
                    </div>

                    <div class="field-group">
                        <label for="p-email">Correo Electrónico</label>
                        <div class="input-wrap">
                            <span class="input-icon">${Icons.get('mail')}</span>
                            <input type="email" id="p-email" class="form-control has-icon" required value="${Utils.sanitize(p.email || '')}" placeholder="Ej: usuario@ejemplo.com">
                        </div>
                    </div>

                    <div class="form-footer end">
                        <button type="submit" class="btn btn-primary">
                            <span>Siguiente</span> ${Icons.get('arrowRight')}
                        </button>
                    </div>
                </form>
            `;
        }

        if (step === 2) {
            return `
                <h2 class="section-title">Perfil Socioeconómico</h2>
                <p class="section-subtitle">Parámetros para calcular tu capacidad real de endeudamiento.</p>
                <form onsubmit="event.preventDefault(); LoanController.saveStep2();" class="form-stack">
                    <div class="grid-4">
                        <div class="field-group">
                            <label for="s-children">¿Tiene hijos?</label>
                            <select id="s-children" class="form-control">
                                <option value="No" ${s.children === 'No' ? 'selected' : ''}>No</option>
                                <option value="Sí" ${s.children === 'Sí' ? 'selected' : ''}>Sí</option>
                            </select>
                        </div>
                        <div class="field-group">
                            <label for="s-house">Vivienda propia</label>
                            <select id="s-house" class="form-control">
                                <option value="Sí" ${s.house === 'Sí' ? 'selected' : ''}>Sí</option>
                                <option value="No" ${s.house === 'No' ? 'selected' : ''}>No</option>
                            </select>
                        </div>
                        <div class="field-group">
                            <label for="s-employment">¿Tiene empleo?</label>
                            <select id="s-employment" class="form-control">
                                <option value="Sí" ${s.employment === 'Sí' ? 'selected' : ''}>Sí</option>
                                <option value="No" ${s.employment === 'No' ? 'selected' : ''}>No</option>
                            </select>
                        </div>
                        <div class="field-group">
                            <label for="s-vehicle">¿Tiene vehículo?</label>
                            <select id="s-vehicle" class="form-control">
                                <option value="No" ${s.vehicle === 'No' ? 'selected' : ''}>No</option>
                                <option value="Sí" ${s.vehicle === 'Sí' ? 'selected' : ''}>Sí</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid-2">
                        <div class="field-group">
                            <label for="s-source">Fuente de ingresos</label>
                            <select id="s-source" class="form-control">
                                <option value="Empleo" ${s.incomeSource === 'Empleo' ? 'selected' : ''}>Empleo Fijo</option>
                                <option value="Negocio" ${s.incomeSource === 'Negocio' ? 'selected' : ''}>Negocio Propio</option>
                                <option value="Independiente" ${s.incomeSource === 'Independiente' ? 'selected' : ''}>Independiente / Freelance</option>
                                <option value="Otro" ${s.incomeSource === 'Otro' ? 'selected' : ''}>Otro</option>
                            </select>
                        </div>
                        <div class="field-group">
                            <label for="s-seniority">Antigüedad laboral / actividad</label>
                            <input type="text" id="s-seniority" class="form-control" required value="${Utils.sanitize(s.seniority || '')}" placeholder="Ej: 2 años">
                        </div>
                    </div>

                    <div class="grid-2">
                        <div class="field-group">
                            <label for="s-income">Ingresos mensuales (RD$)</label>
                            <input type="number" id="s-income" class="form-control" required min="1000" value="${s.income || ''}" placeholder="55000">
                        </div>
                        <div class="field-group">
                            <label for="s-expenses">Gastos mensuales fijos (RD$)</label>
                            <input type="number" id="s-expenses" class="form-control" required min="0" value="${s.expenses !== undefined ? s.expenses : ''}" placeholder="20000">
                        </div>
                    </div>

                    <div class="form-footer">
                        <button type="button" onclick="LoanController.prevStep()" class="btn btn-secondary">
                            ${Icons.get('arrowLeft')} <span>Anterior</span>
                        </button>
                        <button type="submit" class="btn btn-primary">
                            <span>Siguiente</span> ${Icons.get('arrowRight')}
                        </button>
                    </div>
                </form>
            `;
        }

        if (step === 3) {
            return `
                <h2 class="section-title">Garante o Codeudor (Opcional)</h2>
                <p class="section-subtitle">Añade un respaldo solidario si deseas fortalecer tu evaluación.</p>
                <form onsubmit="event.preventDefault(); LoanController.saveStep3();" class="form-stack">
                    <label style="display:flex; align-items:center; gap:12px; padding:14px; border-radius:var(--radius-md); background:var(--bg-input); border:1px solid var(--border-color); cursor:pointer;">
                        <input type="checkbox" id="g-toggle" ${g.hasGuarantor ? 'checked' : ''} onchange="LoanController.toggleGuarantorFields(this.checked)" style="width:18px; height:18px; accent-color:var(--brand-primary);">
                        <div>
                            <strong style="font-size:14px; display:block;">Incluir garante en esta solicitud</strong>
                            <span style="font-size:12px; color:var(--text-secondary);">Activa esta opción para registrar los datos del aval.</span>
                        </div>
                    </label>

                    <div id="guarantor-fields" class="form-stack" style="${g.hasGuarantor ? '' : 'display:none;'}">
                        <div class="grid-2">
                            <div class="field-group">
                                <label for="g-name">Nombre del Garante</label>
                                <input type="text" id="g-name" class="form-control" value="${Utils.sanitize(g.name || '')}" placeholder="Ej: Roberto">
                            </div>
                            <div class="field-group">
                                <label for="g-lastname">Apellidos del Garante</label>
                                <input type="text" id="g-lastname" class="form-control" value="${Utils.sanitize(g.lastname || '')}" placeholder="Ej: Sánchez">
                            </div>
                        </div>
                        <div class="grid-2">
                            <div class="field-group">
                                <label for="g-cedula">Cédula del Garante</label>
                                <input type="text" id="g-cedula" class="form-control" value="${Utils.sanitize(g.cedula || '')}" oninput="Validator.formatCedula(this)" placeholder="001-0000000-1" maxlength="13">
                            </div>
                            <div class="field-group">
                                <label for="g-phone">Teléfono del Garante</label>
                                <input type="text" id="g-phone" class="form-control" value="${Utils.sanitize(g.phone || '')}" oninput="Validator.formatPhone(this)" placeholder="809-000-0000" maxlength="12">
                            </div>
                        </div>
                    </div>

                    <div class="form-footer">
                        <button type="button" onclick="LoanController.prevStep()" class="btn btn-secondary">
                            ${Icons.get('arrowLeft')} <span>Anterior</span>
                        </button>
                        <button type="submit" class="btn btn-primary">
                            <span>Siguiente</span> ${Icons.get('arrowRight')}
                        </button>
                    </div>
                </form>
            `;
        }

        if (step === 4) {
            const amount = l.amount || 250000;
            const months = l.months || 12;
            const calc = Simulator.calculate(amount, months);
            const risk = Simulator.evaluateRisk(s, calc.cuota);

            return `
                <h2 class="section-title">Simulador de Préstamo</h2>
                <p class="section-subtitle">Ajusta el monto y plazo para proyectar tu cuota y tabla de amortización.</p>

                <div class="form-stack">
                    <div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <label style="font-size:13px; font-weight:700; color:var(--text-secondary);">Monto Solicitado</label>
                            <span id="amount-display" style="font-size:22px; font-weight:900; color:var(--brand-primary);">${Utils.formatMoney(amount)}</span>
                        </div>
                        <input type="range" id="l-amount" class="range-slider" min="25000" max="2000000" step="25000" value="${amount}" oninput="LoanController.updateSimulation()">
                        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); margin-top:4px;">
                            <span>RD$ 25,000</span>
                            <span>RD$ 2,000,000</span>
                        </div>
                    </div>

                    <div>
                        <label style="display:block; font-size:13px; font-weight:700; color:var(--text-secondary); margin-bottom:8px;">Plazo de Financiamiento</label>
                        <div class="months-grid">
                            ${[6, 12, 18, 24, 36].map(m => `
                                <button type="button" onclick="LoanController.setMonths(${m})" class="month-pill ${months === m ? 'active' : ''}">${m} meses</button>
                            `).join('')}
                        </div>
                    </div>

                    <div class="sim-result-box">
                        <div class="sim-tag">
                            ${Icons.get('calculator')}
                            <span>Proyección Financiera (Tasa 18% Anual)</span>
                        </div>
                        <div class="sim-metrics">
                            <div>
                                <span class="metric-label">Cuota Mensual</span>
                                <span id="res-cuota" class="metric-value highlight">${Utils.formatMoney(calc.cuota)}</span>
                            </div>
                            <div>
                                <span class="metric-label">Interés Total</span>
                                <span id="res-interest" class="metric-value">${Utils.formatMoney(calc.totalInterest)}</span>
                            </div>
                            <div>
                                <span class="metric-label">Monto Total</span>
                                <span id="res-total" class="metric-value">${Utils.formatMoney(calc.total)}</span>
                            </div>
                        </div>
                        <div id="risk-indicator" class="risk-banner risk-${risk.level}">
                            <span>${risk.label}</span>
                        </div>
                    </div>

                    <div class="form-footer">
                        <button type="button" onclick="LoanController.prevStep()" class="btn btn-secondary">
                            ${Icons.get('arrowLeft')} <span>Anterior</span>
                        </button>
                        <button type="button" onclick="LoanController.saveStep4()" class="btn btn-primary">
                            <span>Revisar Solicitud</span> ${Icons.get('arrowRight')}
                        </button>
                    </div>
                </div>
            `;
        }

        if (step === 5) {
            const calc = Simulator.calculate(l.amount, l.months);
            return `
                <h2 class="section-title">Revisión Final</h2>
                <p class="section-subtitle">Verifica tus datos antes de registrar la solicitud en el sistema.</p>

                <div class="form-stack">
                    <div class="review-item">
                        <div>
                            <span class="review-kicker">1. TITULAR</span>
                            <strong>${Utils.sanitize(p.name)} ${Utils.sanitize(p.lastname)}</strong>
                            <p style="font-size:12px; color:var(--text-secondary);">${Utils.sanitize(p.cedula)} &bull; ${Utils.sanitize(p.phone)} &bull; ${Utils.sanitize(p.email)}</p>
                        </div>
                        <button type="button" onclick="AppState.activeStep=1; Router.render();" class="btn btn-secondary btn-sm">Editar</button>
                    </div>

                    <div class="review-item">
                        <div>
                            <span class="review-kicker">2. CAPACIDAD ECONÓMICA</span>
                            <strong>Ingresos: ${Utils.formatMoney(s.income)} / Gastos: ${Utils.formatMoney(s.expenses)}</strong>
                            <p style="font-size:12px; color:var(--text-secondary);">Fuente: ${Utils.sanitize(s.incomeSource)} &bull; Antigüedad: ${Utils.sanitize(s.seniority)}</p>
                        </div>
                        <button type="button" onclick="AppState.activeStep=2; Router.render();" class="btn btn-secondary btn-sm">Editar</button>
                    </div>

                    <div class="review-item">
                        <div>
                            <span class="review-kicker">3. GARANTE</span>
                            <strong>${g.hasGuarantor ? `${Utils.sanitize(g.name)} ${Utils.sanitize(g.lastname)} (${Utils.sanitize(g.cedula)})` : 'Sin garante registrado'}</strong>
                        </div>
                        <button type="button" onclick="AppState.activeStep=3; Router.render();" class="btn btn-secondary btn-sm">Editar</button>
                    </div>

                    <div class="review-item">
                        <div>
                            <span class="review-kicker">4. CONDICIONES DEL CRÉDITO</span>
                            <strong>${Utils.formatMoney(l.amount)} a ${l.months} meses</strong>
                            <p style="font-size:12px; color:var(--text-secondary);">Cuota fija: ${Utils.formatMoney(calc.cuota)}/mes &bull; Total: ${Utils.formatMoney(calc.total)}</p>
                        </div>
                        <button type="button" onclick="AppState.activeStep=4; Router.render();" class="btn btn-secondary btn-sm">Editar</button>
                    </div>
                </div>

                <div class="form-footer">
                    <button type="button" onclick="LoanController.prevStep()" class="btn btn-secondary">
                        ${Icons.get('arrowLeft')} <span>Anterior</span>
                    </button>
                    <button type="button" onclick="LoanController.confirmSubmission()" class="btn btn-success">
                        ${Icons.get('check')} <span>Confirmar y Enviar</span>
                    </button>
                </div>
            `;
        }
        return '';
    },

    renderProcessing() {
        return `
            <div class="wizard-wrapper" style="margin:auto; text-align:center;">
                <div class="panel-box">
                    <div class="spinner-box"></div>
                    <h2 id="process-title" class="section-title">Validando expediente...</h2>
                    <p class="section-subtitle">Generando tabla de amortización y registrando en la base local.</p>
                    <div class="progress-track">
                        <div id="process-bar" class="progress-fill" style="width: 20%;"></div>
                    </div>
                </div>
            </div>
        `;
    },

    renderResult() {
        const app = AppState.lastCreatedApp;
        if (!app) {
            Router.navigate('home');
            return '';
        }
        const schedule = Simulator.calculate(app.loan.amount, app.loan.months).schedule;

        return `
            <div class="wizard-wrapper">
                <div class="panel-box" style="text-align:center;">
                    <div style="width:56px; height:56px; border-radius:16px; background:var(--success-soft); color:var(--success); display:flex; align-items:center; justify-content:center; font-size:28px; margin:0 auto 14px;">
                        ${Icons.get('check')}
                    </div>
                    <span class="badge-version">SOLICITUD REGISTRADA</span>
                    <h2 class="section-title" style="margin-top:10px;">Expediente ${Utils.sanitize(app.id)}</h2>
                    <p class="section-subtitle">Guarda este código para consultar el estado de aprobación en cualquier momento.</p>

                    <div class="sim-result-box" style="text-align:left; margin-bottom:20px;">
                        <div class="grid-2" style="font-size:13px;">
                            <div><span class="metric-label">Solicitante</span><strong>${Utils.sanitize(app.personal.name)} ${Utils.sanitize(app.personal.lastname)}</strong></div>
                            <div><span class="metric-label">Estado Actual</span><span class="status-badge badge-${app.status}">${app.status}</span></div>
                            <div><span class="metric-label">Monto Aprobado Simulado</span><strong style="color:var(--brand-primary);">${Utils.formatMoney(app.loan.amount)}</strong></div>
                            <div><span class="metric-label">Cuota Mensual</span><strong>${Utils.formatMoney(app.loan.cuota)} x ${app.loan.months} meses</strong></div>
                        </div>
                    </div>

                    <!-- Tabla de Amortización Desplegable -->
                    <details style="text-align:left; margin-bottom:22px;">
                        <summary style="cursor:pointer; font-size:13px; font-weight:700; color:var(--brand-primary); padding:10px; background:var(--bg-input); border-radius:var(--radius-md); border:1px solid var(--border-color);">
                            Ver Tabla de Amortización Detallada (${app.loan.months} cuotas)
                        </summary>
                        <div class="table-container" style="margin-top:10px;">
                            <div class="table-scroll" style="max-height:260px;">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>Mes</th>
                                            <th>Cuota</th>
                                            <th>Capital</th>
                                            <th>Interés</th>
                                            <th>Saldo</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${schedule.map(row => `
                                            <tr>
                                                <td>#${row.month}</td>
                                                <td><strong>${Utils.formatMoney(row.cuota)}</strong></td>
                                                <td>${Utils.formatMoney(row.principal)}</td>
                                                <td>${Utils.formatMoney(row.interest)}</td>
                                                <td>${Utils.formatMoney(row.balance)}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </details>

                    <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:center;" class="no-print">
                        <button type="button" onclick="window.print()" class="btn btn-secondary">
                            ${Icons.get('printer')} <span>Imprimir Comprobante</span>
                        </button>
                        <button type="button" onclick="Router.navigate('home')" class="btn btn-primary">
                            <span>Volver al Inicio</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    renderAdminLogin() {
        return `
            <div style="max-width:410px; width:100%; margin:auto;">
                <div class="panel-box">
                    <div style="text-align:center; margin-bottom:22px;">
                        <div style="width:50px; height:50px; border-radius:14px; background:var(--accent-indigo-soft); color:var(--accent-indigo); display:flex; align-items:center; justify-content:center; font-size:22px; margin:0 auto 12px;">
                            ${Icons.get('lock')}
                        </div>
                        <h2 class="section-title">Portal de Auditoría</h2>
                        <p class="section-subtitle" style="margin-bottom:0;">Acceso exclusivo para evaluación de expedientes</p>
                    </div>

                    <form onsubmit="event.preventDefault(); AdminController.handleLogin();" class="form-stack">
                        <div class="field-group">
                            <label for="admin-user">Identificador</label>
                            <input type="text" id="admin-user" class="form-control" required autocomplete="off" placeholder="Usuario interno">
                        </div>
                        <div class="field-group">
                            <label for="admin-pass">Clave de Acceso</label>
                            <input type="password" id="admin-pass" class="form-control" required placeholder="••••••••">
                        </div>
                        <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;">
                            <span>Validar Credenciales</span>
                        </button>
                    </form>

                    <div style="text-align:center; margin-top:18px;">
                        <button type="button" onclick="Router.navigate('home')" class="footer-link-btn">
                            &larr; Regresar a la vista pública
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
};

/* --------------------------------------------------------------------------
   6. CONTROLADORES (PRÉSTAMOS, CONSULTAS Y ADMINISTRACIÓN)
   -------------------------------------------------------------------------- */
const TrackController = {
    search() {
        const input = document.getElementById('track-code-input');
        if (!input) return;
        const found = LocalDatabase.findById(input.value);
        if (!found) {
            NotificationSystem.show('No se encontró ningún expediente con ese código.', 'error');
            AppState.trackedApp = null;
        } else {
            AppState.trackedApp = found;
        }
        Router.render();
    }
};

const LoanController = {
    startNew() {
        AppState.activeStep = 1;
        AppState.loanData = {
            personal: {},
            socioeconomic: {},
            guarantor: { hasGuarantor: false },
            loan: { amount: 250000, months: 12 }
        };
        Router.navigate('loan-flow');
    },

    prevStep() {
        if (AppState.activeStep > 1) {
            AppState.activeStep--;
            Router.render();
        }
    },

    saveStep1() {
        const name = document.getElementById('p-name').value.trim();
        const lastname = document.getElementById('p-lastname').value.trim();
        const cedula = document.getElementById('p-cedula').value.trim();
        const phone = document.getElementById('p-phone').value.trim();
        const address = document.getElementById('p-address').value.trim();
        const email = document.getElementById('p-email').value.trim();

        if (!Validator.isCedula(cedula)) {
            NotificationSystem.show('Formato de cédula inválido (Ej: 001-0000000-1).', 'error');
            return;
        }
        if (!Validator.isPhone(phone)) {
            NotificationSystem.show('Formato de teléfono inválido (Ej: 809-555-0000).', 'error');
            return;
        }
        if (!Validator.isEmail(email)) {
            NotificationSystem.show('Correo electrónico inválido.', 'error');
            return;
        }

        AppState.loanData.personal = { name, lastname, cedula, phone, address, email };
        AppState.activeStep = 2;
        Router.render();
    },

    saveStep2() {
        const children = document.getElementById('s-children').value;
        const house = document.getElementById('s-house').value;
        const employment = document.getElementById('s-employment').value;
        const vehicle = document.getElementById('s-vehicle').value;
        const incomeSource = document.getElementById('s-source').value;
        const seniority = document.getElementById('s-seniority').value.trim();
        const income = parseFloat(document.getElementById('s-income').value) || 0;
        const expenses = parseFloat(document.getElementById('s-expenses').value) || 0;

        if (income <= 0) {
            NotificationSystem.show('Ingresa un monto de ingresos mensuales válido.', 'error');
            return;
        }

        AppState.loanData.socioeconomic = {
            children, house, employment, vehicle, incomeSource, seniority, income, expenses
        };
        AppState.activeStep = 3;
        Router.render();
    },

    toggleGuarantorFields(checked) {
        const box = document.getElementById('guarantor-fields');
        if (box) box.style.display = checked ? 'flex' : 'none';
    },

    saveStep3() {
        const hasGuarantor = document.getElementById('g-toggle').checked;
        if (hasGuarantor) {
            const name = document.getElementById('g-name').value.trim();
            const lastname = document.getElementById('g-lastname').value.trim();
            const cedula = document.getElementById('g-cedula').value.trim();
            const phone = document.getElementById('g-phone').value.trim();

            if (!name || !lastname || !Validator.isCedula(cedula)) {
                NotificationSystem.show('Completa correctamente los datos del garante.', 'error');
                return;
            }
            AppState.loanData.guarantor = { hasGuarantor: true, name, lastname, cedula, phone };
        } else {
            AppState.loanData.guarantor = { hasGuarantor: false };
        }

        AppState.activeStep = 4;
        Router.render();
    },

    updateSimulation() {
        const slider = document.getElementById('l-amount');
        if (!slider) return;
        const amount = parseFloat(slider.value);
        AppState.loanData.loan.amount = amount;

        const months = AppState.loanData.loan.months || 12;
        const calc = Simulator.calculate(amount, months);
        const risk = Simulator.evaluateRisk(AppState.loanData.socioeconomic, calc.cuota);

        document.getElementById('amount-display').textContent = Utils.formatMoney(amount);
        document.getElementById('res-cuota').textContent = Utils.formatMoney(calc.cuota);
        document.getElementById('res-interest').textContent = Utils.formatMoney(calc.totalInterest);
        document.getElementById('res-total').textContent = Utils.formatMoney(calc.total);

        const riskBox = document.getElementById('risk-indicator');
        if (riskBox) {
            riskBox.className = `risk-banner risk-${risk.level}`;
            riskBox.innerHTML = `<span>${risk.label}</span>`;
        }
    },

    setMonths(months) {
        AppState.loanData.loan.months = months;
        Router.render();
    },

    saveStep4() {
        AppState.activeStep = 5;
        Router.render();
    },

    confirmSubmission() {
        ModalSystem.show(`
            <h3 class="section-title" style="font-size:18px;">Confirmar Solicitud</h3>
            <p class="section-subtitle" style="margin-bottom:18px;">Se registrará tu expediente en la base local para evaluación crediticia.</p>
            <div style="display:flex; justify-content:flex-end; gap:10px;">
                <button type="button" onclick="ModalSystem.hide()" class="btn btn-secondary btn-sm">Cancelar</button>
                <button type="button" onclick="ModalSystem.hide(); Router.navigate('loan-processing');" class="btn btn-primary btn-sm">Enviar Ahora</button>
            </div>
        `);
    },

    async processApplication() {
        const steps = ['Validando datos...', 'Calculando tabla francesa...', 'Evaluando riesgo...', 'Generando expediente...'];
        const bar = document.getElementById('process-bar');
        const title = document.getElementById('process-title');

        for (let i = 0; i < steps.length; i++) {
            await new Promise(r => setTimeout(r, 350));
            if (bar) bar.style.width = `${(i + 1) * 25}%`;
            if (title) title.textContent = steps[i];
        }

        const calc = Simulator.calculate(AppState.loanData.loan.amount, AppState.loanData.loan.months);
        AppState.loanData.loan.cuota = calc.cuota;
        AppState.loanData.loan.total = calc.total;
        AppState.loanData.loan.totalInterest = calc.totalInterest;

        const created = LocalDatabase.create(AppState.loanData);
        AppState.lastCreatedApp = created;
        Router.navigate('loan-result');
        NotificationSystem.show('Solicitud registrada exitosamente.', 'success');
    }
};

const AdminController = {
    handleLogin() {
        const user = document.getElementById('admin-user').value;
        const pass = document.getElementById('admin-pass').value;
        if (Auth.login(user, pass)) {
            NotificationSystem.show('Sesión iniciada en el panel interno.', 'success');
            Router.navigate('admin-dashboard');
        } else {
            NotificationSystem.show('Credenciales incorrectas.', 'error');
        }
    },

    renderDashboard() {
        const container = document.getElementById('app-container');
        const apps = LocalDatabase.getAll();

        const total = apps.length;
        const pending = apps.filter(a => a.status === 'PENDIENTE').length;
        const approved = apps.filter(a => a.status === 'APROBADA').length;
        const rejected = apps.filter(a => a.status === 'RECHAZADA').length;

        container.innerHTML = `
            <div>
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px; margin-bottom:22px;">
                    <div>
                        <h1 class="section-title">Panel de Auditoría Crediticia</h1>
                        <p class="section-subtitle" style="margin-bottom:0;">Gestión local de expedientes y respaldo en archivo JSON</p>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        <button type="button" onclick="LocalDatabase.exportJSON()" class="btn btn-secondary btn-sm">
                            ${Icons.get('download')} <span>Exportar JSON</span>
                        </button>
                        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                            <span>Importar JSON</span>
                            <input type="file" accept=".json" style="display:none;" onchange="AdminController.handleImport(this)">
                        </label>
                    </div>
                </div>

                <div class="stats-grid">
                    <div class="stat-card"><span>Total Expedientes</span><strong>${total}</strong></div>
                    <div class="stat-card"><span>Pendientes</span><strong style="color:var(--warning);">${pending}</strong></div>
                    <div class="stat-card"><span>Aprobadas</span><strong style="color:var(--success);">${approved}</strong></div>
                    <div class="stat-card"><span>Rechazadas</span><strong style="color:var(--danger);">${rejected}</strong></div>
                </div>

                <div style="margin-bottom:14px;">
                    <input type="text" id="admin-search" oninput="AdminController.filterTable()" class="form-control" placeholder="Filtrar por código FNX o nombre del solicitante...">
                </div>

                <div class="table-container">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Código</th>
                                    <th>Solicitante</th>
                                    <th>Monto</th>
                                    <th>Cuota / Plazo</th>
                                    <th>Estado</th>
                                    <th style="text-align:right;">Acción</th>
                                </tr>
                            </thead>
                            <tbody id="admin-table-body">
                                ${this.renderRows(apps)}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        Icons.hydrate(container);
    },

    renderRows(apps) {
        if (!apps.length) {
            return `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">No hay expedientes registrados.</td></tr>`;
        }
        return apps.map(app => `
            <tr>
                <td style="font-family:var(--font-mono); font-weight:700; color:var(--brand-primary);">${Utils.sanitize(app.id)}</td>
                <td><strong>${Utils.sanitize(app.personal.name)} ${Utils.sanitize(app.personal.lastname)}</strong></td>
                <td>${Utils.formatMoney(app.loan.amount)}</td>
                <td>${Utils.formatMoney(app.loan.cuota)} (${app.loan.months}m)</td>
                <td><span class="status-badge badge-${app.status}">${app.status}</span></td>
                <td style="text-align:right;">
                    <button type="button" onclick="Router.navigate('admin-detail', '${app.id}')" class="btn btn-secondary btn-sm">Evaluar</button>
                </td>
            </tr>
        `).join('');
    },

    filterTable() {
        const q = (document.getElementById('admin-search').value || '').toLowerCase();
        const filtered = LocalDatabase.getAll().filter(a =>
            a.id.toLowerCase().includes(q) ||
            `${a.personal.name} ${a.personal.lastname}`.toLowerCase().includes(q)
        );
        const tbody = document.getElementById('admin-table-body');
        if (tbody) tbody.innerHTML = this.renderRows(filtered);
    },

    handleImport(input) {
        const file = input.files[0];
        if (!file) return;
        LocalDatabase.importJSON(file, (ok, count) => {
            if (ok) {
                NotificationSystem.show(`Se importaron ${count} expedientes correctamente.`, 'success');
                this.renderDashboard();
            } else {
                NotificationSystem.show('El archivo JSON no tiene un formato válido.', 'error');
            }
        });
    },

    renderDetail(id) {
        const app = LocalDatabase.findById(id);
        if (!app) {
            Router.navigate('admin-dashboard');
            return;
        }
        const risk = Simulator.evaluateRisk(app.socioeconomic, app.loan.cuota);
        const container = document.getElementById('app-container');

        container.innerHTML = `
            <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                    <button type="button" onclick="Router.navigate('admin-dashboard')" class="btn btn-secondary btn-sm">
                        ${Icons.get('arrowLeft')} <span>Volver al Panel</span>
                    </button>
                    <span style="font-family:var(--font-mono); font-weight:800; font-size:18px; color:var(--brand-primary);">${Utils.sanitize(app.id)}</span>
                </div>

                <div class="detail-grid">
                    <div class="form-stack">
                        <div class="panel-box">
                            <h3 class="review-kicker" style="font-size:12px; margin-bottom:12px;">DATOS DEL SOLICITANTE</h3>
                            <div class="grid-2" style="font-size:13px;">
                                <div><span class="metric-label">Nombre Completo</span><strong>${Utils.sanitize(app.personal.name)} ${Utils.sanitize(app.personal.lastname)}</strong></div>
                                <div><span class="metric-label">Cédula</span><strong>${Utils.sanitize(app.personal.cedula)}</strong></div>
                                <div><span class="metric-label">Teléfono</span><strong>${Utils.sanitize(app.personal.phone)}</strong></div>
                                <div><span class="metric-label">Correo</span><strong>${Utils.sanitize(app.personal.email)}</strong></div>
                                <div style="grid-column: 1 / -1;"><span class="metric-label">Dirección</span><strong>${Utils.sanitize(app.personal.address)}</strong></div>
                            </div>
                        </div>

                        <div class="panel-box">
                            <h3 class="review-kicker" style="font-size:12px; margin-bottom:12px;">ANÁLISIS FINANCIERO</h3>
                            <div class="grid-2" style="font-size:13px;">
                                <div><span class="metric-label">Ingresos / Gastos</span><strong>${Utils.formatMoney(app.socioeconomic.income)} / ${Utils.formatMoney(app.socioeconomic.expenses)}</strong></div>
                                <div><span class="metric-label">Fuente / Antigüedad</span><strong>${Utils.sanitize(app.socioeconomic.incomeSource)} (${Utils.sanitize(app.socioeconomic.seniority)})</strong></div>
                                <div><span class="metric-label">Monto Solicitado</span><strong style="color:var(--brand-primary);">${Utils.formatMoney(app.loan.amount)}</strong></div>
                                <div><span class="metric-label">Cuota Mensual</span><strong>${Utils.formatMoney(app.loan.cuota)} x ${app.loan.months} meses</strong></div>
                            </div>
                            <div class="risk-banner risk-${risk.level}">
                                <span>${risk.label}</span>
                            </div>
                        </div>

                        <div class="panel-box">
                            <h3 class="review-kicker" style="font-size:12px; margin-bottom:12px;">BITÁCORA DE AUDITORÍA</h3>
                            ${app.history.map(h => `
                                <div class="timeline-item">
                                    <div style="color:var(--text-muted); margin-bottom:2px;">
                                        <strong>${Utils.sanitize(h.actor)}</strong> &bull; ${new Date(h.date).toLocaleString('es-DO')}
                                    </div>
                                    <div>${Utils.sanitize(h.action)}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <div>
                        <div class="panel-box form-stack">
                            <h3 class="review-kicker" style="font-size:12px;">DICTAMEN DE CRÉDITO</h3>
                            <div>
                                <span class="metric-label">Estado Actual</span>
                                <span class="status-badge badge-${app.status}">${app.status}</span>
                            </div>
                            <button type="button" onclick="AdminController.promptStatus('${app.id}', 'APROBADA')" class="btn btn-success" style="width:100%;">Aprobar Crédito</button>
                            <button type="button" onclick="AdminController.promptStatus('${app.id}', 'RECHAZADA')" class="btn btn-danger" style="width:100%;">Rechazar Crédito</button>
                            <button type="button" onclick="AdminController.promptStatus('${app.id}', 'PENDIENTE')" class="btn btn-secondary" style="width:100%;">Dejar en Revisión</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        Icons.hydrate(container);
    },

    promptStatus(id, status) {
        ModalSystem.show(`
            <h3 class="section-title" style="font-size:18px;">Dictamen: ${status}</h3>
            <p class="section-subtitle" style="margin-bottom:12px;">Añade una observación para el historial del expediente.</p>
            <textarea id="audit-note" class="form-control" rows="3" placeholder="Ej: Cumple con el flujo neto requerido..."></textarea>
            <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
                <button type="button" onclick="ModalSystem.hide()" class="btn btn-secondary btn-sm">Cancelar</button>
                <button type="button" onclick="AdminController.applyStatus('${id}', '${status}')" class="btn btn-primary btn-sm">Guardar Dictamen</button>
            </div>
        `);
    },

    applyStatus(id, status) {
        const note = document.getElementById('audit-note').value.trim();
        ModalSystem.hide();
        LocalDatabase.updateStatus(id, status, note);
        NotificationSystem.show(`Expediente actualizado a ${status}.`, 'success');
        this.renderDetail(id);
    }
};

/* --------------------------------------------------------------------------
   7. ATAJO DE TECLADO DISCRETO PARA ADMIN (Ctrl + Shift + A) E INICIALIZACIÓN
   -------------------------------------------------------------------------- */
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        Router.navigate(Auth.isAdmin() ? 'admin-dashboard' : 'admin-login');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    Icons.hydrate(document);
    ThemeManager.init();
    LocalDatabase.seedIfEmpty();
    Router.navigate('home');
});
