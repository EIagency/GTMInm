// GTM in Motion: navigation and enquiry form

// 1. Mobile navigation
const toggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('.mobile-nav');
function closeNav() { toggle?.setAttribute('aria-expanded', 'false'); toggle?.setAttribute('aria-label', 'Open navigation'); if (mobileNav) mobileNav.hidden = true; }
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  if (mobileNav) mobileNav.hidden = !open;
});
mobileNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));
window.addEventListener('resize', () => { if (innerWidth > 920) closeNav(); });

// 2. Copyright year
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// 3. Where the visitor came from (UTM tags + referrer)
(function initAttribution() {
  try {
    const params = new URLSearchParams(window.location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(field => {
      const val = params.get(field);
      if (val) sessionStorage.setItem(field, val);
      const el = document.getElementById(field);
      if (el) el.value = sessionStorage.getItem(field) || '';
    });
    const refEl = document.getElementById('referrer');
    if (refEl) refEl.value = document.referrer || 'direct';
  } catch (e) { /* storage blocked: carry on without attribution */ }
})();

// 4. Enquiry form: posts to /api/enquiry, falls back to email if that fails
const leadForm = document.getElementById('lead-form');
const submitBtn = document.getElementById('form-submit-btn');
const feedbackEl = document.getElementById('form-feedback');
const TEAM_EMAIL = 'hello@gtminmotion.com';

function escapeHTML(str) {
  return String(str).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
}

leadForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!leadForm.reportValidity()) return;
  const f = new FormData(leadForm);
  const get = k => String(f.get(k) || '').trim();

  if (get('_gotcha')) { leadForm.reset(); return; }

  const payload = {
    name: get('name'), company: get('company'), phone: get('phone'), email: get('email'),
    reply_by: get('reply_by'), interest: get('interest'), message: get('message'),
    utm_source: get('utm_source'), utm_medium: get('utm_medium'), utm_campaign: get('utm_campaign'),
    utm_term: get('utm_term'), utm_content: get('utm_content'),
    referrer: get('referrer') || document.referrer || 'direct',
    submitted_at: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  };

  const originalBtnHTML = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';
  feedbackEl.className = 'form-feedback';
  feedbackEl.textContent = '';

  try {
    const response = await fetch('/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    feedbackEl.className = 'form-feedback is-success';
    feedbackEl.innerHTML = `<strong>Thanks, ${escapeHTML(payload.name)}. Got it.</strong> We'll be in touch by ${escapeHTML(payload.reply_by || 'phone')} the same working day.`;
    leadForm.reset();
    if (typeof window.va === 'function') window.va('event', { name: 'enquiry', interest: payload.interest });
  } catch (err) {
    console.warn('Enquiry send failed, offering email instead:', err);
    const subject = `Enquiry from ${payload.company}: ${payload.interest}`;
    const body = `Name: ${payload.name}\nBusiness: ${payload.company}\nMobile: ${payload.phone}\nEmail: ${payload.email || '-'}\nBest way to reply: ${payload.reply_by}\nProblem: ${payload.interest}\n\nAnything else:\n${payload.message || 'Nothing added'}`;
    const mailto = `mailto:${TEAM_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    feedbackEl.className = 'form-feedback is-error';
    feedbackEl.innerHTML = `<strong>That didn't send.</strong> Please <a href="${mailto}">email it to us instead</a>, it's all filled in for you.`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalBtnHTML;
  }
});
