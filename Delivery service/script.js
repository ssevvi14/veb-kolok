const url = "/couriers";
const ORDERS_KEY = "deliveryOrders";

const statusEl = document.querySelector("#status");
const couriersEl = document.querySelector("#couriers");
const zoneFilter = document.querySelector("#zoneFilter");
const freeOnly = document.querySelector("#freeOnly");

const orderZone = document.querySelector("#orderZone");
const orderWeight = document.querySelector("#orderWeight");
const orderDistance = document.querySelector("#orderDistance");
const orderStatus = document.querySelector("#orderStatus");
const suitableCouriersEl  = document.querySelector("#suitableCouriers");
const submitOrderBtn = document.querySelector("#submitOrder");
const loadingEl = document.querySelector("#loading");

const historyEl = document.querySelector("#history");
const historyFilterEl = document.querySelector("#historyFilter");

let allCouriers = [];
let selectedCourierId = null;
let isSubmitting = false;

function loadOrders() {
    try {
        const raw = localStorage.getItem(ORDERS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed;
    } catch (e) {
        return [];
    }
}

function saveOrders(orders) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function applyStoredOrders() {
    const orders = loadOrders();
    allCouriers.forEach(courier => {
        let activeWeight = 0;
        for (const order of orders) {
            if (order.courierId === courier.id && order.status === "active") {
                activeWeight = activeWeight + order.weight;
            }
        }
        courier.load = courier.initialLoad + activeWeight;
    });
}

async function getCouriers() {
    try {
        const response = await window.apiFetch(url, { method: "GET" });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        const data = await response.json();
        allCouriers = data;

        for (const courier of allCouriers) {
            courier.initialLoad = courier.load;
        }

        applyStoredOrders();

        populateZones(allCouriers);
        populateOrderZones(allCouriers);
        applyFilters();
        updateSuitable();
        renderHistory();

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
    if (isSubmitting) return;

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

    renderSuitable(suitable, weight, distance);
}

function getWeightSurchargePercent(weight) {
    if (weight <= 3) return 0;
    if (weight <= 5) return 10;
    if (weight <= 10) return 20;
    return 35;
}

function calcDelivery(courier, weight, distance) {
    const base = distance * courier.rate;
    const surchargePercent = getWeightSurchargePercent(weight);
    const surcharge = base * surchargePercent / 100;
    const extraDistance = distance > 15 ? 200 : 0;
    const total = base + surcharge + extraDistance;

    return {
        base: base,
        surchargePercent: surchargePercent,
        surcharge: surcharge,
        extraDistance: extraDistance,
        total: total
    };
}

function renderSuitable(couriers, weight, distance) {
    suitableCouriersEl.innerHTML = "";

    const title = document.createElement("p");
    title.textContent = "Подходящие курьеры:";
    suitableCouriersEl.append(title);

    const items = couriers.map(courier => ({
        courier: courier,
        calc: calcDelivery(courier, weight, distance)
    }));

    let minTotal = Infinity;
    items.forEach(item => {
        if (item.calc.total < minTotal) {
            minTotal = item.calc.total;
        }
    });

    items.forEach(({ courier, calc }) => {
        const available = courier.capacity - courier.load;
        const isBest = calc.total === minTotal;

        const label = document.createElement("label");
        label.style.display = "block";
        if (isBest) {
            label.style.backgroundColor = "lightgreen";
        }

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "courier";
        radio.value = courier.id;
        radio.checked = (courier.id === selectedCourierId);
        radio.disabled = isSubmitting;
        radio.addEventListener("change", () => {
            selectedCourierId = courier.id;
        });

        const text = document.createElement("span");
        const bestMark = isBest ? " [выгодный вариант]" : "";
        text.textContent =
            ` ${courier.name} (доступно ${available} кг, ставка ${courier.rate} руб/км) — ` +
            `базовая: ${calc.base.toFixed(2)} руб., ` +
            `наценка: ${calc.surchargePercent}% (${calc.surcharge.toFixed(2)} руб.), ` +
            `доплата за расстояние: ${calc.extraDistance.toFixed(2)} руб., ` +
            `итого: ${calc.total.toFixed(2)} руб.${bestMark}`;

        label.append(radio, text);
        suitableCouriersEl.append(label);
    });
}

function setFormDisabled(disabled) {
    orderZone.disabled = disabled;
    orderWeight.disabled = disabled;
    orderDistance.disabled = disabled;
    submitOrderBtn.disabled = disabled;

    const radios = document.querySelectorAll('input[name="courier"]');
    radios.forEach(r => {
        r.disabled = disabled;
    });
}

async function submitOrder() {
    if (isSubmitting) return;

    const zone = orderZone.value;
    const weight = parseFloat(orderWeight.value);
    const distance = parseFloat(orderDistance.value);

    if (!selectedCourierId) {
        orderStatus.textContent = "Сначала выберите подходящего курьера.";
        return;
    }

    if (!zone) {
        orderStatus.textContent = "Выберите район доставки.";
        return;
    }

    if (!(Number.isFinite(weight) && weight > 0)) {
        orderStatus.textContent = "Вес посылки должен быть положительным числом.";
        return;
    }

    if (!(Number.isFinite(distance) && distance > 0)) {
        orderStatus.textContent = "Расстояние должно быть положительным числом.";
        return;
    }

    const courier = allCouriers.find(c => c.id === selectedCourierId);
    if (!courier) {
        orderStatus.textContent = "Выбранный курьер не найден.";
        selectedCourierId = null;
        return;
    }

    const available = courier.capacity - courier.load;
    if (!courier.zones.includes(zone) || weight > available) {
        orderStatus.textContent = "Выбранный курьер не подходит для заказа.";
        return;
    }

    const calc = calcDelivery(courier, weight, distance);

    const orderForApi = {
        courierId: courier.id,
        zone: zone,
        weight: weight,
        distance: distance,
        totalPrice: calc.total,
        createdAt: new Date().toISOString()
    };

    isSubmitting = true;
    loadingEl.textContent = "Отправка заказа...";
    orderStatus.textContent = "";
    setFormDisabled(true);

    try {
        const response = await window.apiFetch("/deliveries", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(orderForApi)
        });

        if (!response.ok) {
            let errorText = `Ошибка сервера: ${response.status}`;

            try {
                const errorData = await response.json();
                if (errorData && errorData.error) {
                    errorText = errorData.error;
                }
            } catch (e) {
            }

            throw new Error(errorText);
        }

        await response.json();

        courier.load = courier.load + weight;

        const newOrder = {
            id: Date.now() + "-" + Math.random().toString(36).slice(2),
            courierId: courier.id,
            courierName: courier.name,
            zone: zone,
            weight: weight,
            distance: distance,
            totalPrice: calc.total,
            status: "active",
            createdAt: orderForApi.createdAt
        };

        const orders = loadOrders();
        orders.push(newOrder);
        saveOrders(orders);

        selectedCourierId = null;
        orderZone.value = "";
        orderWeight.value = "";
        orderDistance.value = "";

        suitableCouriersEl.innerHTML = "";
        applyFilters();
        renderHistory();

        orderStatus.textContent = "Заказ успешно оформлен.";
    } catch (err) {
        orderStatus.textContent = "Ошибка оформления заказа: " + err.message + ". Введённые данные сохранены.";
    } finally {
        loadingEl.textContent = "";
        isSubmitting = false;
        setFormDisabled(false);
    }
}

function completeOrder(orderId) {
    const orders = loadOrders();

    let targetOrder = null;
    for (const order of orders) {
        if (order.id === orderId) {
            targetOrder = order;
            break;
        }
    }

    if (!targetOrder) return;
    if (targetOrder.status !== "active") return;

    targetOrder.status = "delivered";
    saveOrders(orders);

    const courier = allCouriers.find(c => c.id === targetOrder.courierId);
    if (courier) {
        courier.load = courier.load - targetOrder.weight;
        if (courier.load < 0) {
            courier.load = 0;
        }
    }

    applyFilters();
    updateSuitable();
    renderHistory();
}

function renderHistory() {
    historyEl.innerHTML = "";

    const filter = historyFilterEl.value;

    const orders = loadOrders();

    let filtered = [];
    for (const order of orders) {
        if (filter === "all") {
            filtered.push(order);
        } else if (order.status === filter) {
            filtered.push(order);
        }
    }

    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (filtered.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "Заказов нет.";
        historyEl.append(empty);
        return;
    }

    for (const order of filtered) {
        const card = document.createElement("div");
        card.className = "order-card";

        const title = document.createElement("h3");
        title.textContent = `Заказ ${order.id}`;

        const courierEl = document.createElement("p");
        courierEl.textContent = `Курьер: ${order.courierName}`;

        const zoneEl = document.createElement("p");
        zoneEl.textContent = `Район доставки: ${order.zone}`;

        const weightEl = document.createElement("p");
        weightEl.textContent = `Вес посылки: ${order.weight} кг`;

        const distanceEl = document.createElement("p");
        distanceEl.textContent = `Расстояние: ${order.distance} км`;

        const priceEl = document.createElement("p");
        priceEl.textContent = `Стоимость: ${Number(order.totalPrice).toFixed(2)} руб.`;

        const statusEl2 = document.createElement("p");
        if (order.status === "active") {
            statusEl2.textContent = "Статус: Активен";
            statusEl2.style.backgroundColor = "khaki";
        } else {
            statusEl2.textContent = "Статус: Доставлен";
            statusEl2.style.backgroundColor = "lightgreen";
        }

        const dateEl = document.createElement("p");
        dateEl.textContent = `Оформлен: ${new Date(order.createdAt).toLocaleString("ru-RU")}`;

        card.append(title, courierEl, zoneEl, weightEl, distanceEl, priceEl, statusEl2, dateEl);

        if (order.status === "active") {
            const completeBtn = document.createElement("button");
            completeBtn.type = "button";
            completeBtn.textContent = "Завершить доставку";
            completeBtn.addEventListener("click", () => {
                completeOrder(order.id);
            });
            card.append(completeBtn);
        }

        const line = document.createElement("hr");
        card.append(line);

        historyEl.append(card);
    }
}

zoneFilter.addEventListener("change", applyFilters);
freeOnly.addEventListener("change", applyFilters);

orderZone.addEventListener("change", updateSuitable);
orderWeight.addEventListener("input", updateSuitable);
orderDistance.addEventListener("input", updateSuitable);

submitOrderBtn.addEventListener("click", submitOrder);

historyFilterEl.addEventListener("change", renderHistory);

getCouriers();