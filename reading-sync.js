const cloudModule = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

const makeClient = (createClient) => createClient("https://eqowzqpxewffljrzcegf.supabase.co", "sb_publishable_VQcE6kZLH8l3ItAINqPwdw_pMYT8pUJ");
const byId = (id) => document.getElementById(id);
const opener = byId("open-reading-account");
const dialog = byId("reading-account");
const login = byId("reading-login");
const logout = byId("reading-logout");
const status = byId("reading-sync-status");
const reset = byId("reading-reset");
const recovery = byId("reading-recovery");
const recoveryForm = byId("reading-recovery-form");
const recoveryStatus = byId("reading-recovery-status");
const notes = byId("reading-notes");
const notesForm = byId("reading-notes-form");
const notesText = byId("reading-notes-text");
const notesStatus = byId("reading-notes-status");
const notesSave = notesForm.querySelector('button[type="submit"]');
const review = byId("notes-review");
const reviewSearch = byId("notes-review-search");
const reviewStatus = byId("notes-review-status");
const reviewList = byId("notes-review-list");
let reviewEntries = [];
let skippedNotes = 0;
let reviewRequest = 0;
let currentNote = null;
const noteDrafts = new Map();
const siteUrl = "https://wchengjia811-lang.github.io/english-study-library/";
let accountId = null;
let client = null;
let pending = Promise.resolve();
let sessionVersion = 0;

const accountName = opener.querySelector(".account-name");
const reviewButton = byId("review-button");
const retry = document.createElement("button");
retry.type = "button";
retry.id = "reading-sync-retry";
retry.textContent = "重新连接";
retry.hidden = true;
status.after(retry);

const removeNote = document.createElement("button");
removeNote.type = "button";
removeNote.id = "reading-notes-delete";
removeNote.textContent = "删除笔记";
removeNote.hidden = true;
notesSave.after(removeNote);

opener.hidden = false;
const secret=login.elements.namedItem('password'),go=byId('auth-go'),swap=byId('auth-switch'), reveal=byId('reveal');
function mode(create){
  go.value=create?'signup':'login';
  go.textContent=create?'创建账号':'登录';
  swap.textContent=create?'已有账号？去登录':'没有账号？免费注册';
  secret.autocomplete=create?'new-password':'current-password';
  secret.placeholder=create?'至少 8 位字符':'输入密码';
  secret.type='password';reveal.textContent='显示';
  byId('reading-forgot').hidden=create;
  byId('reading-account-title').textContent=create?'创建你的书房':'欢迎回来';
}
swap.onclick=()=>{mode(go.value!=='signup');secret.value='';status.textContent=go.value==='signup'?'请使用能收到验证邮件的邮箱。':'游客笔记仅保存在本机。';login.elements.namedItem('email').focus()};
reveal.onclick=()=>{secret.type=secret.type==='password'?'text':'password';reveal.textContent=secret.type==='password'?'显示':'隐藏'};
dialog.addEventListener('close',()=>{reset.reset();secret.value='';secret.type='password';reveal.textContent='显示'});
opener.onclick = () => {if(!login.hidden){mode(false);if(client)status.textContent='游客笔记仅保存在本机。'}dialog.showModal()};

const guestKey = "pea-guest-note-v1:";
const scopeText = () => accountId ? "账号笔记" : "游客笔记仅保存在本机当前浏览器，登录后不会自动上传。";
const draftKey = (userId, articleId) => (userId || "guest") + "/" + articleId;

// Bound account and database requests, including poor networks that never
// report a disconnect. Keep any cancellation signal supplied by the SDK.
async function cloudFetch(input, init = {}) {
  const signal = init.signal || input.signal;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

function readGuest(articleId) {
  const raw = localStorage.getItem(guestKey + articleId);
  if (raw === null) return null;
  const record = JSON.parse(raw);
  if (typeof record.content !== "string" || typeof record.version !== "string") throw new Error("Invalid note");
  return record;
}

function guestEntries() {
  const entries = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(guestKey)) continue;
    const article_id = key.slice(guestKey.length);
    try {
      const record = readGuest(article_id);
      if (record) entries.push({ ...record, article_id });
    } catch {
      // Leave a damaged record untouched and keep the others accessible.
      skippedNotes++;
    }
  }
  return entries;
}

