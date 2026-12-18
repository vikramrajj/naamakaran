const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]));
const fold = (value) => String(value).normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();
const regionNames = {north:"North India",west:"West India",south:"South India",east:"East India",central:"Central India",northeast:"Northeast India"};
const map = L.map("map", { zoomControl: false, scrollWheelZoom: false, minZoom: 3, maxZoom: 11 });
L.control.zoom({position:"topright"}).addTo(map);
L.geoJSON(INDIA_STATES, {
  style: feature => ({
    color: "#b8cdc1", weight: .8, opacity: 1,
    fillColor: ["#f3f1e6", "#e9efe4", "#f5f0e7", "#e6eee9"][feature.properties.name.length % 4],
    fillOpacity: 1
  }),
  onEachFeature: (feature, layer) => layer.bindTooltip(feature.properties.name, {sticky:true, className:"state-tooltip"})
}).addTo(map);
const indiaBounds = L.latLngBounds([[6.4, 67.5],[36.8, 97.5]]);
map.setMaxBounds(indiaBounds.pad(.5));
map.fitBounds(indiaBounds, {padding:[12,12],maxZoom:5});

const markerLayer = L.markerClusterGroup({
  showCoverageOnHover:false,
  maxClusterRadius:31,
  disableClusteringAtZoom:6,
  spiderfyOnMaxZoom:true,
  iconCreateFunction: cluster => L.divIcon({
    html:`<span>${cluster.getChildCount()}</span>`,
    className:"city-cluster",
    iconSize:[35,35],
    iconAnchor:[17,17]
  })
}).addTo(map);
const markers = new Map();
let currentId = null;
let filtered = CITIES;
const markerIcon = (selected = false) => L.divIcon({className:`city-marker${selected ? " selected" : ""}`,html:'<span class="marker-inner"></span>',iconSize:[21,21],iconAnchor:[10,10]});
CITIES.forEach(city => {
  const marker = L.marker([city.lat,city.lng],{icon:markerIcon(),title:city.name,keyboard:true});
  markerLayer.addLayer(marker);
  marker.on("click",()=>selectCity(city.id,false,true));
  markers.set(city.id,marker);
});

function popupHTML(city){
  const chain = city.timeline.map(item=>escapeHTML(item.name)).join(" → ");
  return `<div class="map-popover"><small>${escapeHTML(city.state)}</small><strong>${escapeHTML(city.name)}</strong><p>${escapeHTML(regionNames[city.region])}</p><div class="name-chain">${chain}</div></div>`;
}

function renderStory(city){
  const sourceLinks = city.sources.map(item => typeof item==="string" ? SOURCES[item] : item).filter(Boolean).map(source=>`<a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.label)} ↗</a>`).join("");
  const timeline = city.timeline.map(item => `<div class="timeline-item"><div class="timeline-era">${escapeHTML(item.era)}</div><div class="timeline-name">${escapeHTML(item.name)}${item.tag ? `<span class="timeline-tag">${escapeHTML(item.tag)}</span>` : ""}</div><p class="timeline-note">${escapeHTML(item.note)}</p></div>`).join("");
  const phonetics = city.phonetics ? `<div class="sound-box"><div class="sound-symbol">◌</div><div><strong>THE LANGUAGE TRAIL</strong><p>${escapeHTML(city.phonetics)}</p></div></div>` : "";
  $("#storyContent").innerHTML = `<div class="story-inner"><div class="story-kicker">${escapeHTML(regionNames[city.region])} · ${escapeHTML(city.state)}</div><div class="story-title-row"><h2 class="story-title">${escapeHTML(city.name)}</h2><button class="share-button" id="shareCity" title="Copy link to this city" aria-label="Copy link to ${escapeHTML(city.name)}">↗</button></div><p class="story-subtitle">A place, through its names</p><p class="story-summary">${escapeHTML(city.summary)}</p>${phonetics}<div class="section-label">NAME JOURNEY</div><div class="timeline">${timeline}</div><div class="why-box"><strong>Why the name changed</strong><p>${escapeHTML(city.why)}</p></div><div class="section-label">SOURCES & FURTHER READING</div><div class="source-list">${sourceLinks}</div></div>`;
  $("#shareCity").addEventListener("click", async () => {
    const url = new URL(location.href); url.hash = city.id;
    try { await navigator.clipboard.writeText(url.toString()); $("#shareCity").textContent="✓"; setTimeout(()=>{$("#shareCity").textContent="↗"},1600); }
    catch { location.hash=city.id; }
  });
  $("#storyContent").scrollTop = 0;
}

