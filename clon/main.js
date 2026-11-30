/**
 * ADAPTACIÓN DE HISTORIA DE USUARIO AL DOMINIO (FOOD DRONE):
 * - Selector "¿Dónde?" + Mapa de Confirmación GPS: Geocodifica el punto de aterrizaje en tiempo real
 *   y exige aceptar 3 indicaciones de seguridad (espacio abierto, perímetro libre y términos de descenso).
 * - Flota de drones: Cada restaurante asociado opera con 10 drones autónomos activos.
 * - Capacidad de carga: Límite estricto de 5.00 kg por viaje.
 * - Cola FIFO: Prioridad por pago confirmado para asignar el siguiente dron disponible.
 */

const LANDING_ZONES = [
  { id: 1029, name: "Caracas, Chacao", lat: 10.4958, lon: -66.8537, extraMin: 0 },
  { id: 1030, name: "Caracas, Sabana Grande", lat: 10.4932, lon: -66.8768, extraMin: 2 },
  { id: 1031, name: "Caracas, Altamira", lat: 10.5061, lon: -66.8489, extraMin: 1 },
  { id: 1032, name: "Caracas, Catia", lat: 10.5152, lon: -66.9421, extraMin: 5 },
  { id: 1033, name: "Caracas, Baruta", lat: 10.4345, lon: -66.8756, extraMin: 4 },
];

const RESTAURANTS = [
  {
    id: "pollos-riviera",
    name: "Pollos Riviera",
    category: "Pollo",
    rating: 4.6,
    baseFlightMin: 10,
    distanceKm: 3.4,
    activeDrones: 8,
    totalDrones: 10,
    emoji: "🍗",
    gradient: "linear-gradient(135deg, #d97706, #b45309)",
    featuredWeek: true,
    topAir: true,
    menu: [
      { id: "pr-1", name: "Combo Pollo Crispy Aéreo (4 pzas)", price: 11.5, weightKg: 1.25 },
      { id: "pr-2", name: "Pollo Entero a la Brasa + Yuca", price: 16.0, weightKg: 2.1 },
      { id: "pr-3", name: "Alitas BBQ Voladoras (12 und)", price: 9.5, weightKg: 0.85 },
      { id: "pr-4", name: "Sándwich de Pollo Crujiente", price: 7.0, weightKg: 0.55 },
    ],
  },
  {
    id: "todo-carnes",
    name: "Todo Carnes | Chacao",
    category: "Hamburguesas",
    rating: 4.8,
    baseFlightMin: 12,
    distanceKm: 2.1,
    activeDrones: 9,
    totalDrones: 10,
    emoji: "🍔",
    gradient: "linear-gradient(135deg, #b91c1c, #7f1d1d)",
    featuredWeek: true,
    topAir: true,
    menu: [
      { id: "tc-1", name: "Doble Smash Burger + Papas", price: 10.5, weightKg: 0.95 },
      { id: "tc-2", name: "Parrilla Mixta Individual", price: 14.0, weightKg: 1.4 },
      { id: "tc-3", name: "Burger Bacon & Cheddar", price: 8.5, weightKg: 0.7 },
      { id: "tc-4", name: "Bandeja Familiar 4 Burgers", price: 29.0, weightKg: 3.1 },
    ],
  },
  {
    id: "pizza-orbital",
    name: "Pizza Orbital",
    category: "Pizza",
    rating: 4.7,
    baseFlightMin: 14,
    distanceKm: 4.8,
    activeDrones: 7,
    totalDrones: 10,
    emoji: "🍕",
    gradient: "linear-gradient(135deg, #ea580c, #9a3412)",
    featuredWeek: true,
    topAir: false,
    menu: [
      { id: "po-1", name: "Pizza Pepperoni Aerodinámica (35 cm)", price: 13.0, weightKg: 1.15 },
      { id: "po-2", name: "Pizza 4 Quesos + Borde Relleno", price: 15.0, weightKg: 1.3 },
      { id: "po-3", name: "Calzone Napolitano", price: 8.0, weightKg: 0.75 },
    ],
  },
  {
    id: "tokio-sky-sushi",
    name: "Tokio Sky Sushi",
    category: "Sushi",
    rating: 4.9,
    baseFlightMin: 11,
    distanceKm: 3.9,
    activeDrones: 10,
    totalDrones: 10,
    emoji: "🍣",
    gradient: "linear-gradient(135deg, #0f766e, #115e59)",
    featuredWeek: false,
    topAir: true,
    menu: [
      { id: "ts-1", name: "Barco Sushi Drone (24 roles)", price: 19.5, weightKg: 1.1 },
      { id: "ts-2", name: "Roll Tempura Dinamita (10 pzas)", price: 9.0, weightKg: 0.5 },
      { id: "ts-3", name: "Poke Bowl Salmón & Aguacate", price: 11.0, weightKg: 0.65 },
    ],
  },
  {
    id: "dulce-helipuerto",
    name: "Dulce Helipuerto",
    category: "Postres",
    rating: 4.8,
    baseFlightMin: 9,
    distanceKm: 1.8,
    activeDrones: 9,
    totalDrones: 10,
    emoji: "🍰",
    gradient: "linear-gradient(135deg, #be185d, #831843)",
    featuredWeek: false,
    topAir: false,
    menu: [
      { id: "dh-1", name: "Trifle de Bizcocho y Crema", price: 4.5, weightKg: 0.45 },
      { id: "dh-2", name: "Cheesecake de Fresa Cápsula", price: 6.0, weightKg: 0.5 },
      { id: "dh-3", name: "Caja 6 Donas Glaseadas", price: 7.5, weightKg: 0.65 },
    ],
  },
];