// Each guest note has its own key. Check the revision again under a per-note lock
// so two tabs cannot silently replace each other's edits.
async function writeNote({ userId, articleId, version }, content) {
  if (userId !== accountId) return null;
  if (!userId) {
    const key = guestKey + articleId;
    const write = () => {
      if (accountId || (readGuest(articleId)?.version ?? null) !== version) return null;
      if (content === "") {
        localStorage.removeItem(key);
        return { version: null };
      }
      const next = { content, version: crypto.getRandomValues(new Uint32Array(4)).join("-") };
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    };
    return navigator.locks ? navigator.locks.request(key, write) : write();
  }

  // A cleared cloud note retains its revision so an older device cannot
  // accidentally overwrite a newer edit after a delete and recreate.
  const table = client.from("reader_notes");
  const changes = { content, version: (version ?? 0) + 1 };
  const request = version === null
    ? table.insert({ user_id: userId, article_id: articleId, ...changes })
    : table.update(changes).eq("user_id", userId).eq("article_id", articleId).eq("version", version);
  const { data, error } = await request.select("version").maybeSingle();
  if (error && error.code !== "23505") throw error;
  return data;
}

async function useSession(session) {
  const userId = session?.user.id || null;
  if (userId === accountId) return;
  const version = ++sessionVersion;
  pending = Promise.resolve();
  accountId = userId;
  notes.close();
  currentNote = null;
  notesText.value = "";
  review.close();
  clearReview();
  reset.hidden = true;
  reset.reset();
  login.hidden = Boolean(userId);
  logout.hidden = !userId;
  accountName.textContent = userId ? session.user.email?.split("@")[0] || "已登录" : "登录账号";
  byId("reading-account-title").textContent = accountName.textContent;
  if (!userId) {
    window.peaReadingProgress.disconnect();
    status.textContent = "已退出。登录同一账号可同步阅读进度与账号笔记。";
    return;
  }

  const changed = new Map();
  function save(articleId, { page, done }) {
    if (version !== sessionVersion) return;
    changed.set(articleId, { page, done });
    pending = pending.then(async () => {
      if (version !== sessionVersion) return;
      const { error } = await client.from("reader_progress").upsert({
        user_id: userId, article_id: articleId, page, done
      });
      if (version === sessionVersion && reset.hidden) {
        status.textContent = error ? "本次进度未同步，联网后请再翻一节重试。" : "阅读进度已同步。";
      }
    }).catch(() => {
      if (version === sessionVersion && reset.hidden) status.textContent = "阅读进度未同步。";
    });
  }
  window.peaReadingProgress.connect({}, save, userId, true);
  status.textContent = "正在读取云端进度…";
  try {
    const { data, error } = await client.from("reader_progress").select("article_id,page,done")
      .eq("user_id", userId);
    if (version !== sessionVersion) return;
    if (error) throw error;
    const entries = Object.fromEntries(data.map(({ article_id, page, done }) => [article_id, { page, done }]));
    for (const [id, value] of changed) entries[id] = value;
    window.peaReadingProgress.connect(entries, save, userId);
    if (reset.hidden) status.textContent = "已登录。阅读进度和账号笔记可在设备间同步，游客笔记仍留在本机。";
  } catch {
    if (version === sessionVersion && reset.hidden) status.textContent = "云端进度暂时读取失败，请联网后刷新重试。";
  }
}

function clearReview() {
  reviewRequest += 1;
  skippedNotes = 0;
  reviewEntries = [];
  reviewList.replaceChildren();
  reviewSearch.value = "";
  reviewStatus.textContent = "";
}

