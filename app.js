(() => {
  const { createClient } = supabase;
  const db = createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const $ = (id) => document.getElementById(id);
  const BUCKET = "memory-photos";
  const VIDEO_BUCKET = "memory-videos";
  let currentUser = null;
async function sendLolaLoginAlert() {
  if (!currentUser) return;

  try {
    const { error } = await db.functions.invoke("lola-login-alert");

    if (error) {
      console.error("Login alert failed:", error);
    }
  } catch (err) {
    console.error("Login alert failed:", err);
  }
}
  function showError(message) { $("loginError").textContent = message; }
  async function loadLoveLetter() {
  const section = $("loveLetterSection");
  const messageEl = $("loveLetterMessage");

  const { data, error } = await db
    .from("site_content")
    .select("content_key,content_value")
    .in("content_key", ["love_letter_enabled", "love_letter_message"]);

  if (error) {
    console.error("Love letter settings error:", error);
    return;
  }

  const settings = Object.fromEntries(
    (data || []).map(item => [item.content_key, item.content_value])
  );

  if (settings.love_letter_enabled !== "true") {
    section.classList.add("hidden");
    return;
  }

  messageEl.textContent = settings.love_letter_message || "كل لحظة معاكي بتخلّي حياتي أجمل يا لولا ❤️";
  section.classList.remove("hidden");
section.classList.add("letter-gate");
document.body.style.overflow = "hidden";
}

function setupLoveLetter() {
  const section = $("loveLetterSection");
  const openBtn = $("openLoveLetter");
  const letter = $("loveLetterContent");
  const closeBtn = $("closeLoveLetter");
  const navBtn = $("navLoveLetter");

  function openLetter() {
    section.classList.remove("hidden", "letter-minimized");
    section.classList.add("letter-gate");
    document.body.style.overflow = "hidden";

    letter.classList.remove("hidden");
    openBtn.classList.add("hidden");
  }

  function closeLetter() {
    letter.classList.add("hidden");
    openBtn.classList.remove("hidden");

    section.classList.remove("letter-gate");
    section.classList.add("hidden");

    document.body.style.overflow = "";
    navBtn.classList.remove("hidden");
  }

  openBtn.addEventListener("click", openLetter);
  navBtn.addEventListener("click", openLetter);
  closeBtn.addEventListener("click", closeLetter);
}

 

  // New Year 2027 continuation and temporary holiday experience.
  const NY_OPENING_KEY = "new_year_2027_photo_ids";
  const NY_TREE_KEY = "new_year_2027_tree_photo_ids";
  const NY_SEEN_KEY = "lola_new_year_2027_story_v2";
  const NY_MEMORY_CAPTIONS = ["بحبك ❤️","بموت فيكي ❤️","ربنا يخليكي ليا يا حبيبتي ❤️","انتي عمري ❤️","أغلى حاجة عندي ❤️","حياتي كلها ❤️"];
  let nyTreePhotosCache = [];

  async function fetchNewYearPhotoSets() {
    // Read the two fixed selections first. Do not download every photo in every
    // album just to find these sixteen IDs.
    const { data: rows, error: rowsError } = await db.from("site_content")
      .select("content_key,content_value")
      .in("content_key", [NY_OPENING_KEY, NY_TREE_KEY]);
    if (rowsError) throw rowsError;
    const settings = Object.fromEntries((rows || []).map(row => [row.content_key, row.content_value]));
    const parseIds = value => {
      try {
        const parsed = JSON.parse(value || "[]");
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch (_) { return []; }
    };
    const openingIds = parseIds(settings[NY_OPENING_KEY]);
    const treeIds = parseIds(settings[NY_TREE_KEY]);
    if (openingIds.length !== 10 || new Set(openingIds).size !== 10) {
      throw new Error("اختيارات الصور العشرة مش محفوظة بشكل صحيح. راجع تثبيتها من الأدمن.");
    }
    if (treeIds.length !== 6 || new Set(treeIds).size !== 6 ||
        treeIds.some(id => openingIds.includes(id))) {
      throw new Error("اختيارات صور الشجرة الستة مش محفوظة بشكل صحيح. راجع تثبيتها من الأدمن.");
    }

    const selectedIds = [...openingIds, ...treeIds];
    const [{ data: photos, error: photosError }, { data: albums, error: albumsError }] = await Promise.all([
      db.from("album_photos").select("id,album_id,storage_path").in("id", selectedIds),
      db.from("albums").select("id,title")
    ]);
    if (photosError) throw photosError;
    if (albumsError) throw albumsError;

    const albumTitles = new Map((albums || []).map(album => [
      String(album.id), (album.title || "Our memories").trim()
    ]));
    const byId = new Map((photos || [])
      .filter(photo => photo.id && photo.storage_path &&
        albumTitles.has(String(photo.album_id)) &&
        albumTitles.get(String(photo.album_id)).toLowerCase() !== "first day")
      .map(photo => [String(photo.id), {
        id: String(photo.id),
        path: photo.storage_path,
        albumTitle: albumTitles.get(String(photo.album_id)) || "Our memories"
      }]));

    const opening = openingIds.map(id => byId.get(id)).filter(Boolean);
    const tree = treeIds.map(id => byId.get(id)).filter(Boolean);
    if (opening.length !== 10) {
      throw new Error("مش قادرين نلاقي كل الصور العشرة المثبتة. راجع الألبومات من الأدمن.");
    }
    if (tree.length !== 6) {
      throw new Error("مش قادرين نلاقي كل صور الشجرة الستة المثبتة. راجع الألبومات من الأدمن.");
    }
    return { opening, tree };
  }

  async function signedPhotoSet(photos) {
    const paths = photos.map(photo => photo.path);
    console.info("[New Year] Requesting signed URLs:", paths.length, "photos");
    const request = db.storage.from(BUCKET).createSignedUrls(paths, 3600);
    const timeout = new Promise((_, reject) => window.setTimeout(
      () => reject(new Error("تجهيز روابط الصور استغرق وقت طويل. جرّب تحديث الصفحة.")), 20000
    ));
    const { data, error } = await Promise.race([request, timeout]);
    if(error) throw error;
    const urls = new Map((data || []).filter(row => row.signedUrl).map(row => [row.path, row.signedUrl]));
    const signed = photos.filter(photo => urls.has(photo.path)).map(photo => ({ ...photo, url: urls.get(photo.path) }));
    console.info("[New Year] Signed image URLs ready:", signed.length, "/", photos.length);
    if(signed.length !== photos.length) {
      console.error("[New Year] Missing signed URLs:", paths.filter(path => !urls.has(path)));
      throw new Error("في صور مش متاحة في التخزين. راجع الصور المثبتة من الأدمن.");
    }
    return signed;
  }

  // Keep preload images attached to the document while Safari downloads them.
  // Reuse the exact loaded image elements later so the story never waits for a
  // second image request when the photos are displayed.
  async function preloadPhotoImages(photos) {
    const holder=document.createElement("div");
    holder.setAttribute("aria-hidden","true");
    holder.style.cssText="position:fixed;left:-10000px;top:0;width:2px;height:2px;overflow:hidden;opacity:0;pointer-events:none;z-index:-1;";
    document.body.appendChild(holder);
    const preloadOne=photo=>new Promise((resolve,reject)=>{
      let attempt=0;
      const run=()=>{
        attempt++;
        const image=document.createElement("img");
        let settled=false;
        const timeout=window.setTimeout(()=>{
          if(settled)return;
          settled=true;
          reject(new Error("انتهت مهلة تحميل صورة من الذكريات."));
        },45000);
        const finish=error=>{
          if(settled)return;
          settled=true;
          window.clearTimeout(timeout);
          if(error){
            if(attempt<2){
              run();
              return;
            }
            reject(new Error("تعذر تحميل صورة من الذكريات بعد محاولتين."));
            return;
          }
          photo.preloadedImage=image;
          resolve(photo);
        };
        image.alt="";
        image.decoding="async";
        image.loading="eager";
        image.onload=()=>finish(image.naturalWidth>0?null:new Error("Invalid image"));
        image.onerror=()=>finish(new Error("Image request failed"));
        holder.appendChild(image);
        image.src=photo.url;
        if(image.complete&&image.naturalWidth>0)finish();
      };
      run();
    });
    try {
      // Safari on iPhone can fail when many full-resolution photos are decoded
      // simultaneously. Keep only two downloads active, and finish this set
      // completely before the next set is allowed to start.
      for(let index=0;index<photos.length;index+=2){
        await Promise.all(photos.slice(index,index+2).map(preloadOne));
      }
      return photos;
    } finally {
      holder.remove();
    }
  }
  function makeTreeOrnaments(photos, className, interactive=false) {
    const holder=$(className);
    if(!holder) return;
    holder.innerHTML="";
    const positions=[
      {x:50,y:18,angle:-3},{x:29,y:37,angle:4},{x:70,y:38,angle:-4},
      {x:20,y:59,angle:3},{x:80,y:59,angle:-3},{x:50,y:75,angle:2}
    ];
    const scene=holder.closest(".ny-real-tree-wrap");
    const gift=scene?.querySelector(".ny-photo-gift");
    if(gift) {
      gift.classList.remove("is-open");
      gift.dataset.nextPhoto="0";
      gift.disabled=!interactive;
      gift.hidden=false;
    }
    photos.slice(0,6).forEach((photo,index)=>{
      const ornament=document.createElement("div");
      ornament.className=interactive ? "tree-photo-ornament tree-photo-pending" : "tree-photo-ornament is-flying";
      ornament.style.setProperty("--tree-x",positions[index].x+"%");
      ornament.style.setProperty("--tree-y",positions[index].y+"%");
      ornament.style.setProperty("--tree-angle",positions[index].angle+"deg");
      ornament.style.setProperty("--tree-delay",interactive?"0s":(index*.22)+"s");
      const image=photo.preloadedImage
        ? photo.preloadedImage.cloneNode(false)
        : document.createElement("img");
      image.alt="Our memory";
      image.loading="eager";
      image.decoding="async";
      if(!photo.preloadedImage)image.src=photo.url;
      ornament.appendChild(image);
      holder.appendChild(ornament);
    });
  }

  async function renderMemoryCards(photos, trackId, progressId, captions) {
    const track=$(trackId);
    if(!track)return 0;
    track.innerHTML='<p class="ny-photo-loading" dir="rtl">بنجهز ذكرياتنا ❤️</p>';
    const signed=photos.every(photo=>photo.url) ? photos : await signedPhotoSet(photos);
    track.innerHTML="";
    signed.forEach((photo,index)=>{
      const card=document.createElement("article");
      card.className=captions ? "ny-polaroid ny-six-memory-card" : "ny-polaroid";
      const frame=document.createElement("div");
      frame.className="ny-polaroid-image";
      const image=photo.preloadedImage
        ? photo.preloadedImage.cloneNode(false)
        : document.createElement("img");
      image.alt="A memory from "+photo.albumTitle;
      image.loading="eager";
      image.decoding="async";
      if(!photo.preloadedImage)image.src=photo.url;
      frame.appendChild(image);
      const caption=document.createElement("div");
      caption.className="ny-polaroid-caption";
      caption.textContent=photo.storyCaption || (captions ? captions[index] : "♡");
      card.append(frame,caption);
      track.appendChild(card);
    });
    const progress=$(progressId);
    if(progress)progress.textContent=signed.length+" ذكريات من حكايتنا ❤️";
    return signed.length;
  }

  async function loadOpeningMemories(opening) {
    const rail=$("newYearPhotoRail");
    if(rail)rail.scrollLeft=0;
    return renderMemoryCards(opening.slice(0,10),"newYearPhotoTrack","newYearPhotoProgress",null);
  }

  async function loadCaptionedMemories(treePhotos) {
    const rail=$("nySixPhotoRail");
    if(rail){rail.scrollTop=0;rail.scrollLeft=0;}
    // Attach the caption to its selected photo before signing URLs. If a storage URL
    // fails, the remaining photos keep their own captions instead of shifting by index.
    const captionedPhotos=treePhotos.slice(0,6).map((photo,index)=>({
      ...photo,
      storyCaption:NY_MEMORY_CAPTIONS[index]
    }));
    return renderMemoryCards(captionedPhotos,"nySixPhotoTrack","nySixPhotoProgress",NY_MEMORY_CAPTIONS);
  }

  function updateNewYearTogetherCounter() {
    const start=new Date(2025,11,31,0,0,0).getTime();
    let seconds=Math.max(0,Math.floor((Date.now()-start)/1000));
    const days=Math.floor(seconds/86400); seconds%=86400;
    const hours=Math.floor(seconds/3600); seconds%=3600;
    const minutes=Math.floor(seconds/60); seconds%=60;
    if($("nyDays")) $("nyDays").textContent=days.toLocaleString("en-US");
    if($("nyHours")) $("nyHours").textContent=String(hours).padStart(2,"0");
    if($("nyMinutes")) $("nyMinutes").textContent=String(minutes).padStart(2,"0");
    if($("nySeconds")) $("nySeconds").textContent=String(seconds).padStart(2,"0");
  }

  function startRealisticFireworks(container) {
    if (!container || container.dataset.realFireworksReady === "yes") return;
    container.dataset.realFireworksReady = "yes";

    const canvas = document.createElement("canvas");
    canvas.className = "holiday-fireworks-canvas";
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) return;

    let width = 0, height = 0, frame = 0, lastLaunch = 0;
    let nextLaunch = 500;
    let lastTime = 0;
    const rockets = [];
    const particles = [];
    const colors = [
      { core: "#fff6d8", glow: "#ffd477", tail: "#f6d28a" },
      { core: "#fff0f7", glow: "#ed8db5", tail: "#e3a0bb" },
      { core: "#e5fff2", glow: "#80e0b2", tail: "#b8f0d0" },
      { core: "#f4efff", glow: "#a99aff", tail: "#c6b8ff" }
    ];

    function resize() {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    function launchRocket(now) {
      const fromLeft = Math.random() < 0.5;
      const targetX = width * (0.38 + Math.random() * 0.24);
      const targetY = height * (0.2 + Math.random() * 0.43);
      const startX = fromLeft ? -12 : width + 12;
      const startY = height * (0.48 + Math.random() * 0.36);
      const color = colors[Math.floor(Math.random() * colors.length)];
      rockets.push({
        x: startX, y: startY, sx: startX, sy: startY, px: startX, py: startY,
        tx: targetX, ty: targetY, born: now,
        duration: 850 + Math.random() * 420,
        color, fromLeft,
        trail: []
      });
    }

    function burst(x, y, color) {
      const count = 105 + Math.floor(Math.random() * 55);
      const base = 2.2 + Math.random() * 2.4;
      const spin = Math.random() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const azimuth = (i / count) * Math.PI * 2 + spin + (Math.random() - .5) * .12;
        const elevation = (Math.random() - .5) * Math.PI;
        const speed = base * (.58 + Math.random() * .8);
        const planar = Math.cos(elevation) * speed;
        particles.push({
          x, y, z: 0,
          vx: Math.cos(azimuth) * planar,
          vy: Math.sin(elevation) * speed,
          vz: Math.sin(azimuth) * planar,
          age: 0,
          life: 950 + Math.random() * 1050,
          size: 1.15 + Math.random() * 2.05,
          color,
          twinkle: Math.random() * 8,
          drag: .982 + Math.random() * .012
        });
      }
      // A few slower golden embers add depth below the main shell.
      for (let i = 0; i < 24; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = .7 + Math.random() * 1.8;
        particles.push({
          x, y, z: 0,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - .5,
          vz: (Math.random() - .5) * 3,
          age: 0, life: 1500 + Math.random() * 900,
          size: .8 + Math.random() * 1.3,
          color: "#ffe4a1", twinkle: Math.random() * 5,
          drag: .989
        });
      }
    }

    function drawRocket(rocket) {
      const dx = rocket.x - rocket.px;
      const dy = rocket.y - rocket.py;
      const angle = Math.atan2(dy, dx);
      const tailLength = 34;
      const gradient = ctx.createLinearGradient(
        rocket.x, rocket.y,
        rocket.x - Math.cos(angle) * tailLength,
        rocket.y - Math.sin(angle) * tailLength
      );
      gradient.addColorStop(0, rocket.color.core);
      gradient.addColorStop(.22, rocket.color.glow);
      gradient.addColorStop(1, "transparent");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(rocket.x, rocket.y);
      ctx.lineTo(rocket.x - Math.cos(angle) * tailLength, rocket.y - Math.sin(angle) * tailLength);
      ctx.stroke();
      ctx.shadowBlur = 18;
      ctx.shadowColor = rocket.color.glow;
      ctx.fillStyle = rocket.color.core;
      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (let i = 0; i < 3; i++) {
        const spread = (Math.random() - .5) * 12;
        particles.push({
          x: rocket.x - Math.cos(angle) * (5 + Math.random() * 12) + spread,
          y: rocket.y - Math.sin(angle) * (5 + Math.random() * 12) + spread,
          z: 0, vx: (Math.random() - .5) * 1.5,
          vy: .5 + Math.random() * 1.7, vz: (Math.random() - .5) * 1.4,
          age: 0, life: 220 + Math.random() * 300,
          size: .7 + Math.random() * 1.2,
          color: rocket.color.tail, twinkle: 0, drag: .96
        });
      }
    }

    function drawParticle(p, now) {
      const perspective = 420 / (420 + p.z);
      const x = width / 2 + (p.x - width / 2) * perspective;
      const y = height / 2 + (p.y - height / 2) * perspective;
      const fade = Math.max(0, 1 - p.age / p.life);
      const flicker = .72 + Math.sin(now * .018 + p.twinkle) * .28;
      const radius = Math.max(.45, p.size * perspective * (0.7 + fade * .45));
      ctx.globalAlpha = fade * flicker;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 7 * perspective;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      if (p.age < 190 && radius > 1.2) {
        ctx.globalAlpha = fade * .35;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = .65;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - p.vx * 3 * perspective, y - p.vy * 3 * perspective);
        ctx.stroke();
      }
    }

    function animate(now) {
      if (!document.body.contains(container) || container.classList.contains("hidden")) {
        frame = requestAnimationFrame(animate);
        return;
      }
      const delta = Math.min(34, now - (lastTime || now));
      lastTime = now;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      if (now - lastLaunch > nextLaunch && rockets.length < 3) {
        launchRocket(now);
        lastLaunch = now;
        nextLaunch = 650 + Math.random() * 950;
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        const progress = Math.min(1, (now - r.born) / r.duration);
        const eased = 1 - Math.pow(1 - progress, 1.35);
        r.px = r.x; r.py = r.y;
        r.x = (r.fromLeft ? -12 : width + 12) + (r.tx - (r.fromLeft ? -12 : width + 12)) * eased;
        r.y = r.y + (r.ty - r.y) * Math.min(1, delta / 34 * .18);
        const expectedY = height * (0.48 + (r.born % 1000) / 1000 * .36);
        r.y = expectedY + (r.ty - expectedY) * eased;
        drawRocket(r);
        if (progress >= 1) {
          burst(r.x, r.y, r.color.glow);
          // Secondary inner flash gives the shell a bright, photographic pop.
          for (let k = 0; k < 18; k++) {
            const angle = Math.random() * Math.PI * 2;
            particles.push({
              x:r.x,y:r.y,z:0,vx:Math.cos(angle)*(.7+Math.random()),
              vy:Math.sin(angle)*(.7+Math.random()),vz:(Math.random()-.5)*2,
              age:0,life:250+Math.random()*220,size:2+Math.random()*2,
              color:"#fff9e8",twinkle:0,drag:.97
            });
          }
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += delta;
        if (p.age >= p.life) { particles.splice(i, 1); continue; }
        const step = delta / 16.67;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.z += p.vz * step;
        p.vx *= Math.pow(p.drag, step);
        p.vy = p.vy * Math.pow(p.drag, step) + .035 * step;
        p.vz *= Math.pow(p.drag, step);
        drawParticle(p, now);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
      } else {
        lastTime = 0;
        frame = requestAnimationFrame(animate);
      }
    });
  }

  async function setupNewYearSurprise(role) {
    const overlay=$("newYearSurprise");
    if(!overlay) return;
    const previewRequested=new URLSearchParams(location.search).get("ny-preview")==="1";
    const isAdminPreview=previewRequested&&role==="admin";
    const isLola=role==="viewer";
    const now=new Date();
    const startsAt=new Date(2027,0,1,0,0,0);
    const endsAt=new Date(2027,0,4,0,0,0);
    const holidayActive=(now>=startsAt&&now<endsAt)||isAdminPreview;
    if(holidayActive) {
      $("holidayTreeSection")?.classList.remove("hidden");
      $("holidayEffects")?.classList.remove("hidden");
      startRealisticFireworks($("holidayEffects"));
      document.body.classList.add("holiday-active");
      if(!isAdminPreview) {
        const remaining=endsAt.getTime()-Date.now();
        if(remaining>0) window.setTimeout(()=>{
          $("holidayTreeSection")?.classList.add("hidden");
          $("holidayEffects")?.classList.add("hidden");
          document.body.classList.remove("holiday-active");
        },remaining);
      }
    }
    let shouldShow=isAdminPreview;
    if(!shouldShow&&isLola) {
      let alreadySeen=false;
      try { alreadySeen=localStorage.getItem(NY_SEEN_KEY)==="yes"; } catch(error) { console.warn(error); }
      shouldShow=!alreadySeen&&now>=new Date(2026,11,31,23,55,0)&&now<endsAt;
    }
    // Share one album query and signed-URL set across all three story stages.
    let photoSetsPromise = null;
    let openingPhotosPromise = null;
    let openingPreloadPromise = null;
    let treePhotosPromise = null;
    const getPhotoSets = () => photoSetsPromise ||= fetchNewYearPhotoSets();
    const getOpeningPhotos = () => openingPhotosPromise ||= (async () => {
      const sets = await getPhotoSets();
      return signedPhotoSet(sets.opening);
    })();
    // Strict priority: all ten opening images must finish loading and decoding
    // before any of the six tree images are requested.
    const getOpeningPreload = () => openingPreloadPromise ||= getOpeningPhotos()
      .then(photos => preloadPhotoImages(photos));
    const getTreePhotos = () => treePhotosPromise ||= (async () => {
      if (shouldShow) await getOpeningPreload();
      const sets = await getPhotoSets();
      const photos = await signedPhotoSet(sets.tree);
      await preloadPhotoImages(photos);
      return photos;
    })();
    const showHolidayTree = photos => {
      nyTreePhotosCache = photos;
      if (holidayActive) makeTreeOrnaments(photos, "holidayTreePhotos");
    };

    if (shouldShow) {
      getOpeningPreload()
        .then(() => getTreePhotos())
        .then(showHolidayTree)
        .catch(error => console.error("New Year photo preloading error:", error));
    } else if (holidayActive) {
      getTreePhotos().then(showHolidayTree).catch(error => {
        console.error("Holiday tree photos could not load:", error);
      });
    }
    if(!shouldShow) return;

    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden","false");
    document.body.classList.add("new-year-open");
    if(isAdminPreview) overlay.querySelector(".new-year-preview-label")?.classList.remove("hidden");
    const stages=Array.from(overlay.querySelectorAll("[data-ny-stage]"));
    const setStage=name=>{
      stages.forEach(stage=>{
        const active=stage.dataset.nyStage===name;
        stage.hidden=!active;
        stage.classList.toggle("is-active",active);
      });
      overlay.scrollTo({top:0,behavior:"instant"});
    };
    let openingPhotos=[];
    let envelopeOpened=false;
    const closeSurprise=()=>{
      overlay.classList.add("hidden");
      overlay.setAttribute("aria-hidden","true");
      document.body.classList.remove("new-year-open");
      if(holidayActive) {
        const siteTree=$("holidayTreeSection");
        siteTree?.classList.remove("tree-arriving");
        void siteTree?.offsetWidth;
        siteTree?.classList.add("tree-arriving");
      }
      if(!isAdminPreview&&isLola) {
        try { localStorage.setItem(NY_SEEN_KEY,"yes"); } catch(error) { console.warn(error); }
      }
      if(holidayActive) window.setTimeout(()=>$("holidayTreeSection")?.scrollIntoView({behavior:"smooth",block:"center"}),180);
    };
    $("nyStartBtn")?.addEventListener("click",()=>setStage("letter"));
    $("nyEnvelopeBtn")?.addEventListener("click",()=>{
      if(envelopeOpened) return;
      envelopeOpened=true;
      $("nyEnvelopeBtn").classList.add("is-open");
      window.setTimeout(()=>{
        const letter=$("nyLetter");
        if(letter){letter.hidden=false;letter.classList.add("is-visible");}
      },780);
    });
    $("nyMemoriesBtn")?.addEventListener("click",async event=>{
      const button=event.currentTarget;
      if(button.disabled)return;
      button.disabled=true;
      button.textContent="بنجهز ذكرياتنا...";
      setStage("memories");
      try {
        // Wait for all ten images to be genuinely ready before showing the set.
        openingPhotos=await getOpeningPreload();
        await loadOpeningMemories(openingPhotos);
        // Only now begin downloading and decoding the six tree photos.
        getTreePhotos()
          .then(showHolidayTree)
          .catch(error => console.error("Tree photo preloading error:", error));
      } catch(error) {
        console.error("Opening memories error:",error, {
          message:error?.message,
          openingCount:openingPhotos.length,
          signedUrlCount:openingPhotos.filter(photo=>!!photo.url).length,
          preloadedCount:openingPhotos.filter(photo=>!!photo.preloadedImage?.naturalWidth).length
        });
        $("newYearPhotoTrack").innerHTML='<p class="ny-photo-loading" dir="rtl">حصلت مشكلة أثناء تجهيز الصور. اضغطي المحاولة مرة تانية ❤️</p>';
      } finally { button.disabled=false; button.textContent="إعادة تحميل الذكريات ♡"; }
    });
    $("nyAccept2027Btn")?.addEventListener("click",async()=>{
      setStage("tree");
      const status=$("nyTreeStatus");
      const gift=$("nyStoryTree")?.closest(".ny-real-tree-wrap")?.querySelector(".ny-photo-gift");
      const next=$("nyTreeNextBtn");
      if(status)status.textContent="بنجهز صور الشجرة ❤️";
      if(gift)gift.disabled=true;
      if(next){next.disabled=true;next.hidden=true;}
      // Bind the gift interaction before waiting for the photo request. It stays
      // disabled until all six ornaments have been created and preloaded.
      if(gift && !gift.dataset.clickReady){
        gift.dataset.clickReady="yes";
        gift.addEventListener("click",()=>{
          if(gift.disabled)return;
          const holder=$("nyTreeOrnaments");
          const photos=holder ? Array.from(holder.children) : [];
          const index=Number(gift.dataset.nextPhoto||"0");
          if(index>=photos.length)return;
          gift.classList.add("is-open");
          photos[index].classList.remove("tree-photo-pending");
          photos[index].classList.add("tree-photo-revealed");
          gift.dataset.nextPhoto=String(index+1);
          if(status)status.textContent="ذكرى رقم "+(index+1)+" من ٦ وصلت مكانها ❤️";
          window.setTimeout(()=>gift.classList.remove("is-open"),520);
          if(index+1>=photos.length){
            gift.disabled=true;
            gift.classList.add("is-finished");
            if(status)status.textContent="كده علّقنا كل ذكرياتنا الستة ❤️";
            if(next){next.hidden=false;next.disabled=false;}
          }
        });
      }
      try {
        nyTreePhotosCache=await getTreePhotos();
        makeTreeOrnaments(nyTreePhotosCache,"nyTreeOrnaments",true);
        makeTreeOrnaments(nyTreePhotosCache,"holidayTreePhotos");
        if(status)status.textContent="دوسي على صندوق بابا نويل عشان نطلع أول صورة ❤️";
      } catch(error) {
        console.error("Tree stage photos error:",error);
        if(status)status.textContent="مش قادرين نجهز صور الشجرة دلوقتي ❤️";
        return;
      }
    });
    $("nyTreeNextBtn")?.addEventListener("click",async()=>{
      updateNewYearTogetherCounter();
      setStage("six-memories");
      try {
        nyTreePhotosCache=await getTreePhotos();
        await loadCaptionedMemories(nyTreePhotosCache);
      } catch(error) {
        console.error("Captioned memories error:",error);
        $("nySixPhotoTrack").innerHTML='<p class="ny-photo-loading" dir="rtl">مش قادرين نحمّل الصور دلوقتي ❤️</p>';
      }
    });
    $("closeNewYearSurprise")?.addEventListener("click",closeSurprise);
    updateNewYearTogetherCounter();
    window.setInterval(updateNewYearTogetherCounter,1000);
  }

  async function getRole(userId) {
    const { data, error } = await db.from("user_roles").select("role").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data?.role || null;
  }
  async function signedPhoto(path) {
    const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (error) throw error;
    return data.signedUrl;
  }
  function formatDate(value) {
    if (!value) return "A special day";
    return new Date(value + "T12:00:00").toLocaleDateString("en-US", { year:"numeric", month:"long", day:"numeric" });
  }
  function updateCounter() {
    const start = new Date(2025, 10, 19, 0, 0, 0);
    const diff = Math.max(0, Date.now() - start.getTime());
    const total = Math.floor(diff / 1000);
    $("days").textContent = Math.floor(total / 86400);
    $("hours").textContent = String(Math.floor(total % 86400 / 3600)).padStart(2, "0");
    $("minutes").textContent = String(Math.floor(total % 3600 / 60)).padStart(2, "0");
    $("seconds").textContent = String(total % 60).padStart(2, "0");
  }
  async function signedMedia(path) {
    const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (error) throw error;
    return data.signedUrl;
  }
  
async function signedVideo(path) {
  const { data, error } = await db.storage
    .from(VIDEO_BUCKET)
    .createSignedUrl(path, 3600);

  if (error) throw error;
  return data.signedUrl;
}

function createVideoCard(video) {
  const card = document.createElement("article");
  card.className = "video-card";
  const previewButton = document.createElement("button");
  previewButton.type = "button";
  previewButton.className = "video-thumb-button";
  previewButton.setAttribute("aria-label", "Play memory video");
  previewButton.disabled = true;
  const playIcon = document.createElement("span");
  playIcon.className = "video-play-icon";
  playIcon.textContent = "▶";
  previewButton.appendChild(playIcon);

  // Resolve the signed URL before the tap, so Safari receives play() directly
  // inside the user's click gesture instead of after an awaited network request.
  const videoUrlPromise = signedVideo(video.storage_path);
  const posterPromise = video.thumbnail_storage_path
    ? signedVideo(video.thumbnail_storage_path).catch(() => null)
    : Promise.resolve(null);
  if (video.thumbnail_storage_path) {
    posterPromise.then(url => {
      if (!url) { previewButton.classList.add("video-thumb-fallback"); return; }
      const image = document.createElement("img");
      image.className = "video-thumbnail";
      image.src = url;
      image.alt = "Video preview";
      image.loading = "lazy";
      image.onerror = () => { image.remove(); previewButton.classList.add("video-thumb-fallback"); };
      previewButton.prepend(image);
    }).catch(() => previewButton.classList.add("video-thumb-fallback"));
  } else previewButton.classList.add("video-thumb-fallback");

  videoUrlPromise.then(() => { previewButton.disabled = false; })
    .catch(error => { console.error("Video URL error:", error); previewButton.classList.add("video-thumb-fallback"); previewButton.disabled = false; });

  previewButton.addEventListener("click", () => {
    if (previewButton.disabled) return;
    const modal = $("videoPlayerModal");
    const player = $("activeMemoryVideo");
    modal.classList.add("visible");
    document.body.classList.add("modal-open");
    player.pause();
    player.removeAttribute("src");
    player.load();
    // Promise is normally already fulfilled because it was prefetched above.
    videoUrlPromise.then(async url => {
      player.src = url;
      const poster = await posterPromise;
      if (poster) player.poster = poster;
      else player.removeAttribute("poster");
      player.load();
      const playPromise = player.play();
      if (playPromise?.catch) playPromise.catch(error => {
        console.warn("Autoplay was blocked; the native play control remains available.", error);
      });
    }).catch(error => {
      console.error("Video loading error:", error);
      modal.classList.remove("visible");
      alert("Could not load this video. Please try again.");
    });
  });
  card.appendChild(previewButton);
  return card;
}

async function loadVideos() {
  const holder = $("videosGrid");
  if (!holder) return;

  holder.innerHTML = '<div class="loading">Loading our videos…</div>';

  const { data, error } = await db
    .from("album_videos")
    .select("id,storage_path,thumbnail_storage_path,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Videos loading error:", error);
    holder.innerHTML = '<p class="error">Could not load our videos.</p>';
    return;
  }

  holder.innerHTML = "";
  if (!data || !data.length) {
    holder.innerHTML = '<div class="empty-state"><span>♡</span><p class="arabic" dir="rtl">لسه هنضيف ذكرياتنا المصوّرة هنا ❤️</p></div>';
    return;
  }

  // One virtual album for every video, independent from photo albums.
  const album = document.createElement("button");
  album.type = "button";
  album.className = "album-card video-album-card";
  album.setAttribute("aria-label", "Open the video album");

  const cover = document.createElement("div");
  cover.className = "album-cover video-album-cover";
  const firstWithThumbnail = data.find(video => video.thumbnail_storage_path);
  if (firstWithThumbnail) {
    try {
      const coverUrl = await signedVideo(firstWithThumbnail.thumbnail_storage_path);
      const image = document.createElement("img");
      image.src = coverUrl;
      image.alt = "Our video album cover";
      image.loading = "lazy";
      cover.appendChild(image);
    } catch (err) {
      console.warn("Video album cover unavailable:", err);
    }
  }
  const coverIcon = document.createElement("span");
  coverIcon.className = "video-album-play";
  coverIcon.textContent = "▶";
  cover.appendChild(coverIcon);

  const info = document.createElement("div");
  info.className = "album-info";
  const albumTitle = document.createElement("h3");
  albumTitle.textContent = "Our Videos ♡";
  const count = document.createElement("p");
  count.textContent = `${data.length} ${data.length === 1 ? "video" : "videos"}`;
  info.append(albumTitle, count);
  album.append(cover, info);
  album.addEventListener("click", () => {
    const modal = $("videoAlbumModal");
    const grid = $("videoAlbumGrid");
    grid.innerHTML = "";
    data.forEach(video => grid.appendChild(createVideoCard(video)));
    modal.classList.add("visible");
    document.body.classList.add("modal-open");
  });
  holder.appendChild(album);
}