const MAX_DRONE_WEIGHT_KG = 5.0;

const state = {
  currentScreen: "inicio",
  selectedZone: { ...LANDING_ZONES[0] },
  selectedCategory: "Todas",
  searchQuery: "",
  sortBy: "tiempo",
  selectedRestaurant: RESTAURANTS[0],
  cart: [],
  fifoQueueCounter: 1,
};

const screens = {
  inicio: document.getElementById("screen-inicio"),
  listado: document.getElementById("screen-listado"),
  detalle: document.getElementById("screen-detalle"),
};

function navigateTo(screenName) {
  state.currentScreen = screenName;
  Object.entries(screens).forEach(([key, section]) => {
    if (section) {
      section.classList.toggle("is-visible", key === screenName);
    }
  });

  document.querySelectorAll(".nav-pill").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.nav === screenName);
  });

  if (screenName === "listado") renderFullCatalog();
  if (screenName === "detalle") renderRestaurantDetail();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getFlightWindow(baseMin) {
  const min = baseMin + state.selectedZone.extraMin;
  return `${min}-${min + 5} min`;
}

function createRestaurantCard(restaurant) {
  const card = document.createElement("article");
  card.className = "rest-card";
  card.innerHTML = `
    <div class="rest-card__cover" style="background: ${restaurant.gradient}">
      <span>${restaurant.emoji}</span>
      <span class="rest-card__badge">🛸 Dron Despachado (${restaurant.activeDrones}/${restaurant.totalDrones})</span>
    </div>
    <div class="rest-card__body">
      <div class="rest-card__top">
        <h3 class="rest-card__title">${restaurant.name}</h3>
        <span class="rest-card__rating">★ ${restaurant.rating.toFixed(1)}</span>
      </div>
      <div class="rest-card__meta">
        <span class="free-text">🛸 Dron Gratis • ${restaurant.distanceKm} km</span>
        <span>⏱ Vuelo: ${getFlightWindow(restaurant.baseFlightMin)}</span>
      </div>
    </div>
  `;

  card.addEventListener("click", () => {
    state.selectedRestaurant = restaurant;
    navigateTo("detalle");
  });

  return card;
}

function renderHomeHighlights() {
  const activeGrid = document.getElementById("activeDronesGrid");
  const topAirGrid = document.getElementById("topAirGrid");
  activeGrid.innerHTML = "";
  topAirGrid.innerHTML = "";

  RESTAURANTS.filter((r) => r.featuredWeek).forEach((r) => {
    activeGrid.appendChild(createRestaurantCard(r));
  });

  RESTAURANTS.filter((r) => r.topAir).forEach((r) => {
    topAirGrid.appendChild(createRestaurantCard(r));
  });
}

