const url = "/couriers";

const statusEl   = document.querySelector("#status");
const couriersEl = document.querySelector("#couriers");


async function getCouriers() {
    try {
        const response = await apiFetch(url, { method: "GET" });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        const couriers = await response.json();
        renderCouriers(couriers);
        statusEl.textContent = "";
    } catch (err) {
        statusEl.textContent = "Не удалось загрузить курьеров: " + err.message;
        couriersEl.innerHTML = "";
    }
}


function renderCouriers(couriers) {
    couriersEl.innerHTML = "";

    couriers.forEach(courier => {
        const available = courier.capacity - courier.load;
        const percent = courier.capacity > 0
            ? Math.round((courier.load / courier.capacity) * 100)
            : 0;

        const card = document.createElement("div");
        card.className = "courier-card";

        const name = document.createElement("h3");
        name.textContent = courier.name;

        const capacity = document.createElement("p");
        capacity.textContent = `Максимальная грузоподъёмность: ${courier.capacity}`;

        const load = document.createElement("p");
        load.textContent = `Текущая загрузка: ${courier.load}`;

        const availableEl = document.createElement("p");
        availableEl.textContent = `Доступная грузоподъёмность: ${available}`;

        const percentEl = document.createElement("p");
        percentEl.textContent = `Процент загрузки: ${percent}%`;

        const zones = document.createElement("p");
        zones.textContent = `Районы: ${courier.zones.join(", ")}`;

        const rate = document.createElement("p");
        rate.textContent = `Стоимость за км: ${courier.rate} руб.`;

        const line = document.createElement("hr");

        card.append(name, capacity, load, availableEl, percentEl, zones, rate, line);
        couriersEl.append(card);
    });
}

getCouriers();