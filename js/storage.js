/**
 * Capa de Almacenamiento Local Persistente (localStorage + Respaldo JSON)
 */
const CONFIG = {
    VERSION: '4.0.0-offline',
    STORAGE_KEYS: {
        APPLICATIONS: 'finnexus_applications_v4',
        THEME: 'finnexus_theme_mode',
        ADMIN_SESSION: 'finnexus_admin_auth'
    },
    INTEREST_RATE: 0.18 // 18% anual nominal
};

const Storage = {
    get(key) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            console.error('Error leyendo almacenamiento local:', err);
            return null;
        }
    },

    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (err) {
            console.error('Error guardando en almacenamiento local:', err);
            return false;
        }
    },

    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch (err) {
            console.error('Error eliminando clave:', err);
        }
    }
};

const LocalDatabase = {
    seedIfEmpty() {
        let apps = Storage.get(CONFIG.STORAGE_KEYS.APPLICATIONS);
        if (!Array.isArray(apps) || apps.length === 0) {
            apps = [
                {
                    id: 'FNX-849201',
                    date: new Date(Date.now() - 86400000 * 2).toISOString(),
                    personal: {
                        name: 'Carlos',
                        lastname: 'Méndez',
                        cedula: '001-2839201-4',
                        phone: '809-443-1122',
                        address: 'Ensanche Naco, Santo Domingo',
                        email: 'carlos.mendez@ejemplo.com'
                    },
                    socioeconomic: {
                        children: 'No',
                        house: 'Sí',
                        employment: 'Sí',
                        vehicle: 'Sí',
                        incomeSource: 'Empleo',
                        income: 65000,
                        expenses: 22000,
                        seniority: '3 años'
                    },
                    guarantor: {
                        hasGuarantor: true,
                        name: 'María',
                        lastname: 'Pérez',
                        cedula: '001-9928312-5',
                        phone: '829-555-9011'
                    },
                    loan: {
                        amount: 350000,
                        months: 24,
                        cuota: 17473,
                        total: 419352,
                        totalInterest: 69352
                    },
                    status: 'PENDIENTE',
                    history: [
                        {
                            date: new Date(Date.now() - 86400000 * 2).toISOString(),
                            actor: 'Sistema',
                            action: 'Solicitud registrada en la base local y puesta en cola de revisión.'
                        }
                    ]
                },
                {
                    id: 'FNX-902143',
                    date: new Date(Date.now() - 86400000 * 5).toISOString(),
                    personal: {
                        name: 'Ana Sofía',
                        lastname: 'Guzmán',
                        cedula: '002-3849102-9',
                        phone: '809-221-3344',
                        address: 'Los Jardines, Santiago',
                        email: 'ana.guzman@ejemplo.com'
                    },
                    socioeconomic: {
                        children: 'Sí',
                        house: 'Sí',
                        employment: 'Sí',
                        vehicle: 'No',
                        incomeSource: 'Negocio',
                        income: 95000,
                        expenses: 34000,
                        seniority: '5 años'
                    },
                    guarantor: { hasGuarantor: false },
                    loan: {
                        amount: 600000,
                        months: 36,
                        cuota: 21691,
                        total: 780876,
                        totalInterest: 180876
                    },
                    status: 'APROBADA',
                    history: [
                        {
                            date: new Date(Date.now() - 86400000 * 5).toISOString(),
                            actor: 'Comité de Crédito',
                            action: 'Solicitud aprobada tras verificar capacidad de pago.'
                        }
                    ]
                }
            ];
            Storage.set(CONFIG.STORAGE_KEYS.APPLICATIONS, apps);
        }
        return apps;
    },

    getAll() {
        return this.seedIfEmpty();
    },

    findById(id) {
        const cleanId = (id || '').trim().toUpperCase();
        return this.getAll().find(a => a.id.toUpperCase() === cleanId) || null;
    },

    create(appData) {
        const apps = this.getAll();
        const newApp = {
            id: 'FNX-' + Math.floor(100000 + Math.random() * 900000),
            date: new Date().toISOString(),
            ...appData,
            status: 'PENDIENTE',
            history: [
                {
                    date: new Date().toISOString(),
                    actor: 'Solicitante',
                    action: 'Solicitud enviada correctamente a evaluación.'
                }
            ]
        };
        apps.unshift(newApp);
        Storage.set(CONFIG.STORAGE_KEYS.APPLICATIONS, apps);
        return newApp;
    },

    updateStatus(id, newStatus, comment) {
        const apps = this.getAll();
        const app = apps.find(a => a.id === id);
        if (!app) return false;
        app.status = newStatus;
        app.history.push({
            date: new Date().toISOString(),
            actor: 'Auditor Interno',
            action: `Estado cambiado a ${newStatus}. ${comment ? 'Nota: ' + comment : ''}`
        });
        Storage.set(CONFIG.STORAGE_KEYS.APPLICATIONS, apps);
        return true;
    },

    exportJSON() {
        const data = JSON.stringify(this.getAll(), null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `finnexus-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    importJSON(file, callback) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const parsed = JSON.parse(e.target.result);
                if (!Array.isArray(parsed)) throw new Error('Formato inválido');
                Storage.set(CONFIG.STORAGE_KEYS.APPLICATIONS, parsed);
                callback(true, parsed.length);
            } catch (err) {
                callback(false, 0);
            }
        };
        reader.readAsText(file);
    }
};
