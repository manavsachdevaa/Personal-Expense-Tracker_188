import { html, openModal } from './ui.js';
// Section 6 (Legal / Compliance): basic privacy notice
export function openPrivacy() {
  openModal({
    title: 'Privacy notice', wide: true,
    body: html`<div class="muted" style="display:grid;gap:12px">
      <p>Kharcha stores personal financial data, so here is exactly how it is used.</p>
      <ul style="margin:0;padding-left:20px;display:grid;gap:6px">
        <li>Your data (name, email, transactions, categories and budgets) is used <b>only for expense tracking</b> inside this academic project.</li>
        <li>It is <b>not shared with any third party</b> and is not used for advertising.</li>
        <li>Passwords are never stored as text. Only a salted, one-way hash is kept.</li>
        <li>You can only see and change your own records.</li>
      </ul>
      <p class="small">Kharcha is a Software Engineering semester project at KIET Deemed To Be University and is not a substitute for professional accounting software.</p>
    </div>
    <div class="modal-actions"><button class="btn primary" data-close>Got it</button></div>`,
  });
}
