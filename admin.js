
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


  let selectedTreePhotoIds = [];
  let treeUploadedPhotos = [];
  let treeAlbumPage = 0;
  const TREE_PHOTOS_PER_PAGE = 12;
  let treePhotoSettingsLoaded = false;

  function updateTreePhotoCount() {
    $("treePhotoCount").textContent = selectedTreePhotoIds.length + " / 12 selected";
  }

  function addTreePhotoChoice(value, url, caption) {
    const grid = $("treePhotoChoices").querySelector(".tree-photo-choice-grid");
    if (!grid) return;
    const label = document.createElement("label");
    label.className = "tree-photo-choice";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = value;
    checkbox.checked = selectedTreePhotoIds.includes(value);
    const image = document.createElement("img");
    image.alt = "Christmas tree photo";
    image.src = url;
    image.loading = "lazy";
    image.decoding = "async";
    const name = document.createElement("span");
    name.textContent = caption;
    checkbox.addEventListener("change", () => {
      if (checkbox.checked && selectedTreePhotoIds.length >= 12) {
        checkbox.checked = false;
        $("treePhotoStatus").textContent = "اختار 12 صورة بالكتير للشجرة.";
        $("treePhotoStatus").className = "message error";
        return;
      }
      if (checkbox.checked) selectedTreePhotoIds.push(value);
      else selectedTreePhotoIds = selectedTreePhotoIds.filter(item => item !== value);
      updateTreePhotoCount();
      $("treePhotoStatus").textContent = "";
      $("treePhotoStatus").className = "message";
    });
    label.append(checkbox, image, name);
    grid.appendChild(label);
  }

  async function loadTreePhotoChoices() {
    const holder = $("treePhotoChoices");
    if (!holder) return;
    holder.innerHTML = '<p class="loading">Loading memory photos…</p>';
    try {
      if (!treePhotoSettingsLoaded) {
        const { data: setting, error: settingError } = await db.from("site_content")
          .select("content_value").eq("content_key", "new_year_tree_photo_ids").maybeSingle();
        if (settingError) throw settingError;
        try {
          const saved = JSON.parse(setting?.content_value || "[]");
          selectedTreePhotoIds = Array.isArray(saved) ? saved.map(String).slice(0, 12) : [];
        } catch (_) { selectedTreePhotoIds = []; }
        treePhotoSettingsLoaded = true;
      }
      const filter = $("treeAlbumFilter");
      if (filter && !filter.dataset.ready) {
        for (const album of albumsCache) {
          const option = document.createElement("option");
          option.value = String(album.id);
          option.textContent = album.title;
          filter.appendChild(option);
        }
        filter.dataset.ready = "true";
      }
      const albumId = filter?.value || "";
      let photoQuery = db.from("album_photos")
        .select("id,storage_path,album_id", { count: "exact" })
        .order("sort_order", { ascending: true });
      if (albumId) photoQuery = photoQuery.eq("album_id", albumId);
      const from = treeAlbumPage * TREE_PHOTOS_PER_PAGE;
      const to = from + TREE_PHOTOS_PER_PAGE - 1;
      const { data: photos, count, error: photoError } = await photoQuery.range(from, to);
      if (photoError) throw photoError;

      const albumNames = new Map(albumsCache.map(album => [String(album.id), album.title]));
      treeUploadedPhotos = selectedTreePhotoIds.filter(value => value.startsWith("storage:")).map(value => value.slice(8));
      const pagePhotos = photos || [];
      const paths = [...pagePhotos.map(photo => photo.storage_path), ...treeUploadedPhotos];
      let signedRows = [];
      if (paths.length) {
        // Prefer small WebP thumbnails to avoid downloading full-resolution originals.
        const optimized = await db.storage.from(BUCKET).createSignedUrls(paths, 3600, {
          transform: { width: 240, height: 240, quality: 45 }
        });
        if (!optimized.error) {
          signedRows = optimized.data || [];
        } else {
          // Keep the picker usable on Supabase plans/projects without image transformations.
          console.warn("Image transformations unavailable; using original images:", optimized.error);
          const originals = await db.storage.from(BUCKET).createSignedUrls(paths, 3600);
          if (originals.error) throw originals.error;
          signedRows = originals.data || [];
        }
      }
      const signedByPath = new Map((signedRows || []).map(row => [row.path, row.signedUrl]));

      holder.innerHTML = "";
      const grid = document.createElement("div");
      grid.className = "tree-photo-choice-grid";
      holder.appendChild(grid);
      for (const photo of pagePhotos) {
        const url = signedByPath.get(photo.storage_path);
        if (url) addTreePhotoChoice(String(photo.id), url, albumNames.get(String(photo.album_id)) || "Memory album");
      }
      for (const path of treeUploadedPhotos) {
        const url = signedByPath.get(path);
        if (url) addTreePhotoChoice("storage:" + path, url, "From your gallery");
      }
      if (!grid.children.length) holder.innerHTML = '<p class="muted arabic" dir="rtl">مفيش صور في الاختيار ده. جرّب ألبوم تاني ❤️</p>';

      const total = count || 0;
      const pages = Math.max(1, Math.ceil(total / TREE_PHOTOS_PER_PAGE));
      $("treePhotoPageInfo").textContent = total ? `Page ${treeAlbumPage + 1} of ${pages} · ${total} photos` : "No album photos";
      $("treePhotoPrevBtn").disabled = treeAlbumPage <= 0;
      $("treePhotoNextBtn").disabled = treeAlbumPage + 1 >= pages;
      updateTreePhotoCount();
    } catch (error) {
      console.error("Tree photo choices failed:", error);
      holder.innerHTML = '<p class="error">Could not load photos for the tree.</p>';
    }
  }

  $("treeAlbumFilter").addEventListener("change", () => {
    treeAlbumPage = 0;
    loadTreePhotoChoices();
  });
  $("treePhotoPrevBtn").addEventListener("click", () => {
    if (treeAlbumPage > 0) { treeAlbumPage--; loadTreePhotoChoices(); }
  });
  $("treePhotoNextBtn").addEventListener("click", () => {
    treeAlbumPage++;
    loadTreePhotoChoices();
  });

  $("treeGalleryFiles").addEventListener("change", async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const status = $("treePhotoStatus");
    const button = $("saveTreePhotosBtn");
    event.target.disabled = true;
    button.disabled = true;
    const failed = [];
    try {
      for (const file of files) {
        if (!file.type.startsWith("image/")) { failed.push(file.name + ": not an image"); continue; }
        if (file.size > 12 * 1024 * 1024) { failed.push(file.name + ": larger than 12 MB"); continue; }
        if (selectedTreePhotoIds.length >= 12) { failed.push(file.name + ": the 12-photo limit is reached"); continue; }
        status.textContent = "Uploading " + file.name + "…";
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const safeName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 45);
        const path = "new-year-tree/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-" + safeName + "." + ext;
        const { error: uploadError } = await db.storage.from(BUCKET).upload(path, file, {
          upsert: false, contentType: file.type || "image/jpeg", cacheControl: "31536000"
        });
        if (uploadError) throw uploadError;
        treeUploadedPhotos.push(path);
        selectedTreePhotoIds.push("storage:" + path);
        const { data: signed, error: signedError } = await db.storage.from(BUCKET).createSignedUrl(path, 3600);
        if (signedError) throw signedError;
        if (!$("treePhotoChoices").querySelector(".tree-photo-choice-grid")) {
          $("treePhotoChoices").innerHTML = '<div class="tree-photo-choice-grid"></div>';
        }
        addTreePhotoChoice("storage:" + path, signed.signedUrl, "From your gallery");
        updateTreePhotoCount();
      }
      status.textContent = failed.length ? "Some photos were skipped: " + failed.join(" | ") : "Photos uploaded and selected. Press Save tree photos ❤️";
      status.className = failed.length ? "message error" : "message success";
    } catch (error) {
      console.error("Tree gallery upload failed:", error);
      status.textContent = error.message || "Could not upload the selected photos. Check Storage permissions.";
      status.className = "message error";
    } finally {
      event.target.value = "";
      event.target.disabled = false;
      button.disabled = false;
    }
  });

  $("saveTreePhotosBtn").addEventListener("click", async () => {
    const button = $("saveTreePhotosBtn");
    const status = $("treePhotoStatus");
    button.disabled = true;
    status.textContent = "Saving selected photos…";
    status.className = "message";
    try {
      const checked = [...new Set(selectedTreePhotoIds)];
      if (checked.length > 12) throw new Error("Choose up to 12 photos.");
      const { error } = await db.from("site_content").upsert({
        content_key: "new_year_tree_photo_ids",
        content_value: JSON.stringify(checked)
      }, { onConflict: "content_key" });
      if (error) throw error;
      selectedTreePhotoIds = checked;
      updateTreePhotoCount();
      status.textContent = "Christmas tree photos saved ❤️";
      status.className = "message success";
    } catch (error) {
      console.error(error);
      status.textContent = error.message || "Could not save the selected photos.";
      status.className = "message error";
    } finally {
      button.disabled = false;
    }
  });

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
  await loadTreePhotoChoices();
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
    await loadTreePhotoChoices();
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
