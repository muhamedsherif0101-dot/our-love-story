
(() => {
  const db = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const $ = id => document.getElementById(id);
  const BUCKET = "memory-photos";
const VIDEO_BUCKET = "memory-videos";
  let albumsCache = [];
  const editableContent = [
    ["hero_eyebrow","Hero — small heading","A LITTLE PLACE FOR OUR FOREVER",false],
    ["hero_title","Hero — main heading","Every moment with you",false],
    ["hero_title_em","Hero — highlighted heading","is my favorite.",false],
    ["hero_message","Hero — Arabic message","كل ذكرى معاكي ليها مكان خاص في قلبي، ولسه أجمل الحكايات جاية.",true],
    ["hero_button","Hero — button","Explore our memories",false],
    ["counter_kicker","Counter — small heading","AND THE COUNTING NEVER STOPS",false],
    ["counter_title","Counter — title","Our Time Together",false],
    ["counter_message","Counter — Arabic message","من يوم ما بدأت حكايتنا، وكل ثانية بتعدّي بتخليني أحبك أكتر.",true],
    ["counter_since","Counter — date caption","Since November 19, 2025",false],
    ["memories_kicker","Memories — small heading","OUR LITTLE TIME CAPSULE",false],
    ["memories_title","Memories — title","Our Memories",false],
    ["memories_message","Memories — Arabic message","كل ألبوم حكاية، وكل صورة فيها جزء من عمرنا سوا.",true],
    ["footer_text","Footer — main text","Made with love, for Lola",false],
    ["footer_subtitle","Footer — subtitle","Our story, one memory at a time.",false],
    ["login_kicker","Login — small heading","A PRIVATE LITTLE WORLD",false],
    ["login_title","Login — title","Welcome back",false],
    ["login_message","Login — Arabic message","ادخلي عشان تشوفي ذكرياتنا الجميلة ❤️",true],
    ["login_button","Login — button","Enter our world",false],
  ];
  function contentStatus(text,bad=false){ $("contentMessage").textContent=text; $("contentMessage").className=bad?"message error":"message success"; }
  async function loadEditableContent(){
    const holder=$("contentFields");
    holder.innerHTML="";
    const timeout=setTimeout(()=>{ if(holder.querySelector(".loading")) holder.innerHTML='<p class="error">Loading timed out. Check your connection and Supabase settings, then refresh.</p>'; },12000);
    const {data,error}=await db.from("site_content").select("content_key,content_value");
    clearTimeout(timeout);
    if(error){ $("contentFields").innerHTML='<p class="error">Could not load messages. Run the site-content SQL setup first.</p>'; console.error(error); return; }
    const values=Object.fromEntries((data||[]).map(x=>[x.content_key,x.content_value]));
    holder.innerHTML="";
    for(const [key,label,placeholder,arabic] of editableContent){
  const wrap=document.createElement("label");
  wrap.textContent=label;

  const input = document.createElement(
    key === "love_letter_enabled" ? "input" : (arabic ? "textarea" : "input")
  );

  if(key === "love_letter_enabled"){
    input.type = "checkbox";
    input.checked = (values[key] ?? placeholder) === "true";
  } else {
    input.value = values[key] ?? placeholder;
    input.placeholder = placeholder;
    if(arabic){
      input.dir = "rtl";
      input.rows = 3;
    } else {
      input.maxLength = 300;
    }
  }

  input.dataset.contentKey = key;
  wrap.appendChild(input);
  holder.appendChild(wrap);
}
  }
  async function saveEditableContent(e){
    e.preventDefault(); const btn=$("saveContentBtn"); btn.disabled=true; contentStatus("Saving messages…");
    try{
     const rows=Array.from(document.querySelectorAll("[data-content-key]")).map(el=>({
  content_key:el.dataset.contentKey,
  content_value:el.type==="checkbox" ? String(el.checked) : el.value.trim()
}));
      const {error}=await db.from("site_content").upsert(rows,{onConflict:"content_key"}); if(error) throw error;
      contentStatus("Saved! The website messages have been updated.");
    }catch(err){console.error(err);contentStatus(err.message||"Could not save messages. Check the SQL setup and admin policy.",true);}
    finally{btn.disabled=false;}
  }
  $("contentForm").addEventListener("submit",saveEditableContent);

  // Separate, collapsible website editor
  $("toggleContentEditor").addEventListener("click", () => {
    const panel = $("contentEditorPanel");
    const open = panel.classList.toggle("hidden") === false;
    $("toggleContentEditor").textContent = open ? "Close editor" : "Edit Website";
    $("toggleContentEditor").setAttribute("aria-expanded", String(open));
  });
  async function loadLoveLetterSettings() {
    const { data, error } = await db.from("site_content")
      .select("content_key,content_value")
      .in("content_key", ["love_letter_message", "love_letter_enabled"]);
    if (error) {
      $("loveLetterStatus").textContent = "Could not load the letter settings.";
      console.error(error);
      return;
    }
    const values = Object.fromEntries((data || []).map(row => [row.content_key, row.content_value]));
    $("loveLetterMessageEditor").value = values.love_letter_message || "يا لولا، وجودك في حياتي أجمل صدفة وأحلى حكاية ❤️";
    $("loveLetterVisibility").checked = (values.love_letter_enabled ?? "true") === "true";
  }

  $("toggleLoveLetterEditor").addEventListener("click", () => {
    const panel = $("loveLetterEditorPanel");
    const open = panel.classList.toggle("hidden") === false;
    $("toggleLoveLetterEditor").textContent = open ? "Close message editor" : "Edit Message";
    $("toggleLoveLetterEditor").setAttribute("aria-expanded", String(open));
  });

  $("loveLetterForm").addEventListener("submit", async e => {
    e.preventDefault();
    const button = $("saveLoveLetterBtn");
    const status = $("loveLetterStatus");
    button.disabled = true;
    status.textContent = "Saving love letter…";
    const rows = [
      { content_key: "love_letter_message", content_value: $("loveLetterMessageEditor").value.trim() },
      { content_key: "love_letter_enabled", content_value: String($("loveLetterVisibility").checked) }
    ];
    try {
      const { error } = await db.from("site_content").upsert(rows, { onConflict: "content_key" });
      if (error) throw error;
      status.textContent = "Love letter settings saved ❤️";
      status.className = "message success";
    } catch (err) {
      console.error(err);
      status.textContent = err.message || "Could not save love letter settings.";
      status.className = "message error";
    } finally {
      button.disabled = false;
    }
  });


  // Curated New Year 2027 photo selection. Stored in the existing site_content table.
  const NEW_YEAR_PHOTO_KEY = "new_year_2027_photo_ids";
  const NY_SEEN_SESSION_KEY = "lola_new_year_2027_seen_photo_ids";
  let nyAdminCandidates = [];
  let nyAdminSelection = [];
  let nyAdminMarked = new Set();
  let nyAdminUsedIds = new Set();

  function loadNewYearSeenIds() {
    try {
      const ids = JSON.parse(sessionStorage.getItem(NY_SEEN_SESSION_KEY) || "[]");
      return new Set(Array.isArray(ids) ? ids.map(String) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveNewYearSeenIds() {
    try {
      sessionStorage.setItem(NY_SEEN_SESSION_KEY, JSON.stringify([...nyAdminUsedIds]));
    } catch (_) {}
  }

  function shufflePhotos(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function signNewYearAdminPhotos(photos) {
    if (!photos.length) return [];
    const { data, error } = await db.storage.from(BUCKET)
      .createSignedUrls(photos.map(photo => photo.path), 3600);
    if (error) throw error;
    const urls = new Map((data || []).filter(row => row.signedUrl).map(row => [row.path, row.signedUrl]));
    return photos.filter(photo => urls.has(photo.path)).map(photo => ({ ...photo, signedUrl: urls.get(photo.path) }));
  }

  function setNewYearAdminStatus(text, bad = false) {
    const status = $("nyAdminPhotoStatus");
    if (!status) return;
    status.textContent = text;
    status.className = bad ? "message error" : "message";
  }

  function renderNewYearAdminPhotos() {
    const grid = $("nyAdminPhotoGrid");
    const count = $("nyAdminSelectionCount");
    const replace = $("nyAdminReplaceBtn");
    const save = $("nyAdminSaveBtn");
    if (!grid) return;
    grid.innerHTML = "";
    nyAdminSelection.forEach((photo, index) => {
      const card = document.createElement("article");
      card.className = "ny-admin-photo-card";
      const image = document.createElement("img");
      image.src = photo.signedUrl;
      image.alt = "Memory from " + photo.albumTitle;
      image.loading = index < 4 ? "eager" : "lazy";
      image.decoding = "async";
      const details = document.createElement("div");
      details.className = "ny-admin-photo-details";
      const album = document.createElement("strong");
      album.textContent = photo.albumTitle;
      const label = document.createElement("label");
      label.className = "ny-admin-change-label";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = nyAdminMarked.has(index);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) nyAdminMarked.add(index);
        else nyAdminMarked.delete(index);
        sourceSelect.hidden = !checkbox.checked;
        replace.disabled = nyAdminMarked.size === 0;
        count.textContent = `${nyAdminSelection.length} / 10 صور · ${nyAdminMarked.size} محددة للتغيير`;
      });
      label.append(checkbox, document.createTextNode(" غيّر الصورة دي"));
      const sourceSelect = document.createElement("select");
      sourceSelect.className = "ny-admin-source-select";
      sourceSelect.hidden = !checkbox.checked;
      const anyOption = document.createElement("option");
      anyOption.value = "*";
      anyOption.textContent = "من أي ألبوم";
      sourceSelect.appendChild(anyOption);
      [...new Set(nyAdminCandidates.map(item => item.albumTitle))].sort((a,b) => a.localeCompare(b)).forEach(title => {
        const option = document.createElement("option");
        option.value = title;
        option.textContent = "من ألبوم " + title;
        sourceSelect.appendChild(option);
      });
      details.append(album, label, sourceSelect);
      card.append(image, details);
      grid.appendChild(card);
    });
    count.textContent = `${nyAdminSelection.length} / 10 صور · ${nyAdminMarked.size} محددة للتغيير`;
    replace.disabled = nyAdminMarked.size === 0;
    save.disabled = nyAdminSelection.length !== 10;
  }

  async function loadNewYearPhotoPicker() {
    const grid = $("nyAdminPhotoGrid");
    if (!grid) return;
    const count = $("nyAdminSelectionCount");
    grid.innerHTML = '<p class="loading">بنجيب بيانات الألبومات…</p>';
    if (count) count.textContent = "جاري تحميل الألبومات والصور";

    try {
      // Fetch album names first; do not ask PostgREST to nest every photo in one response.
      const { data: albums, error: albumsError } = await db.from("albums")
        .select("id,title")
        .order("sort_order", { ascending: true, nullsFirst: false });
      if (albumsError) throw albumsError;

      const eligibleAlbums = (albums || []).filter(album =>
        (album.title || "").trim().toLowerCase() !== "first day"
      );
      const albumTitles = new Map(eligibleAlbums.map(album => [String(album.id), album.title || "Our memories"]));
      const albumIds = eligibleAlbums.map(album => album.id);
      if (!albumIds.length) throw new Error("مفيش ألبومات متاحة غير First Day.");

      const candidates = [];
      const pageSize = 400;
      for (let offset = 0; offset < 100000; offset += pageSize) {
        if (count) count.textContent = `جاري تحميل الصور… ${candidates.length} صورة`;
        grid.innerHTML = `<p class="loading">بنحمّل الصور على دفعات… ${candidates.length} صورة</p>`;
        const { data: photos, error: photosError } = await db.from("album_photos")
          .select("id,album_id,storage_path,sort_order")
          .in("album_id", albumIds)
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1);
        if (photosError) throw photosError;
        const batch = photos || [];
        candidates.push(...batch
          .filter(photo => photo.id && photo.storage_path && albumTitles.has(String(photo.album_id)))
          .map(photo => ({
            id: photo.id,
            path: photo.storage_path,
            albumTitle: albumTitles.get(String(photo.album_id))
          })));
        if (batch.length < pageSize) break;
      }

      nyAdminCandidates = candidates;
      if (nyAdminCandidates.length < 10) throw new Error("محتاجين 10 صور على الأقل من غير ألبوم First Day.");

      if (count) count.textContent = "بنجهّز مجموعة الصور الأولى…";
      grid.innerHTML = '<p class="loading">بنجهّز روابط عرض الصور…</p>';

      const { data: savedRow, error: savedError } = await db.from("site_content")
        .select("content_value").eq("content_key", NEW_YEAR_PHOTO_KEY).maybeSingle();
      if (savedError) throw savedError;

      let savedIds = [];
      try { savedIds = JSON.parse(savedRow?.content_value || "[]"); } catch (_) {}
      const byId = new Map(nyAdminCandidates.map(photo => [String(photo.id), photo]));
      let chosen = Array.isArray(savedIds) && savedIds.length === 10
        ? savedIds.map(id => byId.get(String(id))).filter(Boolean)
        : [];
      if (chosen.length !== 10) {
        const eidPhotos = shufflePhotos(nyAdminCandidates.filter(photo => /eid|عيد/i.test(photo.albumTitle)));
        const others = shufflePhotos(nyAdminCandidates.filter(photo => !eidPhotos.some(eid => eid.id === photo.id)));
        chosen = [...eidPhotos.slice(0, 1), ...others].slice(0, 10);
      }

      nyAdminSelection = await signNewYearAdminPhotos(chosen);
      if (nyAdminSelection.length !== 10) throw new Error("بعض الصور لم تفتح. حدّث الصفحة وجرب تاني.");
      nyAdminUsedIds = loadNewYearSeenIds();
      nyAdminSelection.forEach(photo => nyAdminUsedIds.add(String(photo.id)));
      saveNewYearSeenIds();
      nyAdminMarked.clear();
      renderNewYearAdminPhotos();
      setNewYearAdminStatus(savedIds.length === 10 ? "دي آخر مجموعة محفوظة. تقدر تغيّر أي صورة قبل التثبيت." : "اختار الصور اللي تحب تبدّلها، وبعدها ثبّت المجموعة النهائية.");
    } catch (error) {
      console.error("New Year photo picker:", error);
      grid.innerHTML = "";
      const message = document.createElement("p");
      message.className = "error";
      message.textContent = error.message || "Could not load New Year photos.";
      grid.appendChild(message);
      if (count) count.textContent = "تعذّر تحميل الصور";
      setNewYearAdminStatus(error.message || "Could not load photos.", true);
    }
  }

  async function replaceMarkedNewYearPhotos() {
    const indices = [...nyAdminMarked].sort((a,b) => a-b);
    if (!indices.length) return;
    const button = $("nyAdminReplaceBtn");
    button.disabled = true;
    setNewYearAdminStatus("بنجهّز الصور البديلة…");
    try {
      const cards = [...$("nyAdminPhotoGrid").querySelectorAll(".ny-admin-photo-card")];
      const replacements = [];
      const reserved = new Set(nyAdminSelection.map(photo => String(photo.id)));
      for (const index of indices) {
        const source = cards[index]?.querySelector("select")?.value || "*";
        const pool = shufflePhotos(nyAdminCandidates.filter(photo =>
          !reserved.has(String(photo.id)) &&
          !nyAdminUsedIds.has(String(photo.id)) &&
          (source === "*" || photo.albumTitle === source)
        ));
        if (!pool.length) {
          throw new Error(source === "*" ? "مفيش صور بديلة متاحة حاليًا." : `مفيش صور بديلة متاحة من ألبوم ${source}.`);
        }
        const replacement = pool[0];
        reserved.add(String(replacement.id));
        replacements.push({ index, photo: replacement });
      }
      const signed = await signNewYearAdminPhotos(replacements.map(item => item.photo));
      if (signed.length !== replacements.length) throw new Error("في صور بديلة مقدرناش نفتحها. جرّب مرة تانية.");
      replacements.forEach((item, i) => {
        nyAdminSelection[item.index] = signed[i];
        // Keep every displayed or previously replaced photo unavailable for the rest
        // of this editing session, including after a page refresh.
        nyAdminUsedIds.add(String(signed[i].id));
      });
      saveNewYearSeenIds();
      nyAdminMarked.clear();
      renderNewYearAdminPhotos();
      setNewYearAdminStatus("اتبدّلت الصور المحددة. علّم على صور تانية لو حابب تغيّرها ❤️");
    } catch (error) {
      console.error(error);
      setNewYearAdminStatus(error.message || "Could not replace selected photos.", true);
    } finally {
      button.disabled = nyAdminMarked.size === 0;
    }
  }

  async function saveNewYearPhotoSelection() {
    const button = $("nyAdminSaveBtn");
    if (nyAdminSelection.length !== 10) return;
    button.disabled = true;
    setNewYearAdminStatus("بنحفظ الصور العشرة…");
    try {
      const { error } = await db.from("site_content").upsert({
        content_key: NEW_YEAR_PHOTO_KEY,
        content_value: JSON.stringify(nyAdminSelection.map(photo => photo.id))
      }, { onConflict: "content_key" });
      if (error) throw error;
      try { sessionStorage.removeItem(NY_SEEN_SESSION_KEY); } catch (_) {}
      setNewYearAdminStatus("اتثبتت الصور العشرة بنجاح! لولا هتشوف نفس المجموعة دي ❤️");
    } catch (error) {
      console.error(error);
      setNewYearAdminStatus(error.message || "Could not save the selected photos.", true);
    } finally {
      button.disabled = nyAdminSelection.length !== 10;
    }
  }

  $("nyAdminReplaceBtn")?.addEventListener("click", replaceMarkedNewYearPhotos);
  $("nyAdminSaveBtn")?.addEventListener("click", saveNewYearPhotoSelection);

  // Six separate tree photos; the ten opening memories are permanently excluded.
  const NY_TREE_PHOTO_KEY = "new_year_2027_tree_photo_ids";
  let nyTreeCandidates = [];
  let nyTreeSelection = [];

  function setTreePhotoStatus(text, bad=false) {
    const status=$("nyTreePhotoStatus");
    if(!status)return;
    status.textContent=text;
    status.className=bad?"message error":"message";
  }

  async function loadNewYearTreePicker() {
    const holder=$("nyTreePhotoSlots");
    const save=$("nyTreeSaveBtn");
    if(!holder||!save)return;
    holder.innerHTML='<p class="loading">بنجهّز صور الشجرة…</p>';
    try {
      const {data:albums,error:albumsError}=await db.from("albums")
        .select("id,title").order("sort_order",{ascending:true,nullsFirst:false});
      if(albumsError)throw albumsError;
      const eligible=(albums||[]).filter(album=>(album.title||"").trim().toLowerCase()!=="first day");
      const titles=new Map(eligible.map(album=>[String(album.id),album.title||"Our memories"]));
      const albumIds=eligible.map(album=>album.id);
      const candidates=[];
      const pageSize=400;
      for(let offset=0;offset<100000;offset+=pageSize){
        const {data:batch,error}=await db.from("album_photos")
          .select("id,album_id,storage_path").in("album_id",albumIds)
          .order("id",{ascending:true}).range(offset,offset+pageSize-1);
        if(error)throw error;
        (batch||[]).forEach(photo=>{
          if(photo.id&&photo.storage_path&&titles.has(String(photo.album_id)))
            candidates.push({id:photo.id,path:photo.storage_path,albumTitle:titles.get(String(photo.album_id))});
        });
        if((batch||[]).length<pageSize)break;
      }
      const {data:settings,error:settingsError}=await db.from("site_content")
        .select("content_key,content_value")
        .in("content_key",["new_year_2027_photo_ids",NY_TREE_PHOTO_KEY]);
      if(settingsError)throw settingsError;
      const values=Object.fromEntries((settings||[]).map(row=>[row.content_key,row.content_value]));
      let openingIds=[];
      let savedTreeIds=[];
      try{openingIds=JSON.parse(values.new_year_2027_photo_ids||"[]");}catch(_){}
      try{savedTreeIds=JSON.parse(values[NY_TREE_PHOTO_KEY]||"[]");}catch(_){}
      if(!Array.isArray(openingIds)||openingIds.length!==10)
        throw new Error("العشر صور الافتتاحية مش متثبتة في قاعدة البيانات. ثبّتها الأول قبل صور الشجرة.");
      const openingSet=new Set(openingIds.map(String));
      nyTreeCandidates=candidates.filter(photo=>!openingSet.has(String(photo.id)));
      if(nyTreeCandidates.length<6)throw new Error("محتاجين ٦ صور إضافية غير العشر صور الافتتاحية.");
      const byId=new Map(nyTreeCandidates.map(photo=>[String(photo.id),photo]));
      nyTreeSelection=Array.isArray(savedTreeIds)&&savedTreeIds.length===6
        ?savedTreeIds.map(id=>byId.get(String(id))).filter(Boolean):[];
      if(nyTreeSelection.length!==6){
        nyTreeSelection=shufflePhotos(nyTreeCandidates).slice(0,6);
      }
      const signed=await signNewYearAdminPhotos(nyTreeSelection);
      if(signed.length!==6)throw new Error("في صور مقدرناش نفتحها. جرّب تحديث الصفحة.");
      nyTreeSelection=signed;
      holder.innerHTML="";
      nyTreeSelection.forEach((photo,index)=>{
        const card=document.createElement("article");
        card.className="ny-tree-admin-slot";
        const image=document.createElement("img");
        image.src=photo.signedUrl;
        image.alt="Tree memory "+(index+1);
        image.loading="eager";
        image.decoding="async";
        const label=document.createElement("label");
        label.textContent="صورة الشجرة "+(index+1);
        const select=document.createElement("select");
        select.className="ny-admin-source-select";
        select.dataset.slot=String(index);
        nyTreeCandidates.forEach(candidate=>{
          const option=document.createElement("option");
          option.value=String(candidate.id);
          option.textContent=candidate.albumTitle+" · "+String(candidate.id).slice(0,8);
          select.appendChild(option);
        });
        select.value=String(photo.id);
        select.addEventListener("change",async()=>{
          const value=select.value;
          const duplicate=[...holder.querySelectorAll("select")].some(other=>other!==select&&other.value===value);
          if(duplicate){select.value=String(nyTreeSelection[index].id);setTreePhotoStatus("اختار ٦ صور مختلفة، مينفعش نفس الصورة تتكرر.",true);return;}
          const chosen=nyTreeCandidates.find(item=>String(item.id)===value);
          try{
            const [preview]=await signNewYearAdminPhotos([chosen]);
            if(!preview)throw new Error("الصورة دي مش متاحة للعرض.");
            nyTreeSelection[index]=preview;
            image.src=preview.signedUrl;
            setTreePhotoStatus("الصورة اتغيرت. اضغط تثبيت صور الشجرة لحفظ الاختيارات.");
          }catch(error){setTreePhotoStatus(error.message||"تعذر عرض الصورة.",true);}
        });
        card.append(image,label,select);
        holder.appendChild(card);
      });
      save.disabled=false;
      setTreePhotoStatus("اختار الصور الستة وثبّتها. العشر صور الأولى مستبعدة تلقائيًا ❤️");
    }catch(error){
      console.error("Tree photo picker:",error);
      holder.innerHTML="";
      const message=document.createElement("p");
      message.className="error";
      message.textContent=error.message||"تعذر تحميل صور الشجرة.";
      holder.appendChild(message);
      save.disabled=true;
      setTreePhotoStatus(message.textContent,true);
    }
  }

  async function saveNewYearTreePhotos(){
    const button=$("nyTreeSaveBtn");
    if(!button)return;
    const selects=[...$("nyTreePhotoSlots").querySelectorAll("select")];
    const ids=selects.map(select=>select.value);
    if(ids.length!==6||new Set(ids).size!==6){
      setTreePhotoStatus("لازم تختار ٦ صور مختلفة.",true);
      return;
    }
    button.disabled=true;
    setTreePhotoStatus("بنثبت صور الشجرة…");
    try{
      const openingRow=await db.from("site_content").select("content_value")
        .eq("content_key","new_year_2027_photo_ids").maybeSingle();
      if(openingRow.error)throw openingRow.error;
      const openingIds=JSON.parse(openingRow.data?.content_value||"[]");
      if(!Array.isArray(openingIds)||openingIds.length!==10||ids.some(id=>openingIds.map(String).includes(String(id))))
        throw new Error("في صورة من صور الشجرة متكررة مع صور البداية. اختار صور مختلفة.");
      const {error}=await db.from("site_content").upsert({
        content_key:NY_TREE_PHOTO_KEY,
        content_value:JSON.stringify(ids)
      },{onConflict:"content_key"});
      if(error)throw error;
      setTreePhotoStatus("اتثبتت صور الشجرة الستة بنجاح 🎄❤️");
    }catch(error){
      console.error(error);
      setTreePhotoStatus(error.message||"تعذر حفظ صور الشجرة.",true);
    }finally{button.disabled=false;}
  }
  $("nyTreeSaveBtn")?.addEventListener("click",saveNewYearTreePhotos);

  async function roleFor(userId) {
    const { data, error } = await db.from("user_roles").select("role").eq("user_id",userId).maybeSingle();
    if (error) throw error; return data?.role || null;
  }
  function message(text, bad=false) { $("formMessage").textContent=text; $("formMessage").className=bad?"message error":"message success"; }
  function slug(text) { return text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "memory"; }
  async function refresh() {
   const { data, error } = await db
  .from("albums")
  .select("id,title,event_date,story,created_at,sort_order,album_photos(id,storage_path)")
  .order("sort_order", { ascending: true, nullsFirst: false })
  .order("created_at", { ascending: false });
    if (error) { $("adminAlbums").textContent="Could not load albums."; console.error(error); return; }
    albumsCache = data || [];
$("albumCount").textContent = `${albumsCache.length} albums`;

    const list=$("adminAlbums"); list.innerHTML="";
    if (!albumsCache.length) {
  list.innerHTML = '<p class="muted arabic" dir="rtl">لسه مفيش ألبومات. ابدأ بأول ذكرى ❤️</p>';
  await loadAdminVideos();
  return;
}
  for (const a of albumsCache) {
  const row = document.createElement("div");
  row.className = "admin-album-row";
  row.draggable = true;
  row.dataset.albumId = a.id;
  row.style.cursor = "grab";

  row.addEventListener("dragstart", e => {
    row.classList.add("dragging");
    e.dataTransfer.setData("text/plain", a.id);
    e.dataTransfer.effectAllowed = "move";
  });

  row.addEventListener("dragend", () => {
    row.classList.remove("dragging");
  });

  row.addEventListener("dragover", e => {
    e.preventDefault();
    const dragging = list.querySelector(".dragging");
    if (!dragging || dragging === row) return;

    const rect = row.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
    list.insertBefore(dragging, after ? row.nextSibling : row);
  });

  const info = document.createElement("div");
  const h = document.createElement("strong");
  h.textContent = a.title;

  const p = document.createElement("p");
 p.textContent = `${a.event_date || "No date"} · ${(a.album_photos || []).length} photos`;

  info.append(h, p);

  const actions = document.createElement("div");
  actions.className = "row-actions";

  const edit = document.createElement("button");
  edit.className = "secondary-btn small-btn";
  edit.textContent = "Edit";
  edit.onclick = () => editAlbum(a);

  const del = document.createElement("button");
  del.className = "danger-btn small-btn";
  del.textContent = "Delete";
  del.onclick = () => deleteAlbum(a);

  actions.append(edit, del);
  row.append(info, actions);
  list.append(row);
}
 await loadAdminVideos();
  }
  async function saveAlbumOrder() {
  const btn = $("saveAlbumOrderBtn");
  const status = $("albumOrderMessage");
  const rows = Array.from(
    $("adminAlbums").querySelectorAll(".admin-album-row")
  );

  btn.disabled = true;
  status.textContent = "Saving order…";
  status.className = "message";

  try {
    for (let i = 0; i < rows.length; i++) {
      const { error } = await db
        .from("albums")
        .update({ sort_order: i })
        .eq("id", rows[i].dataset.albumId);

      if (error) throw error;
    }

    status.textContent = "Album order saved! ❤️";
    status.className = "message success";

    await refresh();
  } catch (err) {
    console.error(err);
    status.textContent = err.message || "Could not save album order.";
    status.className = "message error";
  } finally {
    btn.disabled = false;
  }
}

$("saveAlbumOrderBtn").addEventListener("click", saveAlbumOrder);
function editAlbum(a) {
  $("albumId").value = a.id;
  $("title").value = a.title;
  $("eventDate").value = a.event_date || "";
  $("story").value = a.story || "";

  $("formHeading").textContent = "Edit memory album";
  $("saveBtn").textContent = "Save changes";
  $("cancelEdit").classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
}
 function resetForm() {
  $("albumForm").reset();
  $("albumId").value = "";
  $("formHeading").textContent = "Create a memory album";

  $("saveBtn").textContent = "Save album";
  $("cancelEdit").classList.add("hidden");

  renderPhotoSelection();
}
  $("cancelEdit").addEventListener("click",resetForm);
  function renderPhotoSelection() {
    const holder = $("selectedFiles");
    const files = Array.from($("photos").files || []);
    holder.innerHTML = "";
    if (!files.length) {
      holder.innerHTML = '<p class="hint">No photos selected yet.</p>';
      return;
    }
    const count = document.createElement("p");
    count.className = "selection-count";
    count.textContent = `${files.length} photo(s) selected`;
    holder.appendChild(count);
    const grid = document.createElement("div");
    grid.className = "selected-photo-grid";
    files.forEach((file, index) => {
      const card = document.createElement("div");
      card.className = "selected-photo-card";
      const img = document.createElement("img");
      const url = URL.createObjectURL(file);
      img.src = url;
      img.alt = file.name;
      img.onload = () => URL.revokeObjectURL(url);
      const name = document.createElement("span");
      name.textContent = file.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-selected-photo";
      remove.setAttribute("aria-label", `Remove ${file.name}`);
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        const transfer = new DataTransfer();
        Array.from($("photos").files).forEach((f, i) => {
          if (i !== index) transfer.items.add(f);
        });
        $("photos").files = transfer.files;
        renderPhotoSelection();
      });
      card.append(img, name, remove);
      grid.appendChild(card);
    });
    holder.appendChild(grid);
  }
  $("photos").addEventListener("change", renderPhotoSelection);
 
  let videoPreviewUrls = [];

  function waitForMediaEvent(media, successEvent, failureMessage) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error("Video preview timed out.")), 25000);
      function cleanup() {
        clearTimeout(timer);
        media.removeEventListener(successEvent, onSuccess);
        media.removeEventListener("error", onError);
      }
      function finish(error) {
        cleanup();
        error ? reject(error) : resolve();
      }
      function onSuccess() { finish(); }
      function onError() { finish(new Error(failureMessage || "This video format could not be previewed in this browser.")); }
      media.addEventListener(successEvent, onSuccess, { once: true });
      media.addEventListener("error", onError, { once: true });
    });
  }

  async function makeVideoThumbnail(source, isRemote = false) {
    let objectUrl = null;
    let sourceUrl = source;
    if (source instanceof Blob) {
      objectUrl = URL.createObjectURL(source);
      sourceUrl = objectUrl;
    }
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    if (isRemote) video.crossOrigin = "anonymous";
    try {
      const metadataReady = waitForMediaEvent(video, "loadedmetadata", "Could not read this video's metadata. The format may not be supported by this browser.");
      video.src = sourceUrl;
      video.load();
      await metadataReady;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      if (!duration || !video.videoWidth) throw new Error("This video has no readable frames.");
      const candidates = [...new Set([duration * .12, duration * .28, duration * .48, duration * .68].map(t => Math.min(Math.max(t, .15), Math.max(.15, duration - .15))))];
      let lastError;
      for (const seekTo of candidates) {
        try {
          if (Math.abs(video.currentTime - seekTo) > .05) {
            const seekReady = waitForMediaEvent(video, "seeked", "Could not seek to a preview frame.");
            video.currentTime = seekTo;
            await seekReady;
          } else if (video.readyState < 2) {
            await waitForMediaEvent(video, "loadeddata", "Could not read a frame from this video.");
          }
          if (video.requestVideoFrameCallback) await new Promise(resolve => video.requestVideoFrameCallback(() => resolve()));
          await new Promise(resolve => setTimeout(resolve, 120));
          const width = video.videoWidth, height = video.videoHeight;
          const scale = Math.min(1, 720 / Math.max(width, height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(width * scale));
          canvas.height = Math.max(1, Math.round(height * scale));
          const context = canvas.getContext("2d", { willReadFrequently: true });
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          let total = 0, bright = 0;
          for (let i = 0; i < pixels.length; i += 16) {
            const lum = (pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722);
            total += lum;
            if (lum > 24) bright++;
          }
          const samples = Math.ceil(pixels.length / 16);
          if ((total / samples) < 9 || (bright / samples) < .012) throw new Error("This frame is too dark; trying another moment.");
          const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .86));
          if (!blob) throw new Error("Could not create the preview image.");
          return blob;
        } catch (err) { lastError = err; }
      }
      throw lastError || new Error("No clear preview frame could be created.");
    } finally {
      video.removeAttribute("src");
      video.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  }

  function clearVideoPreviewUrls() {
    videoPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    videoPreviewUrls = [];
  }

  $("videoFile").addEventListener("change", () => {
    const files = Array.from($("videoFile").files || []);
    const holder = $("videoPreview");
    holder.innerHTML = "";
    clearVideoPreviewUrls();
    if (!files.length) return;

    const list = document.createElement("div");
    list.className = "selected-video-grid";
    files.forEach(file => {
      const item = document.createElement("div");
      item.className = "selected-video-item selected-video-editor";
      const name = document.createElement("strong");
      name.textContent = file.name;
      const size = document.createElement("span");
      size.textContent = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
      const url = URL.createObjectURL(file);
      videoPreviewUrls.push(url);
      const preview = document.createElement("video");
      preview.src = url;
      preview.controls = true;
      preview.playsInline = true;
      preview.preload = "metadata";
      item.append(name, size, preview);
      list.appendChild(item);
    });
    const count = document.createElement("p");
    count.className = "selection-count";
    count.textContent = `${files.length} video${files.length === 1 ? "" : "s"} selected`;
    holder.append(count, list);
  });

  async function uploadPhoto(file, albumId, index) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${albumId}/${Date.now()}-${index}.${ext}`;

    const { error: upErr } = await db.storage.from(BUCKET).upload(path, file, {
      upsert: false,
      contentType: file.type || "image/jpeg"
    });

    if (upErr) throw upErr;

    const { error: dbErr } = await db.from("album_photos").insert({
      album_id: albumId,
      storage_path: path,
      sort_order: index
    });

    if (dbErr) {
      await db.storage.from(BUCKET).remove([path]);
      throw dbErr;
    }
  }

  async function uploadVideo(file, index, total) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!file.type.startsWith("video/") && !["mp4", "mov", "m4v", "webm"].includes(ext)) throw new Error(`${file.name}: Please choose a video file.`);
    // Upload the original video unchanged; trimming has been removed.
    const uploadFile = file;
    const outputExt = uploadFile.type.includes("webm") ? "webm" : uploadFile.type.includes("quicktime") ? "mov" : (ext === "m4v" ? "m4v" : "mp4");
    const safeName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "-");
    const unique = `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`;
    const path = `videos/${unique}-${safeName}.${outputExt}`;
    const contentType = uploadFile.type || (outputExt === "mov" ? "video/quicktime" : outputExt === "webm" ? "video/webm" : "video/mp4");
    let thumbnailPath = null;
    try {
      const thumbnailBlob = await makeVideoThumbnail(uploadFile);
      thumbnailPath = `videos/thumbnails/${unique}.jpg`;
      const { error: thumbError } = await db.storage.from(VIDEO_BUCKET).upload(thumbnailPath, thumbnailBlob, { upsert: false, contentType: "image/jpeg", cacheControl: "31536000" });
      if (thumbError) throw thumbError;
    } catch (thumbError) { console.warn(`Preview could not be created for ${file.name}:`, thumbError); thumbnailPath = null; }
    const { error: uploadError } = await db.storage.from(VIDEO_BUCKET).upload(path, uploadFile, { upsert: false, contentType, cacheControl: "3600" });
    if (uploadError) { if (thumbnailPath) await db.storage.from(VIDEO_BUCKET).remove([thumbnailPath]); throw uploadError; }
    const { error: saveError } = await db.from("album_videos").insert({
      album_id: null, storage_path: path, thumbnail_storage_path: thumbnailPath,
      title: file.name.replace(/\.[^.]+$/, "") || `Memory ${index + 1}`,
      description: $("videoDescription").value.trim() || null, show_in_section: true
    });
    if (saveError) { await db.storage.from(VIDEO_BUCKET).remove([path, ...(thumbnailPath ? [thumbnailPath] : [])]); throw saveError; }
  }


  async function loadAdminVideos() {
    const holder = $("adminVideos");
    holder.innerHTML = '<p class="loading">Loading videos...</p>';

    const { data, error } = await db.from("album_videos")
      .select("id,storage_path,thumbnail_storage_path,title,description,created_at")
      .order("created_at", { ascending: false });

    if (error) {
      holder.textContent = "Could not load videos.";
      console.error(error);
      return;
    }

    holder.innerHTML = "";
    if (!data || !data.length) {
      holder.innerHTML = '<p class="muted">No videos uploaded yet.</p>';
      return;
    }

    for (const video of data) {
      const row = document.createElement("div");
      row.className = "admin-video-row";
      if (video.thumbnail_storage_path) {
        const image = document.createElement("img");
        image.className = "admin-video-thumb";
        try { image.src = await (async () => {
          const { data: signed, error: signedError } = await db.storage.from(VIDEO_BUCKET).createSignedUrl(video.thumbnail_storage_path, 3600);
          if (signedError) throw signedError;
          return signed.signedUrl;
        })(); } catch (_) { image.alt = "Preview unavailable"; }
        image.alt = "Video preview";
        row.appendChild(image);
      } else {
        const missing = document.createElement("div");
        missing.className = "admin-video-thumb admin-video-thumb-missing";
        missing.textContent = "♡";
        row.appendChild(missing);
      }

      const info = document.createElement("div");
      info.className = "admin-video-info";
      const details = document.createElement("p");
      details.textContent = video.thumbnail_storage_path ? "In the video album" : "Preview image not created yet";
      info.append(details);
      if (video.description) {
        const desc = document.createElement("p");
        desc.textContent = video.description;
        info.appendChild(desc);
      }

      const del = document.createElement("button");
      del.className = "danger-btn small-btn";
      del.textContent = "Delete";
      del.onclick = () => deleteVideo(video);
      row.append(info, del);
      holder.appendChild(row);
    }
  }

  async function deleteVideo(video) {
    if (!confirm("Delete this video? This cannot be undone.")) return;
    try {
      const paths = [video.storage_path];
      if (video.thumbnail_storage_path) paths.push(video.thumbnail_storage_path);
      const { error: storageError } = await db.storage.from(VIDEO_BUCKET).remove(paths);
      if (storageError) throw storageError;
      const { error: dbError } = await db.from("album_videos").delete().eq("id", video.id);
      if (dbError) throw dbError;
      await loadAdminVideos();
    } catch (err) {
      console.error(err);
      alert(err.message || "Could not delete video.");
    }
  }

  async function loadAdminMusic() {
    const holder = $("adminMusic");
    if (!holder) return;

    holder.innerHTML = '<p class="loading">Loading songs...</p>';

    const { data, error } = await db
      .from("site_music")
      .select("id,title,storage_path,sort_order,created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      holder.textContent = "Could not load songs.";
      return;
    }

    holder.innerHTML = "";

    if (!data || !data.length) {
      holder.innerHTML = '<p class="muted">No songs uploaded yet.</p>';
      return;
    }

    for (const song of data) {
      const row = document.createElement("div");
      row.className = "admin-album-row";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = song.title || "Our Song";

      const details = document.createElement("p");
      details.textContent = "Standalone song · Our Music";

      info.append(title, details);

      const del = document.createElement("button");
      del.className = "danger-btn small-btn";
      del.textContent = "Delete";
      del.onclick = () => deleteSiteMusic(song);

      row.append(info, del);
      holder.appendChild(row);
    }
  }

  async function deleteSiteMusic(song) {
    if (!confirm(`Delete "${song.title}" from Our Music?`)) return;

    const status = $("musicMessage");

    try {
      status.textContent = "Deleting song...";

      const { error: dbError } = await db
        .from("site_music")
        .delete()
        .eq("id", song.id);

      if (dbError) throw dbError;

      const { error: storageError } = await db.storage
        .from(BUCKET)
        .remove([song.storage_path]);

      if (storageError) {
        console.error(storageError);
        status.textContent = "Song removed from library, but its file could not be deleted.";
        status.className = "message error";
        await loadAdminMusic();
        return;
      }

      status.textContent = "Song deleted successfully ❤️";
      status.className = "message success";

      await loadAdminMusic();
    } catch (err) {
      console.error(err);
      status.textContent = err.message || "Could not delete song.";
      status.className = "message error";
    }
  }

  $("musicForm").addEventListener("submit", async e => {
    e.preventDefault();

    const button = $("saveMusicBtn");
    const status = $("musicMessage");
    const file = $("musicFile").files[0];
    
    if (!file) {
      status.textContent = "Please choose an MP3 file.";
      status.className = "message error";
      return;
    }

    if (!(file.type === "audio/mpeg" || file.name.toLowerCase().endsWith(".mp3"))) {
      status.textContent = "Please choose an MP3 file.";
      status.className = "message error";
      return;
    }

    button.disabled = true;
    status.textContent = "Uploading song... Please wait.";
    status.className = "message";

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `site-music/${Date.now()}-${safeName}`;

    try {
      const { error: uploadError } = await db.storage
        .from(BUCKET)
        .upload(path, file, {
          upsert: false,
          contentType: "audio/mpeg"
        });

      if (uploadError) throw uploadError;

      const { error: saveError } = await db
        .from("site_music")
        .insert({
          title: file.name.replace(/\.[^/.]+$/, ""),
          storage_path: path,
          sort_order: Math.floor(Date.now() / 1000)
        });

      if (saveError) {
        await db.storage.from(BUCKET).remove([path]);
        throw saveError;
      }

      status.textContent = "Song uploaded successfully! ❤️";
      status.className = "message success";

      $("musicForm").reset();

      await loadAdminMusic();
    } catch (err) {
      console.error(err);
      status.textContent = err.message || "Could not upload song.";
      status.className = "message error";
    } finally {
      button.disabled = false;
    }
  });

  $("videoForm").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = $("saveVideoBtn");
    const status = $("videoMessage");
    const files = Array.from($("videoFile").files || []);
    if (!files.length) {
      status.textContent = "Please choose at least one video.";
      status.className = "message error";
      return;
    }

    btn.disabled = true;
    let uploaded = 0;
    const failed = [];
    for (let i = 0; i < files.length; i++) {
      status.textContent = `Uploading video ${i + 1} of ${files.length}: ${files[i].name}`;
      try {
        await uploadVideo(files[i], i, files.length);
        uploaded++;
      } catch (err) {
        console.error(err);
        failed.push(`${files[i].name}: ${err.message || "Upload failed"}`);
      }
    }

    status.textContent = `${uploaded} of ${files.length} video(s) uploaded successfully.${failed.length ? ` Failed: ${failed.join(" | ")}` : " ❤️"}`;
    status.className = failed.length ? "message error" : "message success";
    if (!failed.length) {
      $("videoForm").reset();
      $("videoPreview").innerHTML = "";
      clearVideoPreviewUrls();
    }
    await loadAdminVideos();
    btn.disabled = false;
  });


  $("albumForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("saveBtn").disabled = true;
    message("Saving your memory…");

    try {
      const id = $("albumId").value;

      const payload = {
        title: $("title").value.trim(),
        event_date: $("eventDate").value || null,
        story: $("story").value.trim() || null
      };

      let albumId = id;

      if (id) {
        const { error } = await db.from("albums").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await db.from("albums").insert(payload).select("id").single();
        if (error) throw error;
        albumId = data.id;
      }

      const files = Array.from($("photos").files);
      for (let i = 0; i < files.length; i++) {
        await uploadPhoto(files[i], albumId, i);
      }

      const { data: photoRows } = await db.from("album_photos")
        .select("storage_path,sort_order")
        .eq("album_id", albumId)
        .order("sort_order")
        .limit(1);

      if (photoRows?.[0]) {
        await db.from("albums").update({
          cover_path: photoRows[0].storage_path
        }).eq("id", albumId);
      }

      message("Saved! Your memory is now in the collection. ❤️");
      resetForm();
      await refresh();

    } catch (err) {
      console.error(err);
      message(err.message || "Could not save. Check your connection and policies.", true);
    } finally {
      $("saveBtn").disabled = false;
    }
  });

 
  async function deleteAlbum(a) {
    if (!confirm(`Delete "${a.title}" and all its photos? This cannot be undone.`)) {
      return;
    }

    try {
      message("Deleting album and its records…");

      // Get all photo records
      const { data: photos, error: photosError } = await db
        .from("album_photos")
        .select("id,storage_path")
        .eq("album_id", a.id);

      if (photosError) throw photosError;

      // Get videos attached to this album
      const { data: videos, error: videosError } = await db
        .from("album_videos")
        .select("id,storage_path")
        .eq("album_id", a.id);

      if (videosError) throw videosError;

      // Delete photo records from database
      const { error: deletePhotosError } = await db
        .from("album_photos")
        .delete()
        .eq("album_id", a.id);

      if (deletePhotosError) throw deletePhotosError;

      // Keep videos, but detach them from this album
      const { error: detachVideosError } = await db
        .from("album_videos")
        .update({ album_id: null })
        .eq("album_id", a.id);

      if (detachVideosError) throw detachVideosError;

      // Delete the album itself
      const { error: deleteAlbumError } = await db
        .from("albums")
        .delete()
        .eq("id", a.id);

      if (deleteAlbumError) throw deleteAlbumError;
      // Remove photo files from Storage
      const storagePaths = [
        ...(photos || []).map(p => p.storage_path)
      ].filter(Boolean);

      if (storagePaths.length) {
        const { error: storageError } = await db.storage
          .from(BUCKET)
          .remove(storagePaths);

        if (storageError) {
          console.error("Album deleted, but some storage files remain:", storageError);
          message("Album deleted, but some files could not be removed.", true);
          await refresh();
          return;
        }
      }

      await refresh();
      message("Album deleted successfully ❤️");

    } catch (err) {
      console.error("Delete album error:", err);
      message(err.message || "Could not delete album.", true);
    }
  }

  $("logoutBtn").addEventListener("click", async () => {
    await db.auth.signOut();
    location.href = "index.html";
  });
  (async () => {
    const { data } = await db.auth.getSession();

    if (!data.session?.user) {
      location.href = "index.html";
      return;
    }

    try {
      const role = await roleFor(data.session.user.id);

      if (role !== "admin") {
        alert("Admin access only.");
        location.href = "index.html";
        return;
      }

      await loadEditableContent();
await loadLoveLetterSettings();
// Let the rest of Admin Studio open while the photo picker loads in the background.
loadNewYearPhotoPicker();
renderPhotoSelection();
await refresh();
await loadAdminMusic();

    } catch (e) {
      console.error(e);
      alert("Could not verify admin access.");
      location.href = "index.html";
    }
  })();

})();