function closeVideoAlbum() {
  const modal = $("videoAlbumModal");
  if (!modal) return;
  modal.classList.remove("visible");
  document.body.classList.remove("modal-open");
  $("videoAlbumGrid").querySelectorAll("video").forEach(video => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  });
  if (!$("videoPlayerModal")?.classList.contains("visible")) document.body.classList.remove("modal-open");
}

$("closeVideoAlbum")?.addEventListener("click", closeVideoAlbum);
$("videoAlbumModal")?.addEventListener("click", event => {
  if (event.target === $("videoAlbumModal")) closeVideoAlbum();
});
function closeVideoPlayer() {
  const modal = $("videoPlayerModal");
  const player = $("activeMemoryVideo");
  if (player) { player.pause(); player.removeAttribute("src"); player.removeAttribute("poster"); player.load(); }
  modal?.classList.remove("visible");
  if (!$("videoAlbumModal")?.classList.contains("visible")) document.body.classList.remove("modal-open");
}
$("closeVideoPlayer")?.addEventListener("click", closeVideoPlayer);
$("videoPlayerModal")?.addEventListener("click", event => { if (event.target === $("videoPlayerModal")) closeVideoPlayer(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape") { closeVideoPlayer(); closeVideoAlbum(); }
});

  let globalPlaylist = [];
let currentTrackIndex = 0;


async function setupGlobalPlaylist() {
  const audio = $("globalAudio");
  const playBtn = $("globalPlayBtn");
  const nextBtn = $("globalNextBtn");
  const songTitle = $("globalSongTitle");
  const songStatus = $("globalSongStatus");

  globalPlaylist = [];

  const { data: songs, error } = await db
    .from("site_music")
    .select("id,title,storage_path,sort_order,created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Music library loading error:", error);
    songTitle.textContent = "Our Songs";
    songStatus.textContent = "Could not load the music library";
    playBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  for (const song of songs || []) {
    try {
      const url = await signedMedia(song.storage_path);

      globalPlaylist.push({
        url,
        title: song.title || "Our Song"
      });
    } catch (error) {
      console.error("Could not load song:", error);
    }
  }

  currentTrackIndex = 0;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();

  if (!globalPlaylist.length) {
    songTitle.textContent = "Our Songs";
    songStatus.textContent = "No songs added yet...";
    playBtn.disabled = true;
    nextBtn.disabled = true;
    playBtn.textContent = "Play ♡";
    return;
  }

  songTitle.textContent = globalPlaylist[0].title;
  songStatus.textContent = "Ready when you are...";
  playBtn.textContent = "Play ♡";
  playBtn.disabled = false;
  nextBtn.disabled = globalPlaylist.length < 2;

  async function playTrack(index) {
    if (!globalPlaylist.length) return;

    currentTrackIndex = (index + globalPlaylist.length) % globalPlaylist.length;
    const track = globalPlaylist[currentTrackIndex];

    audio.src = track.url;
    songTitle.textContent = track.title;
    songStatus.textContent = "Now playing ♡";
    playBtn.textContent = "Pause";
    nextBtn.disabled = globalPlaylist.length < 2;

    try {
      await audio.play();
    } catch (error) {
      songStatus.textContent = "Tap Play to start the music";
      playBtn.textContent = "Play ♡";
      console.warn("Playback error:", error);
    }
  }

  playBtn.onclick = async () => {
    if (!globalPlaylist.length) return;

    if (!audio.paused) {
      audio.pause();
      playBtn.textContent = "Play ♡";
      songStatus.textContent = "Paused";
      return;
    }

    if (audio.getAttribute("src")) {
      try {
        await audio.play();
        playBtn.textContent = "Pause";
        songStatus.textContent = "Now playing ♡";
      } catch (error) {
        songStatus.textContent = "Could not play this song";
      }
    } else {
      await playTrack(currentTrackIndex);
    }
  };

  nextBtn.onclick = () => playTrack(currentTrackIndex + 1);

  audio.onended = () => playTrack(currentTrackIndex + 1);

  audio.onerror = () => {
    songStatus.textContent = "Could not load this song";
    playBtn.textContent = "Play ♡";
  };
}

  async function loadSiteContent() {
    const { data, error } = await db.from("site_content").select("content_key,content_value");
    if (error) { console.warn("Site text is using its default copy.", error); return; }
    for (const item of (data || [])) {
      const el = document.querySelector(`[data-content="${CSS.escape(item.content_key)}"]`);
      if (el) el.textContent = item.content_value ?? "";
    }
  }
  async function loadAlbums() {
    const holder = $("albums");

    // These sections are independent: don't make the album grid wait for them.
    loadVideos().catch(error => console.warn("Videos could not be loaded:", error));
    setupGlobalPlaylist().catch(error => console.warn("Music could not be loaded:", error));

    const { data, error } = await db
      .from("albums")
      .select("id,title,event_date,story,cover_path,sort_order,album_photos(id,storage_path,caption,sort_order)")
      .order("sort_order", { ascending: true, nullsFirst: false })
      .order("event_date", { ascending: false, nullsFirst: false });

    if (error) { holder.innerHTML = '<p class="error">Could not load albums. Please refresh and try again.</p>'; console.error(error); return; }
    if (!data?.length) { holder.innerHTML = '<div class="empty-state"><span>♡</span><h3>Our story starts here</h3><p class="arabic" dir="rtl">لسه هنملى المكان ده بذكرياتنا الحلوة.</p></div>'; return; }

    const albums = data.map(album => ({
      ...album,
      sortedPhotos: (album.album_photos || []).slice().sort((a,b) => (a.sort_order || 0) - (b.sort_order || 0))
    }));
    const coverPaths = albums.map(album => album.cover_path || album.sortedPhotos[0]?.storage_path).filter(Boolean);
    let coverUrls = new Map();

    if (coverPaths.length) {
      try {
        const { data: signedRows, error: signedError } = await db.storage.from(BUCKET).createSignedUrls(coverPaths, 3600);
        if (signedError) throw signedError;
        coverUrls = new Map((signedRows || []).map(row => [row.path, row.signedUrl]).filter(row => row[1]));
      } catch (e) {
        console.warn("Album covers could not be signed in one batch:", e);
      }
    }

    holder.innerHTML = "";
    albums.forEach((album, albumIndex) => {
      const photos = album.sortedPhotos;
      const coverPath = album.cover_path || photos[0]?.storage_path;
      const cover = coverUrls.get(coverPath) || "";
      const card = document.createElement("button");
      card.className = "album-card";
      card.type = "button";
      const img = document.createElement("div"); img.className = "album-cover";
      if (cover) {
        const image = document.createElement("img");
        image.src = cover;
        image.alt = album.title;
        image.loading = albumIndex < 2 ? "eager" : "lazy";
        image.decoding = "async";
        if (albumIndex < 2) image.fetchPriority = "high";
        img.appendChild(image);
      }
      else img.innerHTML = '<span class="cover-heart">♡</span>';
      const body = document.createElement("div"); body.className = "album-info";
      const date = document.createElement("span"); date.className = "album-date"; date.textContent = formatDate(album.event_date);
      const title = document.createElement("h3"); title.textContent = album.title;
      const count = document.createElement("p"); count.textContent = `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`;
      
const story = document.createElement("p");
story.className = "album-story-preview";
story.textContent = album.story || "";

body.append(date, title, story);

if (album.story && album.story.length > 100) {
  const toggle = document.createElement("span");
  toggle.className = "album-story-toggle";
  toggle.textContent = "Show more";
  toggle.setAttribute("role", "button");
  toggle.setAttribute("tabindex", "0");

  function toggleStory(e) {
    e.stopPropagation();

    const expanded = story.classList.toggle("expanded");
    card.classList.toggle("story-expanded", expanded);
    toggle.textContent = expanded ? "Show less" : "Show more";
  }

  toggle.addEventListener("click", toggleStory);

  toggle.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleStory(e);
    }
  });

  body.appendChild(toggle);
}

body.appendChild(count);

card.append(img, body);
      card.addEventListener("click", () => openAlbum(album, photos));
      holder.appendChild(card);
    });
  }

