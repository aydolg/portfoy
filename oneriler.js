document.addEventListener('DOMContentLoaded', () => {
    const getById = (id) => document.getElementById(id);

    const formatCurrency = (amount) => {
        if (typeof amount !== 'number' || Number.isNaN(amount)) return 'N/A';
        return amount.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
    };

    const formatPercent = (value) => {
        if (typeof value !== 'number' || Number.isNaN(value)) return 'N/A';
        return `${value.toFixed(2)}%`;
    };

    const setStatus = (id, message, className = 'status') => {
        const el = getById(id);
        if (!el) return;
        el.innerHTML = `<p class="${className}">${message}</p>`;
    };

    const createInfoRow = (label, value) => {
        const p = document.createElement('p');
        p.className = 'info-row';
        p.innerHTML = `<strong>${label}:</strong> ${value}`;
        return p;
    };

    const decideRecommendation = (item) => {
        const nominal = item['Nominal Getiri'] ?? 0;
        const real = item['Reel Getiri Yüzdesi'] ?? 0;
        const pl = item['Kâr/Zarar'] ?? 0;

        if (real >= 12 && nominal >= 15 && pl > 0) {
            return { action: 'SAT', reason: 'Getiri güçlü, kâr realize edilebilir.', cls: 'neg' };
        }

        if (real <= -5 || nominal <= -8 || pl < 0) {
            return { action: 'AL', reason: 'Fiyat baskılanmış olabilir, kademeli toplama düşünülebilir.', cls: 'pos' };
        }

        return { action: 'TUT', reason: 'Denge korunuyor, mevcut pozisyon izlenebilir.', cls: 'status' };
    };

    const renderSummary = (data) => {
        const container = getById('recommendation-summary');
        if (!container) return;
        container.innerHTML = '';

        const counts = data.reduce((acc, item) => {
            const rec = decideRecommendation(item).action;
            acc[rec] = (acc[rec] || 0) + 1;
            return acc;
        }, { AL: 0, SAT: 0, TUT: 0 });

        container.appendChild(createInfoRow('Toplam Hisse', data.length));
        container.appendChild(createInfoRow('AL Önerisi', counts.AL));
        container.appendChild(createInfoRow('SAT Önerisi', counts.SAT));
        container.appendChild(createInfoRow('TUT Önerisi', counts.TUT));
    };

    const renderTable = (data) => {
        const container = getById('recommendation-table');
        if (!container) return;

        container.innerHTML = '';

        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const tbody = document.createElement('tbody');

        const headers = ['Hisse', 'Kâr/Zarar', 'Nominal Getiri', 'Reel Getiri', 'Öneri', 'Gerekçe'];
        const headRow = document.createElement('tr');
        headers.forEach((h) => {
            const th = document.createElement('th');
            th.textContent = h;
            headRow.appendChild(th);
        });
        thead.appendChild(headRow);

        data.forEach((item) => {
            const rec = decideRecommendation(item);
            const tr = document.createElement('tr');

            const cells = [
                item['Hisse'] ?? 'N/A',
                formatCurrency(item['Kâr/Zarar']),
                formatPercent(item['Nominal Getiri']),
                formatPercent(item['Reel Getiri Yüzdesi']),
                rec.action,
                rec.reason
            ];

            cells.forEach((c, idx) => {
                const td = document.createElement('td');
                td.textContent = String(c);
                if (idx === 4) td.className = rec.cls;
                if (idx === 1 && typeof item['Kâr/Zarar'] === 'number') {
                    td.classList.add(item['Kâr/Zarar'] >= 0 ? 'pos' : 'neg');
                }
                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });

        table.appendChild(thead);
        table.appendChild(tbody);
        container.appendChild(table);
    };

    setStatus('recommendation-summary', 'Öneri özeti yükleniyor...');
    setStatus('recommendation-table', 'Öneri tablosu yükleniyor...');

    fetch('portfolio_data.json')
        .then((res) => {
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            return res.json();
        })
        .then((data) => {
            if (!Array.isArray(data) || data.length === 0) {
                setStatus('recommendation-summary', 'Öneri üretmek için veri bulunamadı.', 'empty');
                setStatus('recommendation-table', 'Öneri üretmek için veri bulunamadı.', 'empty');
                return;
            }

            renderSummary(data);
            renderTable(data);
        })
        .catch((error) => {
            console.error('Öneri verileri yüklenirken hata oluştu:', error);
            setStatus('recommendation-summary', 'Öneri özeti yüklenemedi.', 'error');
            setStatus('recommendation-table', 'Öneri tablosu yüklenemedi.', 'error');
        });
});