function renderReview() {
  const query = reviewSearch.value.trim().toLowerCase();
  const matching = reviewEntries.filter(({ title, content }) => (title + "\n" + content).toLowerCase().includes(query));
  reviewList.replaceChildren();
  const result = matching.length ? "找到 " + matching.length + " 条笔记。"
    : query ? "没有符合条件的笔记。" : "你还没有保存笔记。";
  const warning = skippedNotes ? " 另有 " + skippedNotes + " 条本机笔记无法读取，原记录已保留。" : "";
  reviewStatus.textContent = scopeText() + "　" + result + warning;
  for (const entry of matching) {
    const { title, content, href } = entry;
    const row = document.createElement("li");
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = title;
    const body = document.createElement("p");
    body.style.whiteSpace = "pre-wrap";
    body.style.overflowWrap = "anywhere";
    body.textContent = content;
    details.append(summary, body);
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = href.startsWith("#read/") && href.split("/").length === 3 ? "回到原段落" : "打开原文";
      link.onclick = () => {
        review.close();
        if (location.hash === href && href.startsWith("#read/")) {
          const paragraph = byId("paragraph-" + href.split("/")[2]);
          if (paragraph && !paragraph.closest("[hidden]")) paragraph.focus();
          else window.dispatchEvent(new Event("hashchange"));
        }
      };
      details.append(link);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-note";
    remove.textContent = "删除笔记";
    remove.onclick = () => deleteSaved(entry, remove);
    details.append(remove);
    row.append(details);
    reviewList.append(row);
  }
}

reviewSearch.oninput = renderReview;
review.onclose = () => { if (!review.open) clearReview(); };
reviewButton.onclick = async () => {
  clearReview();
  const request = reviewRequest;
  const userId = accountId;
  reviewSearch.disabled = true;
  reviewStatus.textContent = "正在读取笔记…";
  review.showModal();
  try {
    const { data, error } = userId
      ? await client.from("reader_notes").select("article_id,content,version")
        .eq("user_id", userId).order("article_id")
      : { data: guestEntries() };
    if (!review.open || request !== reviewRequest || userId !== accountId) return;
    if (error) throw error;
    const articles = new Map([
      ...window.peaEditions.map(({ id, title }) => [id, { title, href: "#read/" + encodeURIComponent(id) }]),
      ...(window.peaWriting.length ? window.peaWriting : window.peaEssayTitles || []).map(({ id, title }) => [id, { title, href: "#essay/" + encodeURIComponent(id) }])
    ]);
    reviewEntries = data.filter(({ content }) => content.trim()).map(({ article_id, content, version }) => {
      const [id, key] = article_id.split(":");
      const article = articles.get(id);
      const paragraph = key && window.peaNoteLocation(id, key);
      return {
        userId, articleId: article_id, version, content,
        title: (article?.title || id) + (paragraph ? " · " + paragraph.label : key ? " · 段落笔记" : ""),
        href: paragraph?.href || article?.href
      };
    }).sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
    reviewSearch.disabled = false;
    renderReview();
    reviewSearch.focus();
  } catch {
    if (review.open && request === reviewRequest) {
      reviewStatus.textContent = userId ? "读取失败，请关闭后重新打开。" : "无法读取本机笔记，请检查浏览器存储权限。";
    }
  }
};

