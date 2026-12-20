// Email/password login. Kept apart from app.js so that studying works even if this file or Neon fails.
(() => {
  const SDK = "./vendor/neon.js"; // served by us (npm run vendor), never from a CDN
  const FLAG = "er-signed-in"; // only users who logged in here make a network request on page load
  const flag = {
    get: () => { try { return localStorage.getItem(FLAG); } catch { return null; } }, // user id ("1" in the first version)
    set: id => {
      try { const old = localStorage.getItem(FLAG); id ? localStorage.setItem(FLAG, id) : localStorage.removeItem(FLAG); if (old === (id ?? null)) return; } catch { return; }
      document.dispatchEvent(new CustomEvent("er:data")); // the app switches to this user's records
    },
  };
  let clientPromise, user = null;

  const client = () => clientPromise ??= import(SDK)
    .then(m => m.createClient({ auth: { url: window.ER_CONFIG.authUrl }, dataApi: { url: window.ER_CONFIG.dataUrl } }))
    .catch(e => { clientPromise = undefined; throw e; });
  const unwrap = async p => { const r = await p; if (r?.error) throw r.error; return r?.data ?? r; };

  const button = /** @type {HTMLButtonElement} */ (document.querySelector("#account"));
  const dialog = document.createElement("dialog");
  dialog.className = "account";
  dialog.innerHTML = `
    <form method="dialog"><button class="link close">Close ✕</button></form>
    <form id="loginform">
      <h2>Log in</h2>
      <label>Email <input name="email" type="email" autocomplete="username" required></label>
      <label>Password (8+ characters) <input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
      <div class="actions"><button class="toggle" value="signin">Log in</button><button class="toggle" value="signup">Sign up</button></div>
    </form>
    <div id="signedin" hidden>
      <h2>Account</h2>
      <p>Logged in as <b id="who"></b></p>
      <button id="signout" class="toggle">Log out</button>
      <p><button type="button" class="link" id="askdelete">Delete my account</button></p>
      <div id="confirmdelete" hidden>
        <p><b>Delete your account and all saved answers? This cannot be undone.</b></p>
        <div class="actions"><button type="button" class="toggle" id="dodelete">Yes, delete</button><button type="button" class="toggle" id="canceldelete">Cancel</button></div>
      </div>
    </div>
    <p id="authmsg" role="status"></p>
    <p class="note">While you are logged in, your answers and best scores are saved to your account. Math mistakes stay on the device where you made them.</p>`;
  document.body.append(dialog);

  const $ = s => /** @type {HTMLElement} */ (dialog.querySelector(s));
  const form = /** @type {HTMLFormElement} */ ($("#loginform"));
  const say = text => { $("#authmsg").textContent = text; };
  function show() {
    button.textContent = user || flag.get() ? "Account" : "Log in";
    form.hidden = !!user;
    $("#signedin").hidden = !user;
    $("#who").textContent = user?.email ?? "";
    $("#confirmdelete").hidden = true;
  }
  async function refresh() {
    const s = await unwrap((await client()).auth.getSession());
    user = s?.user ?? null;
    flag.set(user?.id);
    show();
    if (user) document.dispatchEvent(new CustomEvent("er:login"));
  }
  async function busy(work) {
    const buttons = dialog.querySelectorAll("button");
    buttons.forEach(b => { b.disabled = true; });
    say("Please wait…");
    try { await work(); say(""); }
    catch (e) { console.error(e); say(e?.message || "Could not connect. Please try again."); }
    buttons.forEach(b => { b.disabled = false; });
  }

  form.addEventListener("submit", e => {
    e.preventDefault();
    const mode = /** @type {HTMLButtonElement} */ (e.submitter)?.value;
    const data = new FormData(form);
    const email = String(data.get("email")), password = String(data.get("password"));
    busy(async () => {
      const c = await client();
      // Neon Auth requires a name; we do not ask children for theirs
      if (mode === "signup") await unwrap(c.auth.signUp.email({ email, password, name: "Learner" }));
      else await unwrap(c.auth.signIn.email({ email, password }));
      await refresh();
      if (!user) { await unwrap(c.auth.signIn.email({ email, password })); await refresh(); }
      form.reset();
    });
  });
  $("#signout").addEventListener("click", () => busy(async () => {
    await window.ER_SYNC?.flush();
    window.ER_SYNC?.forget();
    await unwrap((await client()).auth.signOut());
    user = null; flag.set(null); show();
  }));
  $("#askdelete").addEventListener("click", () => { $("#confirmdelete").hidden = false; });
  $("#canceldelete").addEventListener("click", () => { $("#confirmdelete").hidden = true; });
  $("#dodelete").addEventListener("click", () => busy(async () => {
    const c = await client();
    await unwrap(c.rpc("delete_my_account"));
    window.ER_SYNC?.erase();
    try { await c.auth.signOut(); } catch {} // the session is already gone on the server
    user = null; flag.set(null); show();
  }));
  button.addEventListener("click", () => {
    say(""); show(); dialog.showModal();
    if (flag.get() && !user) busy(refresh);
  });

  const userId = () => user?.id ?? (flag.get() === "1" ? null : flag.get());
  window.ER_AUTH = { client, userId };

  button.hidden = false;
  show();
  if (flag.get()) refresh().catch(e => console.error(e));
})();
