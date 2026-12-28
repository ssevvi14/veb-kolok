const url = "/couriers";

const statusEl   = document.querySelector("#status");
const couriersEl = document.querySelector("#couriers");
const zoneFilter = document.querySelector("#zoneFilter");
const freeOnly   = document.querySelector("#freeOnly");

let allCouriers = [];

async function getCouriers() {
    try {
        const response = await window.apiFetch(url, { method: "GET" });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        allCouriers = await response.json();

        populateZones(allCouriers);
        applyFilters();

        statusEl.textContent = "";
    } catch (err) {
        statusEl.textContent = "Не удалось загрузить курьеров: " + err.message;
        couriersEl.innerHTML = "";
    }
}

function populateZones(couriers) {
    const zones = new Set();
    for (const c of couriers) {
        for (const z of c.zones) {
            zones.add(z);
        }
    }

    const current = zoneFilter.value;

    const zonesArray = Array.from(zones);
    zonesArray.sort();

    zoneFilter.innerHTML = '<option value="">Все районы</option>';

    for (const zone of zonesArray) {
        const opt = document.createElement("option");
        opt.value = zone;
        opt.textContent = zone;
        zoneFilter.append(opt);
    }

    if (zonesArray.includes(current)) {
        zoneFilter.value = current;
    }
}

function applyFilters() {
    const selectedZone = zoneFilter.value;
    const freeOnlyChecked = freeOnly.checked;

    let list = allCouriers.slice();

    if (selectedZone) {
        list = list.filter(c => c.zones.includes(selectedZone));
    }

    if (freeOnlyChecked) {
        list = list.filter(c => (c.capacity - c.load) > 0);
    }

    renderCouriers(list);
}

function getLoadColor(percent) {
    if (percent < 50) return "lightgreen";
    if (percent <= 80) return "khaki";
    return "lightcoral";
}

function renderCouriers(couriers) {
    couriersEl.innerHTML = "";

    if (couriers.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "Нет курьеров по заданным условиям.";
        couriersEl.append(empty);
        return;
    }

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
        percentEl.style.backgroundColor = getLoadColor(percent);

        const zonesEl = document.createElement("p");
        zonesEl.textContent = `Районы: ${courier.zones.join(", ")}`;

        const rate = document.createElement("p");
        rate.textContent = `Стоимость за км: ${courier.rate} руб.`;

        const line = document.createElement("hr");

        card.append(name, capacity, load, availableEl, percentEl, zonesEl, rate, line);
        couriersEl.append(card);
    });
}

zoneFilter.addEventListener("change", applyFilters);
freeOnly.addEventListener("change", applyFilters);

getCouriers();