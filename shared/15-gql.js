  // ================================================================ ORTAK: Instagram GraphQL istemcisi (panel + izleyici)
  // Instagram web REST uçlarını birer birer GraphQL'e taşıyor (DM Ekim, takip Kasım, profil Aralık 2026).
  // Sorgu kimlikleri (doc_id) Instagram'ın web istemcisinden alındı. Instagram bunları değiştirirse
  // capture/00-capture.js, ilgili sayfa Instagram görünümünde bir kez açıldığında güncel kimlikleri kendiliğinden
  // öğrenir (igd_gql_docs). Oturum anahtarları yalnızca bellekteki şablondan gelir.
  const GQL_DEFAULTS = {
    PolarisDirectInboxQuery: { doc_id: "27909866362025854", vars: {
      __relay_internal__pv__IGDIsProfessionalAccountGKrelayprovider: true,
      __relay_internal__pv__IGDPinnedThreadsRenderEnabledGKrelayprovider: true,
      __relay_internal__pv__IGDMaxUnreadMessagesCountrelayprovider: 9,
      __relay_internal__pv__IGDThreadListActionsEnabledGKrelayprovider: true } },
    IGDThreadDetailQuery: { doc_id: "29613940454875963", vars: {
      __relay_internal__pv__IGDEnableOffMsysChatThemesQErelayprovider: false,
      __relay_internal__pv__IGDInitialMessagePageCountrelayprovider: 20 } },
    IGDMessageUnsendDialogOffMsysMutation: { doc_id: "26948700068153789", vars: {} },
    IGDInboxInfoDeleteThreadDialogOffMsysMutation: { doc_id: "35352443081068612", vars: {} },
    // Takip et / bırak (Instagram web istemcisinden, 8 Kasım 2026)
    usePolarisFollowMutation: { doc_id: "26508036048874888", vars: {} },
    usePolarisUnfollowMutation: { doc_id: "27789106940691111", vars: {} },
    // Profil: takipçi sayısı ve "seni takip ediyor mu" (Instagram web istemcisinden, 3 Aralık 2026)
    PolarisProfilePageContentQuery: { doc_id: "40158838120366999", vars: {
      enable_integrity_filters: true,
      __relay_internal__pv__PolarisCannesGuardianExperienceEnabledrelayprovider: false,
      __relay_internal__pv__PolarisCASB976ProfileEnabledrelayprovider: false,
      __relay_internal__pv__PolarisProfileInformTreatmentBannerEnabledrelayprovider: false,
      __relay_internal__pv__PolarisWebSchoolsEnabledrelayprovider: false,
      __relay_internal__pv__PolarisProfileRingsGradientEnabledrelayprovider: false,
      __relay_internal__pv__PolarisRepostsConsumptionEnabledrelayprovider: false,
      __relay_internal__pv__PolarisShortDramaEnabledrelayprovider: false } },
    IGDThreadListProfessionalOffMsysPaginationQuery: { doc_id: "28415566141432177", vars: {
      system_folder: "INBOX",
      __relay_internal__pv__IGDPinnedThreadsRenderEnabledGKrelayprovider: true,
      __relay_internal__pv__IGDMaxUnreadMessagesCountrelayprovider: 9,
      __relay_internal__pv__IGDThreadListActionsEnabledGKrelayprovider: true } },
  };
  const GQL_HINT = "Instagram görünümüne geçip ilgili sayfayı (DM kutusu, bir profil) bir kez açarsan uygulama Instagram'ın güncel sorgu kimliklerini öğrenir; sonra yeniden dene.";
  const gqlDocs = () => Object.assign({}, GQL_DEFAULTS, lsJSON("igd_gql_docs", {}));
  function gqlErr(msg, unavailable) { const e = new Error(msg); if (unavailable) e.gqlUnavailable = true; return e; }
  function uuid4() {
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  // İstek şablonu: Instagram'ın kendi son GraphQL isteği (bellekte). Yoksa sayfadaki anahtarlardan asgari şablon kurulur.
  async function gqlTemplate() {
    for (let i = 0; i < 20 && !window.__igdGql; i++) await sleep(250);
    if (window.__igdGql) return { params: new URLSearchParams(window.__igdGql.params), headers: window.__igdGql.headers || {} };
    const html = document.documentElement.innerHTML;
    const dtsg = (html.match(/"DTSGInitialData",\[\],\{"token":"([^"]+)"/) || [])[1];
    const lsd = (html.match(/"LSD",\[\],\{"token":"([^"]+)"/) || [])[1];
    if (!dtsg || !lsd) throw gqlErr("Instagram oturum anahtarları bulunamadı. Instagram görünümünde sayfayı bir kez yenileyip tekrar dene.", true);
    let sum = 0; for (const ch of dtsg) sum += ch.charCodeAt(0);
    return { params: new URLSearchParams({ __a: "1", __user: "0", __comet_req: "7", fb_dtsg: dtsg, lsd, jazoest: "2" + sum }), headers: {} };
  }

  async function gql(name, vars) {
    const doc = gqlDocs()[name];
    if (!doc) throw gqlErr(`Instagram sorgusu bilinmiyor (${name}). ${GQL_HINT}`, true);
    const tpl = await gqlTemplate();
    const p = tpl.params;
    ["fb_api_analytics_tags", "qpl_active_flow_ids", "__crn"].forEach((k) => p.delete(k));
    p.set("fb_api_caller_class", "RelayModern");
    p.set("fb_api_req_friendly_name", name);
    p.set("server_timestamps", "true");
    p.set("variables", JSON.stringify(vars));
    p.set("doc_id", doc.doc_id);
    const headers = {
      "content-type": "application/x-www-form-urlencoded",
      "x-fb-friendly-name": name,
      "x-ig-app-id": tpl.headers["x-ig-app-id"] || APP_ID,
      "x-fb-lsd": p.get("lsd") || tpl.headers["x-fb-lsd"] || "",
      "x-asbd-id": tpl.headers["x-asbd-id"] || "359341",
      "x-csrftoken": getCookie("csrftoken") || "",
    };
    const doFetch = window.__igdNativeFetch || fetch;
    let res;
    for (let attempt = 0; attempt < 4; attempt++) {
      try { res = await doFetch("https://www.instagram.com/api/graphql", { method: "POST", headers, body: p.toString(), credentials: "include" }); }
      catch (e) { await sleep(2000); continue; }
      if (res.status === 429) { if (typeof setStatus === "function") setStatus("hız limiti — 30 sn bekleniyor"); await sleep(30000); continue; }
      break;
    }
    if (!res) throw new Error("Instagram'a bağlanılamadı.");
    if (res.status === 404) throw gqlErr(`Instagram sorgusu bulunamadı (HTTP 404). ${GQL_HINT}`, true);
    if (!res.ok) throw new Error(`Instagram sorguyu reddetti (HTTP ${res.status}).`);
    const text = (await res.text()).replace(/^for \(;;\);/, "");
    const first = text.split(/\r?\n/).find((l) => l.trim().startsWith("{"));
    let j; try { j = JSON.parse(first); } catch (e) { throw gqlErr(`Instagram yanıtı okunamadı. ${GQL_HINT}`, true); }
    if (!j.data && j.errors && j.errors.length) throw gqlErr(`Instagram sorgusu hata verdi: ${j.errors[0].message || j.errors[0].summary || "bilinmeyen"}. ${GQL_HINT}`, true);
    return j;
  }

  // Bir hesabın profil düğümü: {follower_count, following_count, friendship_status{followed_by, following, ...}}
  async function gqlProfile(id) {
    const j = await gql("PolarisProfilePageContentQuery", Object.assign({}, gqlDocs().PolarisProfilePageContentQuery.vars, { id: String(id) }));
    const u = j.data && Object.values(j.data).find((v) => v && typeof v === "object" && ("follower_count" in v || "friendship_status" in v));
    if (!u) throw gqlErr("Instagram profil yanıtı beklenen biçimde değil.", true);
    return u;
  }

  // Kendi takipçi / takip sayın. Eski REST ucu (users/{id}/info) yanıt vermezse profil sorgusuna düşer.
  // Döner: {followers, following} (bilinmeyen alan null) ya da null.
  async function fetchMyCounts() {
    const uid = getCookie("ds_user_id");
    if (!uid) return null;
    try {
      const res = await api(`https://www.instagram.com/api/v1/users/${uid}/info/`);
      if (res.ok) {
        const d = await res.json();
        const u = d.user || (d.data && d.data.user);
        if (u && typeof u.follower_count === "number") return { followers: u.follower_count, following: typeof u.following_count === "number" ? u.following_count : null };
      }
    } catch (e) {}
    try {
      const u = await gqlProfile(uid);
      if (typeof u.follower_count === "number") return { followers: u.follower_count, following: typeof u.following_count === "number" ? u.following_count : null };
    } catch (e) {}
    return null;
  }

  // "Bu hesap beni takip ediyor mu?" — tek hesap, kesin. Önce profil sorgusu, sonra eski REST ucu. Bilinmezse null.
  async function followsMe(id) {
    try {
      const fs = (await gqlProfile(id)).friendship_status;
      if (fs && typeof fs.followed_by === "boolean") return fs.followed_by;
    } catch (e) {}
    try {
      const res = await api(`https://www.instagram.com/api/v1/friendships/show/${id}/`);
      if (res.ok) {
        const d = await res.json();
        const fs = d.friendship_status || d;
        if (typeof fs.followed_by === "boolean") return fs.followed_by;
      }
    } catch (e) {}
    return null;
  }

