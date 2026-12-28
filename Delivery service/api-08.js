// Локальный API. Не изменять!!!
(() => {
    const data = [
        {
            "id": 1,
            "name": "Ирина",
            "capacity": 12,
            "load": 3,
            "zones": [
                "Центр",
                "Север"
            ],
            "rate": 30
        },
        {
            "id": 2,
            "name": "Марат",
            "capacity": 20,
            "load": 12,
            "zones": [
                "Юг",
                "Центр"
            ],
            "rate": 25
        },
        {
            "id": 3,
            "name": "Алина",
            "capacity": 8,
            "load": 8,
            "zones": [
                "Север",
                "Юг"
            ],
            "rate": 20
        },
        {
            "id": 4,
            "name": "Иван",
            "capacity": 15,
            "load": 0,
            "zones": [
                "Юг",
                "Север"
            ],
            "rate": 35
        }
    ];
    const row = id => data.find(item => item.id === id);
    const money = x => Number.isFinite(x) && x >= 0;
    const positive = x => money(x) && x > 0;
    const text = x => typeof x === 'string' && x.trim().length > 0;
    const valid = x => row(x.courierId)?.zones.includes(x.zone) &&
        positive(x.weight) &&
        positive(x.distance) &&
        positive(x.totalPrice);

    function reply(status, body) {
        return new Response(JSON.stringify(body), {
            status, headers: { 'Content-Type': 'application/json' }
        });
    }

    window.apiFetch = async function (url, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        const fail = method === 'POST' && window.apiFetch.failNextPost === true;
        if (fail) window.apiFetch.failNextPost = false;
        await new Promise(resolve => setTimeout(resolve, 600));
        if (fail) return reply(500, {error: 'Учебный сбой'});
        if (method === 'GET' && url === '/couriers') return reply(200, data);
        if (method !== 'POST' || url !== '/deliveries') {
            return reply(404, {error: 'Проверьте метод и адрес'});
        }
        let x;
        try { x = JSON.parse(options.body); }
        catch { return reply(400, {error: 'Ожидается JSON'}); }
        if (!text(x?.createdAt) || !Number.isFinite(Date.parse(x.createdAt))) {
            return reply(400, {error: 'Укажите дату createdAt в формате ISO 8601'});
        }
        if (!valid(x)) return reply(400, {error: 'Проверьте поля и типы данных запроса: courierId, zone, weight, distance, totalPrice, createdAt'});
        return reply(201, x);
    };
})();
