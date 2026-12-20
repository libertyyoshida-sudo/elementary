// Email/password and Google login. Kept apart from app.js so that studying works even if this file or Neon fails.
(() => {
  const SDK = "https://esm.sh/@neon/neon-js@0.10.3";
  const FLAG = "er-signed-in"; // only users who logged in here make a network request on page load
  const PENDING = "er-oauth"; // set while the browser is away at Google
  const pending = {
    get: () => { try { return sessionStorage.getItem(PENDING) === "1"; } catch { return false; } },
    set: on => { try { on ? sessionStorage.setItem(PENDING, "1") : sessionStorage.removeItem(PENDING); } catch {} },
  };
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
      <div class="actions"><button type="button" class="toggle" id="google">Continue with Google</button></div>
      <p class="note">or use email and password</p>
      <label>Email <input name="email" type="email" autocomplete="username" required></label>
      <label>Password (8+ characters) <input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
      <div class="actions"><button class="toggle" value="signin">Log in</button><button class="toggle" value="signup">Sign up</button></div>
    </form>
    <div id="signedin" hidden>
      <h2>Account</h2>
      <p>Logged in as <b id="who"></b></p>
      <button id="signout" class="toggle">Log out</button>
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
  $("#google").addEventListener("click", () => busy(async () => {
    const c = await client(), here = location.origin + location.pathname;
    pending.set(true);
    await unwrap(c.auth.signIn.social({ provider: "google", callbackURL: here, errorCallbackURL: here }));
    await new Promise(() => {}); // the browser is leaving for Google
  }));
  // coming back with the browser's Back button restores the page as it was left
  window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
  $("#signout").addEventListener("click", () => busy(async () => {
    await window.ER_SYNC?.flush();
    window.ER_SYNC?.forget();
    await unwrap((await client()).auth.signOut());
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
  const query = new URLSearchParams(location.search);
  const returned = pending.get() || query.has("neon_auth_session_verifier");
  if (flag.get() || returned) {
    pending.set(false);
    const failed = returned && query.has("error");
    refresh()
      .then(() => { if (returned && !user) throw new Error(failed ? "" : "No session"); })
      .catch(e => { console.error(e); if (returned) { dialog.showModal(); say("Google login did not finish. Please try again."); } });
  }
})();
