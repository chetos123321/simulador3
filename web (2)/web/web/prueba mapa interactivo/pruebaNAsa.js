var map = L.map('map').setView([9.934739, -84.087502], 3);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '© OpenStreetMap'
}).addTo(map);

var meteoritoIcon = L.icon({
  iconUrl: 'a0px_9ea9_210525-removebg-preview (1).png',
  iconSize: [80, 80],
  iconAnchor: [40, 40]
});

var china = [-47.150, -126.717];
var meteorito = L.marker(china, { icon: meteoritoIcon }).addTo(map);

// === LINEA DE RASTRO ===
let linea = L.polyline([], { color: 'red', weight: 3 }).addTo(map);

async function buscarLugar(nombre) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(nombre)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.length > 0) {
    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  } else {
    alert('Este lugar no se encuentra');
    return null;
  }
}

// === ANIMACIÓN DEL METEORITO ===
function animarMeteorito(inicio, fin, duracion = 10000, diametro = 10, velocidadInput = 10) {
  let pasos = 200;
  let i = 0;
  linea.setLatLngs([]);

  let intervalo = setInterval(() => {
    let factor = i / pasos;
    let lat = inicio[0] + (fin[0] - inicio[0]) * factor;
    let lng = inicio[1] + (fin[1] - inicio[1]) * factor;

    let curva = Math.sin(Math.PI * factor) * 5;
    lat += curva;

    let size = 80 * (1 - 0.7 * factor);
    meteorito.setIcon(L.icon({
      iconUrl: 'a0px_9ea9_210525-removebg-preview (1).png',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    }));
    meteorito.setLatLng([lat, lng]);

    // actualizar rastro
    let puntos = linea.getLatLngs();
    puntos.push([lat, lng]);
    linea.setLatLngs(puntos);

    // al llegar al destino
    if (i >= pasos) {
      clearInterval(intervalo);

      // radio del crater gris
      let radioCrater = diametro * 50; // escala visual
      const crater = L.circle(fin, {
        color: 'gray',
        weight: 2,
        fillOpacity: 0.9,
        radius: radioCrater
      }).addTo(map);

      // alcance sismico (círculo amarillo)
      let alcanceSismico = radioCrater * 3;
      const sismo = L.circle(fin, {
        color: 'yellow',
        weight: 2,
        fillOpacity: 0,
        radius: alcanceSismico
      }).addTo(map);

      // === EFECTO DE DESVANECIMIENTO DEL RELLENO ===
      let opacidad = 0.4;
      const fade = setInterval(() => {
        opacidad -= 0.01;
        crater.setStyle({ fillOpacity: Math.max(opacidad, 0.7) });
        sismo.setStyle({ fillOpacity: Math.max(opacidad * 0.0, 0) });

        if (opacidad <= 0) clearInterval(fade);
      }, 100);

      // Calcular volumen, masa y momento
      const radioM = diametro / 2;
      const volumen = (4 / 3) * Math.PI * Math.pow(radioM, 3); // m³
      const densidad = 3000; // kg/m³
      const masa = densidad * volumen;
      const momento = masa * velocidadInput;

      // Actualizar panel info
      document.getElementById('info-radio').textContent = `Radio del cráter: ${(radioCrater / 1000).toFixed(1)} km`;
      document.getElementById('info-volumen').textContent = `Masa: ${masa.toExponential(2)} kg`;
      document.getElementById('info-momento').textContent = `Momento: ${momento.toExponential(2)} kg·m/s`;
      document.getElementById('info-sismo').textContent = `Alcance sísmico: ${(alcanceSismico / 1000).toFixed(1)} km`;

      // explosion gif
      const explosionIcon = L.icon({
        iconUrl: 'explosion-12681_256.gif', 
        iconSize: [100, 100],
        iconAnchor: [50, 50]
      });
      const explosion = L.marker(fin, { icon: explosionIcon }).addTo(map);
      setTimeout(() => map.removeLayer(explosion), 2500);
    }

    i++;
  }, duracion / pasos);
}

// === PANEL DE INFORMACIÓN ===
var infoControl = L.control({ position: 'topleft' });

infoControl.onAdd = function (map) {
  var div = L.DomUtil.create('div', 'leaflet-bar leaflet-control custom-info-control');

  var boton = L.DomUtil.create('a', 'info-btn', div);
  boton.innerHTML = 'ℹ️';
  boton.href = '#';
  boton.title = 'Información del impacto';

  var panel = L.DomUtil.create('div', 'info-panel', div);
  panel.style.display = 'none';
  panel.innerHTML = `
    <h4>Datos del Impacto</h4>
    <p id="info-radio">Radio del cráter: -- km</p>
    <p id="info-volumen">Masa del meteorito: --</p>
    <p id="info-momento">Momento: --</p>
    <p id="info-sismo">Alcance sísmico: -- km</p>
  `;

  boton.onclick = function (e) {
    e.preventDefault();
    panel.style.display = (panel.style.display === 'none') ? 'block' : 'none';
  };

  L.DomEvent.disableClickPropagation(div);
  return div;
};

infoControl.addTo(map);

// === BOTÓN SIMULAR ===
document.getElementById('enviar').addEventListener('click', async () => {
  const lugar = document.getElementById('lugar').value;
  const diametro = parseFloat(document.getElementById('diametro').value);
  const velocidad = parseFloat(document.getElementById('velocidad').value);

  if (!lugar || isNaN(diametro) || isNaN(velocidad)) {
    alert('Por favor ingresa lugar, diámetro y velocidad válidos');
    return;
  }

  const coords = await buscarLugar(lugar);
  if (!coords) return;

  const duracion = Math.max(3000, 30000 / velocidad);
  animarMeteorito(china, coords, duracion, diametro, velocidad);
  map.setView(coords, 3);
});

//Densidad = 3000 km/m3