function renderFullCatalog() {
  const grid = document.getElementById("fullCatalogGrid");
  const subtitle = document.getElementById("listadoSubtitle");
  subtitle.textContent = `Mostrando locales con drones disponibles para ${state.selectedZone.name} (lat: ${state.selectedZone.lat.toFixed(
    4
  )}, lon: ${state.selectedZone.lon.toFixed(4)})`;

  let filtered = RESTAURANTS.filter((r) => {
    const matchesCat = state.selectedCategory === "Todas" || r.category === state.selectedCategory;
    const matchesQuery =
      !state.searchQuery ||
      r.name.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(state.searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  if (state.sortBy === "tiempo") {
    filtered.sort((a, b) => a.baseFlightMin - b.baseFlightMin);
  } else if (state.sortBy === "rating") {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (state.sortBy === "drones") {
    filtered.sort((a, b) => b.activeDrones - a.activeDrones);
  }

  grid.innerHTML = "";
  if (filtered.length === 0) {
    grid.innerHTML = `<p class="muted-text">No hay restaurantes en esa categoría para tu búsqueda actual.</p>`;
    return;
  }

  filtered.forEach((r) => grid.appendChild(createRestaurantCard(r)));
}

function renderRestaurantDetail() {
  const r = state.selectedRestaurant;
  document.getElementById("detailBreadcrumbName").textContent = r.name;

  const banner = document.getElementById("detailBanner");
  banner.innerHTML = `
    <div>
      <span class="hero__badge">Base operativa: ${r.activeDrones}/${r.totalDrones} drones disponibles</span>
      <h1 style="margin: 6px 0 4px;">${r.emoji} ${r.name}</h1>
      <p style="margin: 0; opacity: 0.9;">
        Categoría: ${r.category} • Calificación: ★ ${r.rating.toFixed(1)} • Distancia aérea: ${r.distanceKm} km (máx. 60 km)
      </p>
    </div>
    <div style="text-align: right;">
      <div style="font-size: 1.25rem; font-weight: 800;">⏱ ${getFlightWindow(r.baseFlightMin)}</div>
      <small>Punto de aterrizaje: ${state.selectedZone.name}</small>
    </div>
  `;

  const menuGrid = document.getElementById("detailMenuGrid");
  menuGrid.innerHTML = "";

  r.menu.forEach((dish) => {
    const card = document.createElement("div");
    card.className = "menu-item-card";
    card.innerHTML = `
      <div>
        <h4 style="margin: 0 0 6px;">${dish.name}</h4>
        <span class="muted-text">Peso en cápsula: <strong>${dish.weightKg.toFixed(2)} kg</strong></span>
      </div>
      <div class="menu-item-card__footer">
        <strong style="font-size: 1.05rem;">$${dish.price.toFixed(2)}</strong>
        <button type="button" class="add-dish-btn">+ Cargar al dron</button>
      </div>
    `;

    card.querySelector(".add-dish-btn").addEventListener("click", () => addDishToDrone(dish));
    menuGrid.appendChild(card);
  });

  updateCartUI();
}

function addDishToDrone(dish) {
  const currentWeight = state.cart.reduce((acc, item) => acc + item.weightKg, 0);
  if (currentWeight + dish.weightKg > MAX_DRONE_WEIGHT_KG) {
    alert(
      `⚠️ Límite de carga excedido: El dron soporta máximo ${MAX_DRONE_WEIGHT_KG.toFixed(
        2
      )} kg y este plato supera la capacidad disponible.`
    );
    return;
  }

  state.cart.push({ ...dish, uid: Date.now() + Math.random() });
  updateCartUI();
}

function removeDishFromDrone(uid) {
  state.cart = state.cart.filter((item) => item.uid !== uid);
  updateCartUI();
}

function updateCartUI() {
  const list = document.getElementById("cartItemsList");
  const totalWeight = state.cart.reduce((acc, item) => acc + item.weightKg, 0);
  const totalPrice = state.cart.reduce((acc, item) => acc + item.price, 0);

  document.getElementById("cartCountBadge").textContent = state.cart.length;
  document.getElementById("currentWeightText").textContent = `${totalWeight.toFixed(2)} kg / ${MAX_DRONE_WEIGHT_KG.toFixed(2)} kg`;
  document.getElementById("cartTotalPrice").textContent = `$${totalPrice.toFixed(2)}`;

  const percentage = Math.min((totalWeight / MAX_DRONE_WEIGHT_KG) * 100, 100);
  const fill = document.getElementById("weightBarFill");
  fill.style.width = `${percentage}%`;
  fill.style.backgroundColor = percentage > 85 ? "#f59e0b" : "#10b981";

  const dispatchBtn = document.getElementById("btnDispatchDrone");
  dispatchBtn.disabled = state.cart.length === 0;

  if (state.cart.length === 0) {
    list.innerHTML = `<p class="empty-cart muted-text">Aún no has agregado platos a la cápsula del dron.</p>`;
    return;
  }

  list.innerHTML = "";
  state.cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-row";
    row.innerHTML = `
      <span>${item.name} <small class="muted-text">(${item.weightKg.toFixed(2)} kg)</small></span>
      <div style="display:flex; align-items:center; gap:6px;">
        <strong>$${item.price.toFixed(2)}</strong>
        <button type="button" class="remove-item-btn" aria-label="Quitar">✕</button>
      </div>
    `;
    row.querySelector(".remove-item-btn").addEventListener("click", () => removeDishFromDrone(item.uid));
    list.appendChild(row);
  });
}

/* ================= MAPA DE CONFIRMACIÓN EN TIEMPO REAL ================= */
function updateLiveMapCoordinates(lat, lon, statusText, isLiveGps = false) {
  const delta = 0.0045;
  const bbox = `${(lon - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(lon + delta).toFixed(5)},${(
    lat + delta
  ).toFixed(5)}`;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(
    5
  )},${lon.toFixed(5)}`;

  document.getElementById("osmLiveMap").src = mapUrl;
  document.getElementById("realtimeCoordsText").textContent = `Coordenadas de aterrizaje: Lat ${lat.toFixed(
    5
  )}, Lon ${lon.toFixed(5)}`;

  const badge = document.getElementById("gpsStatusBadge");
  badge.textContent = statusText;
  badge.classList.toggle("is-live", isLiveGps);
}

function openLandingConfirmModal() {
  const modal = document.getElementById("landingConfirmModal");
  // Reiniciar las 3 casillas al abrir
  document.querySelectorAll(".landing-term-checkbox").forEach((cb) => {
    cb.checked = false;
  });
  document.getElementById("btnConfirmAndLaunch").disabled = true;

  updateLiveMapCoordinates(
    state.selectedZone.lat,
    state.selectedZone.lon,
    `Zona: ${state.selectedZone.name}`,
    false
  );
  modal.classList.remove("is-hidden");
}

function requestRealTimeGPS() {
  const badge = document.getElementById("gpsStatusBadge");
  if (!("geolocation" in navigator)) {
    badge.textContent = "GPS no soportado en este navegador";
    return;
  }

  badge.textContent = "Buscando señal satelital GPS...";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude, accuracy } = position.coords;
      state.selectedZone.lat = latitude;
      state.selectedZone.lon = longitude;
      state.selectedZone.name = `GPS Tiempo Real (±${Math.round(accuracy)} m)`;

      document.getElementById(
        "currentZoneText"
      ).textContent = `GPS Tiempo Real (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;

      updateLiveMapCoordinates(latitude, longitude, `GPS Activo (±${Math.round(accuracy)} m)`, true);
    },
    () => {
      badge.textContent = "Permiso denegado • Usando zona manual";
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

function validateLandingCheckboxes() {
  const checkboxes = Array.from(document.querySelectorAll(".landing-term-checkbox"));
  const allAccepted = checkboxes.every((cb) => cb.checked);
  document.getElementById("btnConfirmAndLaunch").disabled = !allAccepted;
}

function simulateDroneDispatch() {
  const tracker = document.getElementById("flightTrackerBox");
  const droneCode = document.getElementById("assignedDroneCode");
  const stageBadge = document.getElementById("flightStageBadge");
  const msg = document.getElementById("flightStatusMessage");
  const progressBar = document.getElementById("flightProgressBar");

  const refText = document.getElementById("landingReferenceInput").value.trim();
  const refNote = refText ? ` | Punto: "${refText}"` : "";

  const assignedId = `DRON-${state.selectedRestaurant.id.slice(0, 3).toUpperCase()}-0${state.fifoQueueCounter++}`;
  tracker.classList.remove("is-hidden");
  droneCode.textContent = assignedId;
  stageBadge.textContent = "Turno #1 en Cola FIFO";
  msg.textContent = `Términos aceptados y pago confirmado. Cargando cápsula en ${state.selectedRestaurant.name}...`;
  progressBar.style.width = "35%";

  setTimeout(() => {
    stageBadge.textContent = "En vuelo autónomo";
    msg.textContent = `Volando hacia (${state.selectedZone.lat.toFixed(4)}, ${state.selectedZone.lon.toFixed(
      4
    )})${refNote}. ETA: ${getFlightWindow(state.selectedRestaurant.baseFlightMin)}.`;
    progressBar.style.width = "75%";
  }, 1500);

  setTimeout(() => {
    stageBadge.textContent = "Aterrizando en espacio abierto";
    msg.textContent = `${assignedId} descendiendo con protocolo seguro en el punto confirmado.`;
    progressBar.style.width = "100%";
  }, 3200);
}

function setupLocationModal() {
  const modal = document.getElementById("locationModal");
  const list = document.getElementById("zoneOptionsList");

  LANDING_ZONES.forEach((zone) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "zone-option-btn";
    btn.textContent = `📍 ${zone.name} (area_id: ${zone.id} | lat: ${zone.lat})`;
    btn.addEventListener("click", () => {
      state.selectedZone = { ...zone };
      document.getElementById(
        "currentZoneText"
      ).textContent = `Enviar a ${zone.name} (Establecer punto de aterrizaje)`;
      modal.classList.add("is-hidden");
      renderHomeHighlights();
      if (state.currentScreen === "listado") renderFullCatalog();
      if (state.currentScreen === "detalle") renderRestaurantDetail();
    });
    list.appendChild(btn);
  });

  document.getElementById("btnOpenLocation").addEventListener("click", () => modal.classList.remove("is-hidden"));
  document.getElementById("btnCloseLocation").addEventListener("click", () => modal.classList.add("is-hidden"));
}

document.addEventListener("DOMContentLoaded", () => {
  setupLocationModal();
  renderHomeHighlights();
  renderFullCatalog();
  renderRestaurantDetail();

  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(el.dataset.nav);
    });
  });

  document.getElementById("btnGoCart").addEventListener("click", () => navigateTo("detalle"));

  document.getElementById("heroSearchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    state.searchQuery = document.getElementById("heroAddressInput").value.trim();
    navigateTo("listado");
  });

  document.querySelectorAll(".cat-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedCategory = btn.dataset.category;
      document.getElementById("categoryFilterSelect").value = state.selectedCategory;
      navigateTo("listado");
    });
  });

  document.getElementById("categoryFilterSelect").addEventListener("change", (e) => {
    state.selectedCategory = e.target.value;
    renderFullCatalog();
  });

  document.getElementById("sortFilterSelect").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderFullCatalog();
  });

  // Abrir el mapa de confirmación al confirmar pedido
  document.getElementById("btnDispatchDrone").addEventListener("click", openLandingConfirmModal);

  // Controles del modal de mapa y seguridad
  document
    .getElementById("btnCloseConfirmModal")
    .addEventListener("click", () => document.getElementById("landingConfirmModal").classList.add("is-hidden"));

  document.getElementById("btnGetRealTimeLocation").addEventListener("click", requestRealTimeGPS);

  document.querySelectorAll(".landing-term-checkbox").forEach((cb) => {
    cb.addEventListener("change", validateLandingCheckboxes);
  });

  document.getElementById("btnConfirmAndLaunch").addEventListener("click", () => {
    document.getElementById("landingConfirmModal").classList.add("is-hidden");
    simulateDroneDispatch();
  });
});