async function deleteSaved(entry, button) {
  const { userId, articleId } = entry;
  if (accountId !== userId || button.disabled) return;
  const fromReview = button !== removeNote;
  const output = fromReview ? reviewStatus : notesStatus;
  const request = reviewRequest;
  const active = () => fromReview ? review.open && request === reviewRequest : currentNote === entry && notes.open;
  const key = draftKey(userId, articleId);
  if (noteDrafts.has(key)) {
    output.textContent = "还有未保存的编辑，请先保存，或关闭编辑框并放弃草稿后再删除。";
    return;
  }
  if (!window.confirm(userId ? "确定删除这条账号笔记吗？其他设备也会同步删除。" : "确定删除本机这条笔记吗？")) return;
  button.disabled = true;
  if (!fromReview) notesSave.disabled = notesText.disabled = true;
  try {
    const result = await writeNote(entry, "");
    if (!active()) return;
    if (!result) {
      output.textContent = "这条笔记已在别处更改，请关闭后重新打开。";
      return;
    }
    if (currentNote?.articleId === articleId && !noteDrafts.has(key)) notes.close();
    if (fromReview) {
      reviewEntries = reviewEntries.filter(item => item !== entry);
      renderReview();
    }
  } catch {
    if (active()) output.textContent = "删除失败，请重试。";
  } finally {
    button.disabled = false;
    if (!fromReview && currentNote === entry) notesSave.disabled = notesText.disabled = false;
  }
}

function closeNotes(event) {
  event?.preventDefault();
  if (currentNote && notesText.value !== currentNote.content && !window.confirm("笔记还没保存，确定放弃这次编辑吗？")) {
    return false;
  }
  if (currentNote && !notesText.disabled) noteDrafts.delete(currentNote.draftKey);
  notes.close();
  return true;
}

notes.oncancel = closeNotes;
byId("reading-notes-close").onclick = closeNotes;
notes.onclose = () => {
  if (notes.open) return;
  currentNote = null;
  notesText.value = "";
};

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-notes-article]");
  if (!button) return;
  const articleId = button.dataset.notesArticle;
  if (notes.open) {
    if (currentNote?.articleId === articleId) {
      notesText.focus();
      return;
    }
    if (!closeNotes()) return;
  }
  const note = { userId: accountId, articleId, draftKey: draftKey(accountId, articleId), content: "", version: null };
  currentNote = note;
  byId("reading-notes-article").textContent = button.dataset.notesTitle || "";
  notesText.value = "";
  notesText.disabled = notesSave.disabled = true;
  removeNote.hidden = true;
  removeNote.disabled = false;
  notesStatus.textContent = "正在读取笔记…";
  const paragraphId = articleId.split(":")[1];
  const nearText = paragraphId && matchMedia("(max-width: 930px)").matches
    && byId("paragraph-" + paragraphId)?.closest(".piece");
  const slot = nearText || byId("note-slot");
  if (slot) slot.append(notes);
  else button.parentElement.after(notes);
  notes.show();
  try {
    // A draft already has its original revision. Let readers recover it even
    // when offline. Saving still checks that revision against current storage.
    const draft = noteDrafts.get(note.draftKey);
    if (draft) Object.assign(note, { content: draft.original, version: draft.version });
    else {
      const { data, error } = note.userId
        ? await client.from("reader_notes").select("content,version")
          .eq("user_id", note.userId).eq("article_id", note.articleId).maybeSingle()
        : { data: readGuest(articleId) };
      if (!notes.open || currentNote !== note) return;
      if (error) throw error;
      if (data) Object.assign(note, data);
    }
    notesText.value = draft?.text ?? note.content;
    notesText.disabled = notesSave.disabled = false;
    removeNote.hidden = !note.content.trim();
    notesStatus.textContent = (draft ? "已恢复本页未保存的笔记。 " : "") + scopeText();
    notesText.focus();
  } catch {
    if (notes.open && currentNote === note) notesStatus.textContent = accountId
      ? "笔记读取失败，请关闭后重新打开。" : "无法读取本机笔记，请检查浏览器存储权限。";
  }
});

notesText.oninput = () => {
  if (!currentNote) return;
  const { draftKey, content, version } = currentNote;
  if (notesText.value === content) noteDrafts.delete(draftKey);
  else noteDrafts.set(draftKey, { text: notesText.value, original: content, version });
  notesStatus.textContent = (notesText.value === content ? "" : "尚未保存。 ") + scopeText();
};

window.addEventListener("beforeunload", event => {
  if (!noteDrafts.size) return;
  event.preventDefault();
  event.returnValue = true;
});