async function openAlbum(album, photos) {
  $("albumTitle").textContent = album.title;
  $("albumDate").textContent = formatDate(album.event_date);
  $("albumStory").textContent = album.story || "";
  $("albumPhotos").innerHTML = '<div class="loading">Opening memory…</div>';
  $("albumModal").classList.add("visible");
$("albumModal").classList.add("photo-view-mode");
  const grid = $("albumPhotos");
  const oldMusic = $("albumMusic");
  if (oldMusic) oldMusic.remove();


  grid.innerHTML = "";

  if (!photos.length) {
    grid.innerHTML =
      '<p class="muted arabic" dir="rtl">الألبوم ده لسه مستني صوره ❤️</p>';
    return;
  }

  // Sign every photo in one request instead of waiting for one request per photo.
  const paths = photos.map(photo => photo.storage_path);
  let signedByPath = new Map();
  try {
    const { data: signedRows, error: signedError } = await db.storage.from(BUCKET).createSignedUrls(paths, 3600);
    if (signedError) throw signedError;
    signedByPath = new Map((signedRows || []).map(row => [row.path, row.signedUrl]).filter(row => row[1]));
  } catch (e) {
    console.error("Photo URLs could not be loaded:", e);
  }

  const gallery = photos
    .map(photo => ({
      url: signedByPath.get(photo.storage_path),
      caption: photo.caption || ""
    }))
    .filter(photo => photo.url);

  if (!gallery.length) {
    grid.innerHTML = '<p class="error">Could not load photos.</p>';
    return;
  }

  let currentIndex = 0;

  const viewer = document.createElement("div");
  viewer.className = "mobile-gallery";

  const stage = document.createElement("div");
  stage.className = "gallery-stage";

  const image = document.createElement("img");
  image.className = "gallery-image";
  image.alt = album.title;
  image.draggable = false;

  const previous = document.createElement("button");
  previous.className = "gallery-arrow gallery-prev";
  previous.type = "button";
  previous.textContent = "‹";
  previous.setAttribute("aria-label", "Previous photo");

  const next = document.createElement("button");
  next.className = "gallery-arrow gallery-next";
  next.type = "button";
  next.textContent = "›";
  next.setAttribute("aria-label", "Next photo");

  const caption = document.createElement("p");
  caption.className = "gallery-caption";

  const counter = document.createElement("div");
  counter.className = "gallery-counter";

  const preloadedImages = new Map();

  function preloadPhoto(index) {
    if (gallery.length < 2) return;
    const normalized = (index + gallery.length) % gallery.length;
    if (preloadedImages.has(normalized)) return;
    const preload = new Image();
    preload.decoding = "async";
    preload.src = gallery[normalized].url;
    preloadedImages.set(normalized, preload);
  }

  function showPhoto(index) {
    currentIndex = (index + gallery.length) % gallery.length;

    image.src = gallery[currentIndex].url;
    image.loading = "eager";
    image.decoding = "async";
    image.fetchPriority = "high";
    caption.textContent = gallery[currentIndex].caption;
    counter.textContent = `${currentIndex + 1} / ${gallery.length}`;

    previous.disabled = gallery.length < 2;
    next.disabled = gallery.length < 2;

    // Keep the next and previous photos warm so swiping feels immediate.
    preloadPhoto(currentIndex + 1);
    preloadPhoto(currentIndex - 1);
  }

  previous.addEventListener("click", () => {
    showPhoto(currentIndex - 1);
  });

  next.addEventListener("click", () => {
    showPhoto(currentIndex + 1);
  });

  // Touch swipe
  let touchStartX = 0;
  let touchStartY = 0;

  stage.addEventListener("touchstart", e => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });

  stage.addEventListener("touchend", e => {
    const endX = e.changedTouches[0].screenX;
    const endY = e.changedTouches[0].screenY;
    const diffX = endX - touchStartX;
    const diffY = endY - touchStartY;

    if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX < 0) showPhoto(currentIndex + 1);
      else showPhoto(currentIndex - 1);
    }
  }, { passive: true });

  stage.append(image, previous, next);
  viewer.append(stage, counter, caption);
  grid.appendChild(viewer);

  showPhoto(0);
}
  
  $("closeAlbum").addEventListener("click", () => {
  $("albumModal").classList.remove("visible", "photo-view-mode");
});
 $("albumModal").addEventListener("click", e => {
  if (e.target === $("albumModal")) {
    $("albumModal").classList.remove("visible", "photo-view-mode");
  }
});
  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    showError("");

    const submitButton = $("loginForm").querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Entering…";
    }

    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: $("email").value.trim(),
        password: $("password").value
      });

      if (error) {
        console.error("Sign-in failed:", error);
        showError(error.message === "Invalid login credentials"
          ? "Email or password is incorrect. Please try again."
          : "Login could not be completed. Please check your connection and try again.");
        return;
      }

      if (!data?.user) {
        showError("Login did not return an account. Please try again.");
        return;
      }

      currentUser = data.user;
      const role = await getRole(currentUser.id);

      if (!["admin", "viewer"].includes(role)) {
        await db.auth.signOut();
        currentUser = null;
        showError("This account has no access to this private website.");
        return;
      }

      $("loginModal").classList.remove("visible");
      if (role === "viewer") await sendLolaLoginAlert();
      $("logoutBtn").classList.remove("hidden");

      if (role === "admin" && !document.querySelector('nav a[href="admin.html"]')) {
        const link = document.createElement("a");
        link.href = "admin.html";
        link.textContent = "Admin Studio";
        document.querySelector("nav").prepend(link);
      }

      await loadSiteContent();
      setupLoveLetter();
      await loadLoveLetter();
      await setupNewYearSurprise(role);
      await loadAlbums();
    } catch (err) {
      console.error("Login flow failed:", err);
      showError("A connection or account-permission error occurred. Please try again.");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Enter our world";
      }
    }
  });
  $("logoutBtn").addEventListener("click", async () => { await db.auth.signOut(); location.reload(); });
  (async () => {
    updateCounter(); setInterval(updateCounter, 1000);
    const { data } = await db.auth.getSession();
    if (data.session?.user) {
      currentUser = data.session.user;
      try {
        const role = await getRole(currentUser.id);
        if (["admin","viewer"].includes(role)) {
          $("loginModal").classList.remove("visible"); $("logoutBtn").classList.remove("hidden");
          if (role === "viewer") await sendLolaLoginAlert();
          if (role === "admin") { const link=document.createElement("a"); link.href="admin.html"; link.textContent="Admin Studio"; document.querySelector("nav").prepend(link); }
          await loadSiteContent();
          setupLoveLetter();
await loadLoveLetter();
          await setupNewYearSurprise(role);
          await loadAlbums(); return;
        }
      } catch(e) { console.error(e); }
      await db.auth.signOut();
    }
  })();
})();
