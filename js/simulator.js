/**
 * Motor Matemático Financiero (Sistema Francés + Tabla de Amortización + Scoring)
 */
const Utils = {
    formatMoney(amount) {
        const num = Number(amount) || 0;
        return 'RD$ ' + num.toLocaleString('es-DO', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        });
    },

    sanitize(str) {
        const div = document.createElement('div');
        div.textContent = str == null ? '' : String(str);
        return div.innerHTML;
    }
};

const Validator = {
    isEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },
    isCedula(cedula) {
        return /^\d{3}-\d{7}-\d{1}$/.test(cedula);
    },
    isPhone(phone) {
        return /^\d{3}-\d{3}-\d{4}$/.test(phone);
    },
    formatCedula(input) {
        let v = input.value.replace(/\D/g, '').slice(0, 11);
        if (v.length > 10) {
            v = `${v.slice(0, 3)}-${v.slice(3, 10)}-${v.slice(10)}`;
        } else if (v.length > 3) {
            v = `${v.slice(0, 3)}-${v.slice(3)}`;
        }
        input.value = v;
    },
    formatPhone(input) {
        let v = input.value.replace(/\D/g, '').slice(0, 10);
        if (v.length > 6) {
            v = `${v.slice(0, 3)}-${v.slice(3, 6)}-${v.slice(6)}`;
        } else if (v.length > 3) {
            v = `${v.slice(0, 3)}-${v.slice(3)}`;
        }
        input.value = v;
    }
};

const Simulator = {
    calculate(amount, months) {
        const principal = Math.max(0, parseFloat(amount) || 0);
        const n = Math.max(1, parseInt(months, 10) || 12);
        const monthlyRate = CONFIG.INTEREST_RATE / 12;

        let cuota = 0;
        if (monthlyRate > 0) {
            const factor = Math.pow(1 + monthlyRate, n);
            cuota = principal * (monthlyRate * factor) / (factor - 1);
        } else {
            cuota = principal / n;
        }

        const schedule = [];
        let balance = principal;
        let totalInterest = 0;

        for (let i = 1; i <= n; i++) {
            const interestPayment = balance * monthlyRate;
            let principalPayment = cuota - interestPayment;
            if (i === n) {
                principalPayment = balance;
            }
            balance = Math.max(0, balance - principalPayment);
            totalInterest += interestPayment;

            schedule.push({
                month: i,
                cuota: Math.round(cuota),
                principal: Math.round(principalPayment),
                interest: Math.round(interestPayment),
                balance: Math.round(balance)
            });
        }

        const roundedCuota = Math.round(cuota);
        const roundedTotal = roundedCuota * n;

        return {
            cuota: roundedCuota,
            total: roundedTotal,
            totalInterest: Math.round(totalInterest),
            schedule
        };
    },

    evaluateRisk(socioeconomic, cuota) {
        const income = parseFloat(socioeconomic.income) || 0;
        const expenses = parseFloat(socioeconomic.expenses) || 0;
        const netAvailable = Math.max(1, income - expenses);
        const ratio = (cuota / netAvailable) * 100;

        if (income <= expenses || ratio > 65) {
            return {
                level: 'high',
                label: 'Riesgo Alto — La cuota supera el 65% de tu ingreso disponible.',
                ratio: Math.round(ratio)
            };
        }
        if (ratio > 35) {
            return {
                level: 'med',
                label: 'Viabilidad Moderada — Compromete el ' + Math.round(ratio) + '% de tu flujo neto.',
                ratio: Math.round(ratio)
            };
        }
        return {
            level: 'low',
            label: 'Excelente Capacidad — Solo compromete el ' + Math.round(ratio) + '% de tu flujo neto.',
            ratio: Math.round(ratio)
        };
    }
};
