import { api } from '../api.js';
import { html, $, icon, toast, showFieldErrors } from '../ui.js';
import { openPrivacy } from '../privacy.js';

export default async function profile(view, ctx) {
  const u = ctx.state.user;
  view.innerHTML = html`
    <div class="page-head"><div><h1>Profile and settings</h1><p>Manage your account details and password.</p></div></div>
    <div class="grid g2" style="align-items:start">
      <section class="card"><div class="card-head"><h2>Account</h2></div>
        <form id="p-form" novalidate>
          <div class="field"><label for="p-name">Full name</label><input class="input" id="p-name" name="name" maxlength="50" value="${u.name}"><span class="err" data-err="name"></span></div>
          <div class="field"><label for="p-email">Email</label><input class="input" id="p-email" value="${u.email}" disabled><span class="hint">Your email is your login and cannot be changed.</span></div>
          <button class="btn primary" type="submit">Save changes</button></form></section>
      <section class="card"><div class="card-head"><h2>Change password</h2></div>
        <form id="pw-form" novalidate>
          <div class="field"><label for="pw-cur">Current password</label><input class="input" id="pw-cur" name="currentPassword" type="password" autocomplete="current-password"><span class="err" data-err="currentPassword"></span></div>
          <div class="field"><label for="pw-new">New password</label><input class="input" id="pw-new" name="newPassword" type="password" autocomplete="new-password"><span class="hint">8 to 16 characters with at least one letter and one number.</span><span class="err" data-err="newPassword"></span></div>
          <div class="field"><label for="pw-cf">Confirm new password</label><input class="input" id="pw-cf" name="confirmPassword" type="password" autocomplete="new-password"><span class="err" data-err="confirmPassword"></span></div>
          <button class="btn primary" type="submit">Update password</button></form></section>
      <section class="card"><div class="card-head"><h2>Session</h2></div><p class="muted" style="margin-bottom:14px">Logging out ends this session on this device.</p>
        <div class="actions"><button class="btn ghost" id="p-logout">${icon('logout', 18)}Log out</button><button class="btn ghost" id="p-privacy">${icon('shield', 18)}Privacy notice</button></div></section>
    </div>`.toString();

  $('#p-form', view).addEventListener('submit', async (e) => {
    e.preventDefault();
    try { const r = await api('/profile', { method: 'PUT', body: { name: e.target.name.value } }); ctx.state.user = r.user; showFieldErrors(e.target); toast('Profile updated.'); ctx.refresh(); }
    catch (err) { showFieldErrors(e.target, err.details || { name: err.message }); }
  });
  $('#pw-form', view).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target; const v = Object.fromEntries(new FormData(form));
    const errors = {};
    if (!v.currentPassword) errors.currentPassword = 'Enter your current password.';
    if (v.newPassword !== v.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    showFieldErrors(form, errors);
    if (Object.keys(errors).length) return;
    try { await api('/profile/password', { method: 'PUT', body: v }); form.reset(); toast('Password updated.'); }
    catch (err) { showFieldErrors(form, err.details || { newPassword: err.message }); }
  });
  $('#p-logout', view).addEventListener('click', () => ctx.logout());
  $('#p-privacy', view).addEventListener('click', openPrivacy);
}
