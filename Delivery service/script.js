const url = "/couriers";

const statusEl  = document.querySelector("#status");
const couriersEl  = document.querySelector("#couriers");
const zoneFilter  = document.querySelector("#zoneFilter");
const freeOnly   = document.querySelector("#freeOnly");

const orderZone   = document.querySelector("#orderZone");
const orderWeight   = document.querySelector("#orderWeight");
const orderDistance  = document.querySelector("#orderDistance");
const orderStatus   = document.querySelector("#orderStatus");
const suitableCouriersEl  = document.querySelector("#suitableCouriers");

let allCouriers = [];
let selectedCourierId = null;

async function getCouriers() {
    try {
        const response = await window.apiFetch(url, { method: "GET" });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        allCouriers = await response.json();

        populateZones(allCouriers);
        populateOrderZones(allCouriers);
        applyFilters();
        updateSuitable();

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

function populateOrderZones(couriers) {
    const zones = new Set();
    for (const c of couriers) {
        for (const z of c.zones) {
            zones.add(z);
        }
    }

    const current = orderZone.value;

    const zonesArray = Array.from(zones);
    zonesArray.sort();

    orderZone.innerHTML = '<option value="">Выберите район</option>';

    for (const zone of zonesArray) {
        const opt = document.createElement("option");
        opt.value = zone;
        opt.textContent = zone;
        orderZone.append(opt);
    }

    if (zonesArray.includes(current)) {
        orderZone.value = current;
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

function updateSuitable() {
    const zone = orderZone.value;
    const weight = parseFloat(orderWeight.value);
    const distance = parseFloat(orderDistance.value);

    suitableCouriersEl.innerHTML = "";
    orderStatus.textContent = "";

    if (!zone) {
        orderStatus.textContent = "Выберите район доставки.";
        selectedCourierId = null;
        return;
    }

    if (!(Number.isFinite(weight) && weight > 0)) {
        orderStatus.textContent = "Вес посылки должен быть положительным числом.";
        selectedCourierId = null;
        return;
    }

    if (!(Number.isFinite(distance) && distance > 0)) {
        orderStatus.textContent = "Расстояние должно быть положительным числом.";
        selectedCourierId = null;
        return;
    }

    const suitable = allCouriers.filter(c =>
        c.zones.includes(zone) && weight <= (c.capacity - c.load)
    );

    if (suitable.length === 0) {
        orderStatus.textContent = "Нет подходящих курьеров для выбранных условий.";
        selectedCourierId = null;
        return;
    }

    if (!suitable.some(c => c.id === selectedCourierId)) {
        selectedCourierId = null;
    }

    renderSuitable(suitable);
}

function renderSuitable(couriers) {
    suitableCouriersEl.innerHTML = "";

    const title = document.createElement("p");
    title.textContent = "Подходящие курьеры:";
    suitableCouriersEl.append(title);

    couriers.forEach(courier => {
        const available = courier.capacity - courier.load;

        const label = document.createElement("label");
        label.style.display = "block";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "courier";
        radio.value = courier.id;
        radio.checked = (courier.id === selectedCourierId);
        radio.addEventListener("change", () => {
            selectedCourierId = courier.id;
        });

        const text = document.createElement("span");
        text.textContent = ` ${courier.name} (доступно ${available} кг, ставка ${courier.rate} руб/км)`;

        label.append(radio, text);
        suitableCouriersEl.append(label);
    });
}

zoneFilter.addEventListener("change", applyFilters);
freeOnly.addEventListener("change", applyFilters);

orderZone.addEventListener("change", updateSuitable);
orderWeight.addEventListener("input", updateSuitable);
orderDistance.addEventListener("input", updateSuitable);

getCouriers();