function selectCity(id, pan = false, openPopup = true, updateURL = true){
  const city = CITIES.find(item=>item.id===id); if(!city) return;
  if(currentId && markers.has(currentId)) markers.get(currentId).setIcon(markerIcon());
  currentId = id;
  const marker = markers.get(id); marker.setIcon(markerIcon(true));
  marker.bindPopup(popupHTML(city),{offset:[0,-3],closeButton:false});
  if(openPopup) marker.openPopup();
  renderStory(city);
  if(pan) map.flyTo([city.lat,city.lng],Math.max(map.getZoom(),6),{duration:.65});
  if(updateURL && location.hash.slice(1)!==id) history.replaceState(null,"",`#${id}`);
}

function resultsHTML(items){
  return `<div class="story-empty"><div class="empty-symbol"></div><h2>${items.length ? "Find your place" : "No cities found"}</h2><p>${items.length ? `${items.length} ${items.length===1?"story":"stories"} match your search. Select one to open its timeline.` : "Try another city, earlier name, or region."}</p>${items.length ? `<ul class="city-list">${items.map(city=>`<li><button data-city="${escapeHTML(city.id)}"><strong>${escapeHTML(city.name)}</strong><span>${escapeHTML(city.timeline[0].name)} · ${escapeHTML(city.state)}</span></button></li>`).join("")}</ul>` : ""}</div>`;
}

function showResults(items){
  $("#storyContent").innerHTML=resultsHTML(items);
  $("#storyContent").scrollTop=0;
  $("#storyContent").querySelectorAll("[data-city]").forEach(button=>button.addEventListener("click",()=>{
    $("#searchInput").value="";
    $("#regionFilter").value="all";
    $("#kindFilter").value="all";
    applyFilters();
    selectCity(button.dataset.city,true,false);
  }));
}

function applyFilters(){
  const query = fold($("#searchInput").value.trim());
  const region = $("#regionFilter").value;
  const kind = $("#kindFilter").value;
  filtered = CITIES.filter(city => (region==="all"||city.region===region) && (kind==="all"||city.kind===kind) && (!query || fold([city.name,city.state,city.summary,city.why,city.phonetics,...city.timeline.map(t=>t.name)].join(" ")).includes(query)));
  const visible = new Set(filtered.map(city=>city.id));
  CITIES.forEach(city=>{const marker=markers.get(city.id); if(visible.has(city.id)){if(!markerLayer.hasLayer(marker))markerLayer.addLayer(marker)}else if(markerLayer.hasLayer(marker))markerLayer.removeLayer(marker)});
  $("#visibleCount").textContent=filtered.length;
  if(query || region!=="all" || kind!=="all"){
    showResults(filtered);
  } else if(currentId) renderStory(CITIES.find(city=>city.id===currentId));
}

$("#searchInput").addEventListener("input",applyFilters);
$("#regionFilter").addEventListener("change",applyFilters);
$("#kindFilter").addEventListener("change",applyFilters);
$("#browseAll").addEventListener("click",()=>showResults([...CITIES].sort((a,b)=>a.name.localeCompare(b.name))));
$("#resetMap").addEventListener("click",()=>{map.flyToBounds(indiaBounds,{padding:[12,12],maxZoom:5,duration:.6});map.closePopup();});
document.addEventListener("keydown",e=>{if(e.key==="/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();$("#searchInput").focus()}if(e.key==="Escape" && document.activeElement===$("#searchInput")){$("#searchInput").value="";applyFilters();$("#searchInput").blur()}});
$("#aboutButton").addEventListener("click",()=>$("#aboutDialog").showModal());
$("#closeAbout").addEventListener("click",()=>$("#aboutDialog").close());
$("#dialogExplore").addEventListener("click",()=>$("#aboutDialog").close());
$("#aboutDialog").addEventListener("click",e=>{if(e.target===$("#aboutDialog"))e.target.close()});
$("#cityCount").textContent=CITIES.length;
$("#featured").innerHTML=["delhi","mumbai","kolkata","bengaluru","prayagraj"].map(id=>{const city=CITIES.find(item=>item.id===id);return `<button data-featured="${id}">${escapeHTML(city.name)} <span>↗</span></button>`}).join("");
$("#featured").querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{selectCity(button.dataset.featured,true,false);$("#explore").scrollIntoView({behavior:"smooth"})}));
applyFilters();
const initialCity = CITIES.find(city=>city.id===location.hash.slice(1));
selectCity(initialCity?.id||"mumbai",false,false,Boolean(initialCity));
window.addEventListener("hashchange",()=>{const id=location.hash.slice(1);if(CITIES.some(city=>city.id===id))selectCity(id,true,false)});
setTimeout(()=>map.invalidateSize(),100);
