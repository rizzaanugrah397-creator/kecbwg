const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=n=>new Promise((ok,no)=>{if(window['json_'+n])return ok();const s=document.createElement('script');s.src='layers/'+n+'.js';s.onload=ok;s.onerror=no;document.head.append(s)});
const read=n=>new ol.format.GeoJSON().readFeatures(window['json_'+n],{featureProjection:'EPSG:3857'});
const KAT={pendidikan:['Pendidikan','#2563eb'],kesehatan:['Kesehatan','#dc2626'],pemerintahan:['Pemerintahan','#7c3aed'],TempatIbadah:['Tempat ibadah','#15805f'],ekonomi:['Ekonomi','#d97706'],kuliner:['Kuliner','#be185d'],perusahaan:['Perusahaan','#475569'],usahadanjasa:['Usaha dan jasa','#0891b2'],fasilitas:['Fasilitas umum','#65a30d']};
const GRUP=[['Administrasi',[['Batas kecamatan',/^Kecamatan/,'#0d3b2e',1],['Batas desa',/^(Desa|Watuurip_)/,'#15805f',1],['Batas RW',/^Rw_/,'#7c3aed'],['Batas RT',/^RtRw/,'#c084fc']]],
['Infrastruktur',[['Jalan provinsi',/^JalanProvinsi/,'#dc2626',1],['Jalan desa (QGIS)',/^JalanDesa_/,'#b45309',1],['Jalan per desa',/^JalanDesa[A-Z]/,'#9ca3af'],['Jalan RW',/^JalanRw/,'#ea580c'],['Jalan RT',/^JalanRt/,'#f59e0b'],['Sungai',/^Sungai/,'#2563eb',1]]],
['Bangunan',[['Bangunan (data besar)',/^Bangunan/,'#78716c']]]];
const map=new ol.Map({target:'map',layers:[new ol.layer.Tile({source:new ol.source.OSM()})],view:new ol.View({center:ol.proj.fromLonLat([109.64,-7.41]),zoom:13}),controls:ol.control.defaults.defaults?ol.control.defaults.defaults().extend([new ol.control.FullScreen(),new ol.control.ScaleLine()]):ol.control.defaults().extend([new ol.control.FullScreen(),new ol.control.ScaleLine()])});
let desa=[],poi=[],shown=[];
const src=new ol.source.Vector(),cluster=new ol.source.Cluster({distance:36,source:src});
const pts=new ol.layer.Vector({source:cluster,zIndex:20,style:f=>{const a=f.get('features'),p=a.length>1?null:a[0].get('p');return new ol.style.Style({image:new ol.style.Circle({radius:p?8:13,fill:new ol.style.Fill({color:p?KAT[p.k][1]:'#0d3b2e'}),stroke:new ol.style.Stroke({color:'#fff',width:2})}),text:new ol.style.Text({text:p?KAT[p.k][0][0]:String(a.length),fill:new ol.style.Fill({color:'#fff'})})})}});
map.addLayer(pts);
function layer(files,color){const s=new ol.source.Vector(),l=new ol.layer.Vector({source:s,style:new ol.style.Style({stroke:new ol.style.Stroke({color,width:2}),fill:new ol.style.Fill({color:color+'12'})})});let done;
l.isi=()=>done||=Promise.all(files.map(n=>load(n).then(()=>s.addFeatures(read(n))))).catch(()=>{done=null;alert('Sebagian lapisan gagal dimuat. Coba centang ulang.')});map.addLayer(l);return l}
function lapisan(){const box=$('#lapisan');const add=(teks,warna,on,fn)=>{const e=document.createElement('label');e.innerHTML=`<input type="checkbox" ${on?'checked':''}> <b style="color:${warna}">■</b> ${teks}`;e.firstChild.onchange=x=>fn(x.target.checked);box.append(e)};
GRUP.forEach(([g,ls],i)=>{box.insertAdjacentHTML('beforeend','<h4>'+g+'</h4>');ls.forEach(([t,re,c,on])=>{const l=layer(MANIFEST.filter(n=>re.test(n)),c);l.setZIndex(3-i);l.setVisible(!!on);if(on)l.isi();add(t,c,on,v=>{l.setVisible(v);if(v)l.isi()})})});
box.insertAdjacentHTML('beforeend','<h4>Titik lokasi</h4>');Object.entries(KAT).forEach(([k,[t,c]])=>add(t,c,1,v=>{KAT[k][2]=!v;saring()}))}
const kategori=n=>Object.keys(KAT).find(k=>n.includes(k));
const cariDesa=c=>desa.find(d=>d.g.intersectsCoordinate(c))?.n||'Di luar batas desa';
const gmaps=p=>`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
const rinci=p=>`<h4>${esc(p.n)}</h4><div>${KAT[p.k][0]} (${esc(p.j)}), ${esc(p.d)}</div><div>${esc(p.a)}</div><div>${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}</div><div>Status: ${esc(p.s)}</div><div>Sumber: ${p.u?`<a href="${p.u}" target="_blank" rel="noopener">tautan publik</a>`:'data QGIS2Web asli'}</div><a href="${gmaps(p)}" target="_blank" rel="noopener">Navigasi Google Maps</a>`;
function lihat(p){map.getView().animate({center:ol.proj.fromLonLat([p.lon,p.lat]),zoom:18});$('#info').innerHTML=rinci(p);$('#map').scrollIntoView({block:'center'})}
function saring(){const q=$('#cari').value.toLowerCase(),d=$('#fd').value,k=$('#fk').value;
shown=poi.filter(p=>!KAT[p.k][2]&&(!d||p.d===d)&&(!k||p.k===k)&&p.n.toLowerCase().includes(q));
src.clear();src.addFeatures(shown.map(p=>new ol.Feature({geometry:new ol.geom.Point(ol.proj.fromLonLat([p.lon,p.lat])),p})));
$('#judul').textContent=`Direktori wilayah: ${shown.length} lokasi`;
$('#dir').innerHTML=shown.map((p,i)=>`<article><h4>${esc(p.n)}</h4><div>${KAT[p.k][0]}, ${esc(p.d)}</div><small>${esc(p.a)}. ${esc(p.s)}.</small><div><button class="btn" data-i="${i}">Lihat di peta</button> <a href="${gmaps(p)}" target="_blank" rel="noopener">Navigasi</a></div></article>`).join('')||'<p class="kosong">Belum ada lokasi terdata untuk pilihan ini.</p>'}
function pilihDesa(n){const d=desa.find(x=>x.n===n);$('#fd').value=n;saring();if(d){map.getView().fit(d.g,{padding:[30,30,30,30]});$('#info').innerHTML=`<h4>Desa ${esc(n)}</h4><div>Penduduk: ${d.p.toLocaleString('id')}</div><div>Luas: ${d.l.toLocaleString('id')} ha</div><div>Lokasi terdata: ${shown.length}</div>`;$('#peta').scrollIntoView()}}
async function mulai(){lapisan();
const dn=MANIFEST.filter(n=>/^(Desa|Watuurip_)/.test(n)),pn=MANIFEST.filter(n=>/^(point|Tempat)/.test(n)&&!n.includes('pribadi'));
await Promise.all([...dn,...pn].map(load));
desa=dn.map(n=>{const f=read(n)[0],a=f.getProperties();return{n:a.kel_desa,g:f.getGeometry(),p:+(a.jml_penddk||a.jml_pnddk||a.Jml_pndduk||0),l:+(a.luas_ha||a.laus_ha||a.luas||0),kode:a.kode_kd}}).sort((a,b)=>a.kode.localeCompare(b.kode));
const tambah=(n,j,lat,lon,a,k,u,s)=>poi.push({n:n.trim(),j,lat,lon,a:a||'',k,u,s,d:cariDesa(ol.proj.fromLonLat([lon,lat]))});
pn.forEach(n=>window['json_'+n].features.forEach(f=>{const a=f.properties,[x,y]=f.geometry.coordinates;tambah(a.NamaTempat||a.Namatempat,a.Jenis,y,x,a.Alamat,kategori(n),'','Data asli, belum dicek ulang')}));
const kunci=s=>s.toLowerCase().replace(/negeri| n |[^a-z0-9]/g,'');
TAMBAHAN.filter(t=>!poi.some(p=>kunci(p.n)===kunci(t[0]))).forEach(([n,j,lat,lon,a,u,s])=>tambah(n,j,lat,lon,a,'pendidikan',u,s));
const jumlah=n=>poi.filter(p=>p.d===n).length,total=k=>desa.reduce((s,d)=>s+d[k],0).toLocaleString('id',{maximumFractionDigits:0});
$('#stat').innerHTML=[['Desa',desa.length],['Penduduk',total('p')],['Luas (ha)',total('l')],['Lokasi terdata',poi.length]].map(([t,v])=>`<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
$('#desa').innerHTML=desa.map(d=>`<article><h4>${d.n}</h4><small>${d.p.toLocaleString('id')} jiwa, ${d.l.toLocaleString('id')} ha<br>${jumlah(d.n)} lokasi terdata</small><br><button class="btn" data-d="${d.n}">Lihat desa</button></article>`).join('');
$('#fd').innerHTML='<option value="">Semua desa</option>'+desa.map(d=>`<option>${d.n}</option>`).join('');
$('#fk').innerHTML='<option value="">Semua kategori</option>'+Object.entries(KAT).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
['#cari','#fd','#fk'].forEach(s=>$(s).oninput=saring);$('#fd').onchange=e=>e.target.value&&pilihDesa(e.target.value);
$('#cari').onkeydown=e=>{if(e.key==='Enter'&&shown[0])lihat(shown[0])};
document.onclick=e=>{const{i,d}=e.target.dataset;if(i)lihat(shown[i]);if(d)pilihDesa(d)};
$('#mode').onclick=e=>e.target.textContent=$('#dir').classList.toggle('daftar')?'Tampilan kartu':'Tampilan daftar';
map.on('click',e=>{let hit;map.forEachFeatureAtPixel(e.pixel,f=>{hit=f;return true});if(!hit)return;const a=hit.get('features');
if(a){if(a.length>1)map.getView().animate({center:e.coordinate,zoom:map.getView().getZoom()+2});else $('#info').innerHTML=rinci(a[0].get('p'))}
else $('#info').innerHTML=Object.entries(hit.getProperties()).filter(([k,v])=>k!=='geometry'&&v!=null&&typeof v!=='object').slice(0,8).map(([k,v])=>`<div><b>${esc(k)}</b>: ${esc(v)}</div>`).join('')});
map.getView().fit(ol.extent.boundingExtent(desa.flatMap(d=>{const x=d.g.getExtent();return[[x[0],x[1]],[x[2],x[3]]]})),{padding:[20,20,20,20]});saring();
console.log(desa.map(d=>d.n+':'+jumlah(d.n)).join(' '))}
mulai().catch(e=>{console.error(e);$('#dir').textContent='Data gagal dimuat. Muat ulang halaman.'});
