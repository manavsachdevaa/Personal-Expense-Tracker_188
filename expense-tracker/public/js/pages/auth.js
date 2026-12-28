import { api } from '../api.js';
import { html, $, $$, icon, toast, showFieldErrors } from '../ui.js';
import { openPrivacy } from '../privacy.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const side = (title) => html`<aside class="auth-side"><div class="brand" style="padding:0"><span class="mark">&#8377;</span>Kharcha</div>
  <h2>${title}</h2><ul><li>${icon('check', 18)}Budget alerts at 80% and 100%</li><li>${icon('check', 18)}Reports by category and month</li><li>${icon('check', 18)}Export to CSV and PDF</li><li>${icon('lock', 18)}Passwords are salted and hashed</li></ul></aside>`;

const pwField = (id, name, label, hint, auto) => html`<div class="field"><label for="${id}">${label}</label>
  <div class="pw"><input class="input" id="${id}" name="${name}" type="password" autocomplete="${auto}" maxlength="64">
  <button type="button" class="icon-btn" data-toggle="${id}" aria-label="Show or hide password">${icon('eye', 18)}</button></div>
  ${hint ? html`<span class="hint">${hint}</span>` : ''}<span class="err" data-err="${name}"></span></div>`;

function bindToggles(root) {
  $$('[data-toggle]', root).forEach((b) => b.addEventListener('click', () => {
    const i = document.getElementById(b.dataset.toggle); i.type = i.type === 'password' ? 'text' : 'password';
  }));
}

export async function login(view, ctx) {
  view.innerHTML = html`<div class="auth"><div class="auth-card">${side('Welcome back')}
    <form class="auth-form" novalidate id="login-form">
      <h1>Log in</h1><p class="sub">Enter your email and password to open your dashboard.</p>
      <div class="form-alert" data-form-alert role="alert"></div>
      <div class="field"><label for="l-email">Email</label><input class="input" id="l-email" name="email" type="email" autocomplete="email" inputmode="email" autofocus>
        <span class="err" data-err="email"></span></div>
      ${pwField('l-pw', 'password', 'Password', '', 'current-password')}
      <button class="btn primary lg" type="submit">Log in</button>
      <p class="auth-alt">New here? <a href="#/register">Create an account</a></p>
    </form></div></div>`.toString();
  const form = $('#login-form', view); bindToggles(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(form));
    const errors = {};
    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    showFieldErrors(form, errors);
    $('[data-form-alert]', form).textContent = '';
    if (Object.keys(errors).length) return;
    const btn = $('[type=submit]', form); btn.disabled = true; btn.textContent = 'Logging in...';
    try {
      const res = await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      ctx.setSession(res.token, res.user);
      toast(`Welcome back, ${res.user.name.split(' ')[0]}.`);
      ctx.go('#/dashboard');
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Log in';
      $('[data-form-alert]', form).textContent = err.message;   // generic message for wrong credentials (REQ 4.1-5)
    }
  });
}

export async function register(view, ctx) {
  view.innerHTML = html`<div class="auth"><div class="auth-card">${side('Start tracking today')}
    <form class="auth-form" novalidate id="reg-form">
      <h1>Create your account</h1><p class="sub">It takes less than a minute.</p>
      <div class="form-alert" data-form-alert role="alert"></div>
      <div class="field"><label for="r-name">Full name</label><input class="input" id="r-name" name="name" autocomplete="name" maxlength="50" autofocus><span class="err" data-err="name"></span></div>
      <div class="field"><label for="r-email">Email</label><input class="input" id="r-email" name="email" type="email" autocomplete="email"><span class="err" data-err="email"></span></div>
      ${pwField('r-pw', 'password', 'Password', '8 to 16 characters with at least one letter and one number.', 'new-password')}
      ${pwField('r-pw2', 'confirmPassword', 'Confirm password', '', 'new-password')}
      <p class="small muted" style="margin-bottom:14px">By creating an account you accept the <a href="#/register" id="open-privacy">privacy notice</a>.</p>
      <button class="btn primary lg" type="submit">Create account</button>
      <p class="auth-alt">Already registered? <a href="#/login">Log in</a></p>
    </form></div></div>`.toString();
  const form = $('#reg-form', view); bindToggles(form);
  $('#open-privacy', view).addEventListener('click', (e) => { e.preventDefault(); openPrivacy(); });
  const check = (v) => {
    const e = {};
    if (v.name.trim().length < 2) e.name = 'Enter your name (at least 2 characters).';
    if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address.';
    if (v.password.length < 8 || v.password.length > 16) e.password = 'Use 8 to 16 characters.';
    else if (!/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) e.password = 'Include at least one letter and one number.';
    if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match.';
    return e;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    const errors = check(v);
    showFieldErrors(form, errors);
    $('[data-form-alert]', form).textContent = '';
    if (Object.keys(errors).length) return;
    const btn = $('[type=submit]', form); btn.disabled = true;
    try {
      await api('/auth/register', { method: 'POST', body: v });
      toast('Account created. Please log in.');
      ctx.go('#/login');
    } catch (err) {
      btn.disabled = false;
      showFieldErrors(form, err.details);
      $('[data-form-alert]', form).textContent = err.message;
    }
  });
}