removeNote.onclick = () => { if (currentNote) deleteSaved(currentNote, removeNote); };
notesForm.onsubmit = async (event) => {
  event.preventDefault();
  const note = currentNote;
  if (!note || note.userId !== accountId || notesSave.disabled) return;
  const content = notesText.value;
  if (!content.trim()) {
    notesStatus.textContent = note.content.trim() ? "如需清除这条笔记，请恢复原文后选择删除笔记。" : "请先写下笔记。";
    return;
  }
  notesSave.disabled = removeNote.disabled = true;
  notesStatus.textContent = "正在保存…";
  try {
    const data = await writeNote(note, content);
    const draft = noteDrafts.get(note.draftKey);
    if (data && draft && draft.version === note.version) {
      if (draft.text === content) noteDrafts.delete(note.draftKey);
      else Object.assign(draft, { original: content, version: data.version });
    }
    if (!notes.open || currentNote !== note) return;
    if (!data) {
      notesStatus.textContent = "别处已更新笔记。请先复制这次编辑，再关闭并重新打开，合并后保存。";
      return;
    }
    Object.assign(note, { content, version: data.version });
    notesText.oninput();
    removeNote.hidden = false;
    notesStatus.textContent = notesText.value !== content ? "已保存上一版，新的编辑还没保存。"
      : note.userId ? "笔记已保存并同步。" : "已保存至本机当前浏览器，不会自动上传。";
  } catch {
    if (notes.open && currentNote === note) notesStatus.textContent = note.userId
      ? "保存失败，文字还在，请重试。" : "本机保存失败，请检查浏览器存储空间或权限。文字仍在编辑框里。";
  } finally {
    if (notes.open && currentNote === note) notesSave.disabled = removeNote.disabled = false;
  }
};

login.onsubmit = async (event) => {
  event.preventDefault();
  if (!client) return;
  const fields = new FormData(login);
  const credentials = { email: fields.get("email").trim(), password: fields.get("password") };
  const signup = go.value === "signup";
  go.textContent=signup?'正在注册…':'正在登录…';
  for (const button of login.querySelectorAll("button")) button.disabled = true;
  try {
    status.textContent = signup ? "正在注册…" : "正在登录…";
    const result = signup
      ? await client.auth.signUp({ ...credentials, options: { emailRedirectTo: siteUrl } })
      : await client.auth.signInWithPassword(credentials);
    if (result.error) {
      const offline = result.error.status === 0 || result.error.name === "AuthRetryableFetchError";
      status.textContent = offline ? "无法连接账号服务，请检查网络后重试。"
        : result.error.code==="email_not_confirmed" ? "请先在邮箱里点击验证链接，再回来登录。" : result.error.status===429 ? "请求太频繁，请稍等一会儿再试。" : signup ? "注册未完成，请检查邮箱和密码。" : "邮箱或密码不正确。忘记密码可以通过邮件重设。";
    } else if (!result.data.session) {
      secret.value='';mode(false);
      status.textContent = "请查看验证邮件，确认邮箱后返回登录。";
    } else {
      login.reset();
      const sync=useSession(result.data.session);
      if(dialog.open&&reset.hidden){dialog.close();window.peaWelcome?.()}
      await sync;
    }
  } catch {
    status.textContent = "连接失败，请稍后再试。";
  } finally {
    for (const button of login.querySelectorAll("button")) button.disabled = false;
    go.textContent=go.value==='signup'?'创建账号':'登录';
  }
};

byId("reading-forgot").onclick = () => {
  recoveryForm.elements.namedItem("email").value = login.elements.namedItem("email").value;
  recoveryStatus.textContent = "";
  dialog.close();
  recovery.showModal();
};
recovery.onclose = () => {
  if (!dialog.open) dialog.showModal();
};

