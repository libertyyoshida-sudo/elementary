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
  // which form a logged-out user sees; "verify" and "newpw" remember the email the code was sent to
  let step = "login", codeEmail = "", codePassword = "";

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
      <p><button type="button" class="link" id="forgot">Forgot password?</button></p>
      <p class="note">By signing up you accept the <a href="privacy.html">privacy policy</a>. Children: ask a parent first.<br>登録の前に、保護者の人に聞いてね。</p>
    </form>
    <form id="verifyform" hidden>
      <h2>Check your email</h2>
      <p>We sent a code to <b class="codeto"></b>. It works for 5 minutes. Check the spam folder too.</p>
      <label>Code <input name="code" inputmode="numeric" autocomplete="one-time-code" required></label>
      <div class="actions"><button class="toggle">Confirm</button><button type="button" class="toggle" id="resend">Send again</button></div>
      <p><button type="button" class="link back">← Back to log in</button></p>
    </form>
    <form id="resetform" hidden>
      <h2>Reset password</h2>
      <label>Email <input name="email" type="email" autocomplete="username" required></label>
      <div class="actions"><button class="toggle">Send code</button></div>
      <p><button type="button" class="link back">← Back to log in</button></p>
    </form>
    <form id="newpwform" hidden>
      <h2>New password</h2>
      <p>If <b class="codeto"></b> has an account, a code is on its way. It works for 5 minutes.</p>
      <label>Code <input name="code" inputmode="numeric" autocomplete="one-time-code" required></label>
      <label>New password (8+ characters) <input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
      <div class="actions"><button class="toggle">Change password</button></div>
      <p><button type="button" class="link back">← Back to log in</button></p>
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
  const forms = Object.fromEntries(["login", "verify", "reset", "newpw"].map(k => [k, /** @type {HTMLFormElement} */ ($(`#${k}form`))]));
  const form = forms.login;
  const say = text => { $("#authmsg").textContent = text; };
  function show() {
    button.textContent = user || flag.get() ? "Account" : "Log in";
    for (const [k, f] of Object.entries(forms)) f.hidden = !!user || k !== step;
    dialog.querySelectorAll(".codeto").forEach(el => { el.textContent = codeEmail; });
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
    try { say(await work() || ""); }
    catch (e) { console.error(e); say(e?.message || "Could not connect. Please try again."); }
    buttons.forEach(b => { b.disabled = false; });
  }

  const go = to => { step = to; if (to === "login") codeEmail = codePassword = ""; show(); };
  const needsVerify = e => /verif/i.test(`${e?.code} ${e?.message}`);
  const sendCode = async email => unwrap((await client()).auth.emailOtp.sendVerificationOtp({ email, type: "email-verification" }));
  async function signIn(email, password) {
    const c = await client();
    await unwrap(c.auth.signIn.email({ email, password }));
    await refresh();
  }
  // Log in; if the address still has to be confirmed, move to the code form instead
  async function signInOrVerify(email, password, { send }) {
    try { await signIn(email, password); }
    catch (e) {
      if (!needsVerify(e)) throw e;
      if (send) await sendCode(email);
      codeEmail = email; codePassword = password; go("verify");
    }
  }
  const field = (f, name) => String(new FormData(f).get(name)).trim();
  const onSubmit = (f, work) => f.addEventListener("submit", e => { e.preventDefault(); busy(() => work(e)); });

  onSubmit(form, async e => {
    const mode = /** @type {HTMLButtonElement} */ (e.submitter)?.value;
    const email = field(form, "email"), password = String(new FormData(form).get("password"));
    if (mode === "signup") {
      const c = await client();
      // Neon Auth requires a name; we do not ask children for theirs
      await unwrap(c.auth.signUp.email({ email, password, name: "Learner" }));
      await refresh();
      // signing up sends the code itself, so none is requested here
      if (!user) await signInOrVerify(email, password, { send: false });
    } else await signInOrVerify(email, password, { send: true });
    form.reset();
  });
  onSubmit(forms.verify, async () => {
    const email = codeEmail, password = codePassword;
    await unwrap((await client()).auth.emailOtp.verifyEmail({ email, otp: field(forms.verify, "code") }));
    forms.verify.reset();
    await refresh();
    if (!user) await signIn(email, password);
    go("login");
  });
  $("#resend").addEventListener("click", () => busy(async () => { await sendCode(codeEmail); return "A new code is on its way."; }));

  $("#forgot").addEventListener("click", () => { say(""); go("reset"); });
  onSubmit(forms.reset, async () => {
    const email = field(forms.reset, "email");
    await unwrap((await client()).auth.forgetPassword.emailOtp({ email }));
    codeEmail = email; go("newpw");
    forms.reset.reset();
  });
  onSubmit(forms.newpw, async () => {
    const email = codeEmail, password = String(new FormData(forms.newpw).get("password"));
    await unwrap((await client()).auth.emailOtp.resetPassword({ email, otp: field(forms.newpw, "code"), password }));
    forms.newpw.reset(); go("login");
    return "Password changed. Please log in with the new one.";
  });
  dialog.querySelectorAll(".back").forEach(b => b.addEventListener("click", () => { say(""); go("login"); }));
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
