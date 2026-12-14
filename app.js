(() => {
  const $ = (id) => document.getElementById(id);
  const WIND_FALLBACK = { speed: 14, direction: 215 };
  const weights = { distance: 35, population: 25, wind: 20, vulnerability: 20 };
  const simulated = new Set();
  const candidateMarkers = new Map();
  const virtualMarkers = new Map();
  const virtualRings = new Map();
  let wind = { ...WIND_FALLBACK };
  let selectedId = null;

  const map = L.map('map', { zoomControl: false }).setView(MAP_CENTER, DEFAULT_ZOOM);
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  // CARTO now watermarks unkeyed raster tiles. Keep the no-key promise by
  // styling the openly licensed OSM raster tiles into a dark, low-contrast map.
  const darkMap = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    maxZoom: 19,
    className: 'osm-dark-tiles'
  });
  const satellite = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles &copy; Esri', maxZoom: 19 }
  );
  darkMap.addTo(map);
  L.control.layers({ 'Dark street map': darkMap, 'Esri World Imagery': satellite }, null, { position: 'topright' }).addTo(map);

  function markerIcon(kind, extra = '') {
    return L.divIcon({
      className: '',
      html: `<span class="marker ${kind} ${extra}"></span>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  }

  EXISTING_STATIONS.forEach((station) => {
    L.marker([station.lat, station.lng], { icon: markerIcon('station') })
      .addTo(map).bindTooltip(`${station.name}<br>${station.type}`);
    L.circle([station.lat, station.lng], {
      radius: station.radius, color: '#34d399', weight: 1, opacity: 0.45, fillOpacity: 0.025
    }).addTo(map);
  });

  function bearing(from, to) {
    const rad = Math.PI / 180;
    const lat1 = from[0] * rad, lat2 = to[0] * rad, dLng = (to[1] - from[1]) * rad;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function angularDifference(a, b) { return Math.abs(((a - b + 540) % 360) - 180); }

  function activeStations() {
    const virtual = [...simulated].map((id) => {
      const zone = CANDIDATE_ZONES.find((item) => item.id === id);
      return { ...zone, radius: 2000, type: 'Simulated sensor' };
    });
    return [...EXISTING_STATIONS, ...virtual];
  }

  function nearestDistance(zone) {
    return Math.min(...activeStations().map((station) =>
      map.distance([zone.lat, zone.lng], [station.lat, station.lng])
    ));
  }

  function scoreDetails(zone) {
    const gap = Math.min(1, nearestDistance(zone) / 6000);
    const population = zone.populationDensityScore / 10;
    // Open-Meteo reports meteorological direction FROM; reverse it to get flow TO.
    const windTo = (wind.direction + 180) % 360;
    const alignment = 1 - angularDifference(bearing(INDUSTRIAL_CORE, [zone.lat, zone.lng]), windTo) / 180;
    const vulnerability = (zone.industrialActivityScore + zone.vulnerabilityScore) / 20;
    const components = {
      distance: gap * weights.distance,
      population: population * weights.population,
      wind: alignment * weights.wind,
      vulnerability: vulnerability * weights.vulnerability
    };
    const totalWeight = Object.values(weights).reduce((sum, value) => sum + value, 0) || 1;
    return {
      score: Math.round(Object.values(components).reduce((sum, value) => sum + value, 0) / totalWeight * 100),
      components,
      alignment,
      windTo
    };
  }

  function renderMarkers() {
    CANDIDATE_ZONES.forEach((zone) => {
      const prior = candidateMarkers.get(zone.id);
      if (prior) map.removeLayer(prior);
      if (simulated.has(zone.id)) return;
      const score = scoreDetails(zone).score;
      const kind = score >= 70 ? 'high' : score >= 45 ? 'medium' : 'low';
      const marker = L.marker([zone.lat, zone.lng], {
        icon: markerIcon(kind, score >= 70 ? 'pulse' : '')
      }).addTo(map).bindTooltip(`${zone.name}<br>Unmonitored · Priority ${score}`);
      marker.on('click', () => selectZone(zone.id));
      candidateMarkers.set(zone.id, marker);
    });
  }

  function renderPriorityList() {
    const ranked = CANDIDATE_ZONES
      .filter((zone) => !simulated.has(zone.id))
      .map((zone) => ({ zone, score: scoreDetails(zone).score }))
      .sort((a, b) => b.score - a.score);
    $('priority-list').innerHTML = ranked.map(({ zone, score }, index) => `
      <button class="zone ${selectedId === zone.id ? 'selected' : ''}" data-zone="${zone.id}">
        <span class="zone-rank">${String(index + 1).padStart(2, '0')}</span>
        <strong>${zone.name}</strong><b>${score}</b>
        <small>Unmonitored<br>${(nearestDistance(zone) / 1000).toFixed(1)} km to nearest station</small>
      </button>`).join('') || '<p class="empty-list">All candidate zones have simulated sensors.</p>';
    $('priority-list').querySelectorAll('[data-zone]').forEach((button) => {
      button.addEventListener('click', () => selectZone(button.dataset.zone));
    });
  }

  function updateCoverage() {
    const population = CANDIDATE_ZONES.reduce((sum, zone) => sum + zone.estimatedPopulation, 0);
    const covered = CANDIDATE_ZONES
      .filter((zone) => nearestDistance(zone) <= 2000)
      .reduce((sum, zone) => sum + zone.estimatedPopulation, 0);
    $('coverage-kpi').textContent = `${Math.round(covered / population * 100)}%`;
    $('sensor-kpi').textContent = EXISTING_STATIONS.length + simulated.size;
  }

  function selectZone(id) {
    selectedId = id;
    const zone = CANDIDATE_ZONES.find((item) => item.id === id);
    const { score, components, alignment, windTo } = scoreDetails(zone);
    $('inspector-empty').hidden = true;
    const inspector = $('inspector-content');
    inspector.hidden = false;
    inspector.innerHTML = `
      <div class="detail-header"><span class="eyebrow">ZONE INSPECTOR · CANDIDATE</span><h2>${zone.name}</h2></div>
      <div class="detail-status"><span class="status-dot"></span><span>${simulated.has(id) ? 'SIMULATED SENSOR · NO OBSERVATION DATA' : 'UNMONITORED · NO AQI REPORTED'}</span></div>
      <div class="detail-score"><span>${score}</span><div><small>INFORMATION VALUE</small><b>Monitoring priority <i>/ 100</i></b><em>Relative value of collecting data here</em></div></div>
      <section class="detail-section"><h3>Spatial context</h3>
        <p><span>Nearest station</span><b>${(nearestDistance(zone) / 1000).toFixed(2)} km</b></p>
        <p><span>Wind relation</span><b>${alignment >= 0.65 ? 'Downwind' : 'Crosswind'} · flow toward ${windTo}°</b></p>
        <p><span>Wind speed</span><b>${wind.speed} km/h · from ${wind.direction}°</b></p>
        <p><span>Land use</span><b>${zone.landUse}</b></p>
        <p><span>Population proxy</span><b>${zone.estimatedPopulation.toLocaleString('en-IN')}</b></p>
      </section>
      <section class="detail-section"><h3>Sensitive landmarks</h3><ul>${zone.sensitiveLandmarks.map((item) => `<li>${item}</li>`).join('')}</ul></section>
      <section class="detail-section"><h3>Score breakdown</h3>${Object.entries(components).map(([key, value]) => {
        const normalized = Math.round(value / (weights[key] || 1) * 100);
        const label = { distance: 'Coverage gap', population: 'Population exposure', wind: 'Downwind alignment', vulnerability: 'Land use & vulnerability' }[key];
        return `<div class="breakdown"><div><span>${label}</span><b>${normalized}%</b></div><div class="bar"><i style="width:${normalized}%"></i></div></div>`;
      }).join('')}</section>
      <button class="simulate-button ${simulated.has(id) ? 'active' : ''}" id="simulate-btn">${simulated.has(id) ? 'Remove Simulated Sensor' : '＋ Simulate New Sensor Here'}</button>
      <p class="detail-footnote">This score helps compare candidate locations for monitoring. It is not an AQI, pollution level, or exposure estimate.</p>`;
    $('simulate-btn').addEventListener('click', () => toggleSensor(id));
    renderPriorityList();
    renderMarkers();
  }

  function toggleSensor(id) {
    const zone = CANDIDATE_ZONES.find((item) => item.id === id);
    if (simulated.has(id)) {
      simulated.delete(id);
      map.removeLayer(virtualMarkers.get(id));
      map.removeLayer(virtualRings.get(id));
      virtualMarkers.delete(id);
      virtualRings.delete(id);
    } else {
      simulated.add(id);
      const marker = L.marker([zone.lat, zone.lng], { icon: markerIcon('virtual') })
        .addTo(map).bindTooltip(`Simulated sensor · ${zone.name}`);
      const ring = L.circle([zone.lat, zone.lng], {
        radius: 2000, color: '#22d3ee', weight: 2, opacity: 0.75, fillOpacity: 0.045
      }).addTo(map);
      virtualMarkers.set(id, marker);
      virtualRings.set(id, ring);
    }
    updateCoverage();
    renderPriorityList();
    renderMarkers();
    selectZone(id);
  }

  function updateModel() {
    Object.keys(weights).forEach((key) => { weights[key] = Number($(`w-${key}`).value); });
    renderPriorityList();
    renderMarkers();
    if (selectedId) selectZone(selectedId);
  }

  Object.keys(weights).forEach((key) => $(`w-${key}`).addEventListener('input', updateModel));

  $('reset-btn').addEventListener('click', () => {
    [...simulated].forEach((id) => {
      map.removeLayer(virtualMarkers.get(id));
      map.removeLayer(virtualRings.get(id));
      virtualMarkers.delete(id);
      virtualRings.delete(id);
    });
    simulated.clear();
    selectedId = null;
    $('inspector-content').hidden = true;
    $('inspector-empty').hidden = false;
    updateCoverage();
    renderPriorityList();
    renderMarkers();
  });

  const compass = (degrees) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8];

  async function loadWind() {
    try {
      const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=22.0630&longitude=88.1050&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh');
      if (!response.ok) throw new Error('Wind service unavailable');
      const current = (await response.json()).current;
      wind = { speed: Math.round(current.wind_speed_10m), direction: Math.round(current.wind_direction_10m) };
      $('wind-badge').textContent = `Live wind ${wind.speed} km/h · ${wind.direction}° ${compass(wind.direction)}`;
      $('wind-badge').title = 'Current conditions from Open-Meteo';
    } catch {
      wind = { ...WIND_FALLBACK };
      $('wind-badge').textContent = `Offline fallback · ${wind.speed} km/h · ${wind.direction}° SW`;
      $('wind-badge').title = 'Fallback wind values; live request unavailable';
    }
    renderPriorityList();
    renderMarkers();
    if (selectedId) selectZone(selectedId);
  }

  updateCoverage();
  renderPriorityList();
  renderMarkers();
  loadWind();
})();