recoveryForm.onsubmit = async (event) => {
  event.preventDefault();
  const email = recoveryForm.elements.namedItem("email").value.trim();
  const button = recoveryForm.querySelector("button");
  button.disabled = true;
  recoveryStatus.textContent = "正在发送重置邮件…";
  try {
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: siteUrl });
    recoveryStatus.textContent = error ? "暂时无法发送重置邮件，请稍后再试。" : "如果该邮箱已注册，请查收重置邮件，并用浏览器打开链接。";
  } catch {
    recoveryStatus.textContent = "连接失败，请稍后再试。";
  } finally {
    button.disabled = false;
  }
};

reset.onsubmit = async (event) => {
  event.preventDefault();
  const fields = new FormData(reset);
  const password = fields.get("password");
  if (password !== fields.get("confirmation")) {
    status.textContent = "两次输入的新密码不一致。";
    reset.elements.namedItem("confirmation").focus();
    return;
  }
  const button = event.submitter;
  if (button) button.disabled = true;
  try {
    const { error } = await client.auth.updateUser({ password });
    if (error) {
      status.textContent = error.code === "same_password" ? "请选择一个不同的新密码。" : "密码未保存，请重新发送重置邮件再试。";
      return;
    }
    reset.reset();
    reset.hidden = true;
    byId("reading-account-title").textContent = accountName.textContent;
    logout.hidden = false;
    status.textContent = "新密码已保存。以后可用邮箱和新密码直接登录。";
  } catch {
    status.textContent = "连接失败，请稍后再试。";
  } finally {
    if (button) button.disabled = false;
  }
};

logout.onclick = async () => {
  const version = sessionVersion;
  logout.disabled = true;
  let timer;
  try {
    const flushed = await Promise.race([
      pending.then(() => true),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), 2500); })
    ]);
    if (version !== sessionVersion) return;
    if (!flushed && !window.confirm("阅读进度仍在同步，最后的阅读位置可能未保存。继续退出吗？")) return;
    const { error } = await client.auth.signOut({ scope: "local" });
    if (version !== sessionVersion) return;
    if (error) throw error;
    await useSession(null);
  } catch {
    if (version === sessionVersion) status.textContent = "退出失败，请检查网络后重试。";
  } finally {
    clearTimeout(timer);
    logout.disabled = false;
  }
};

function listenForSessions() {
  client.auth.onAuthStateChange((event, session) => {
    setTimeout(() => {
      useSession(session).catch(() => {
        status.textContent = "暂时无法连接云端阅读进度。";
      });
      if (event === "PASSWORD_RECOVERY" && session) {
        byId("reading-account-title").textContent = "设置新密码";
        login.hidden = logout.hidden = true;
        reset.hidden = false;
        if (!dialog.open) dialog.showModal();
        reset.elements.namedItem("password").focus();
        status.textContent = "请输入至少 8 位的新密码。";
      }
    }, 0);
  });
}

// Guest reading and notes are ready before the optional account library loads.
let attempt = 0;
async function loadAccountService() {
  const id = ++attempt;
  retry.hidden = true;
  status.textContent = "正在连接账号服务。未登录时也可在本机记笔记。";
  const unavailable = () => {
    if (client || id !== attempt) return;
    status.textContent = "账号服务暂时无法连接。你仍可阅读并在本机记笔记。";
    retry.hidden = false;
  };
  const timer = setTimeout(unavailable, 9000);
  try {
    const { createClient } = await import(id === 1 ? cloudModule : cloudModule + "?retry=" + id);
    if (id !== attempt) return;
    client = makeClient((url, key) => createClient(url, key, { global: { fetch: cloudFetch } }));
    listenForSessions();
    retry.hidden = true;
    for (const button of login.querySelectorAll("button")) button.disabled = false;
    status.textContent = "游客笔记仅保存在本机。";
  } catch {
    if (id === attempt) client = null;
    unavailable();
  } finally {
    clearTimeout(timer);
  }
}

for (const button of login.querySelectorAll("button")) button.disabled = true;
retry.onclick = loadAccountService;
loadAccountService();
