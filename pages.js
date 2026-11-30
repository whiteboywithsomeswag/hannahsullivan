/* About and Contact pages */
const EMAIL = 'Hannah.sullivan.photography@gmail.com';

/* Shows images/about.jpg (or .jpeg / .png / .webp) once you add it */
(function loadAboutPhoto() {
  const img = document.getElementById('about-photo');
  const names = ['about.jpg', 'about.JPG', 'about.jpeg', 'about.JPEG',
                 'about.png', 'about.PNG', 'about.webp'];
  let i = 0;
  img.onload = () => {
    img.hidden = false;
    document.getElementById('about-placeholder').hidden = true;
  };
  img.onerror = () => { if (++i < names.length) img.src = `images/${names[i]}`; };
  img.src = `images/${names[i]}`;
})();

/* Contact form: builds an email in the visitor's own email app */
document.getElementById('contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.target);
  const subject = encodeURIComponent(form.get('subject').trim());
  const body = encodeURIComponent(
    `${form.get('message').trim()}\n\nFrom: ${form.get('name').trim()}`);
  window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
  document.getElementById('form-status').textContent =
    `Your email app should open. Press send there to deliver your message. If nothing opens, email ${EMAIL} directly.`;
});

document.getElementById('copy-email').addEventListener('click', async () => {
  const status = document.getElementById('copy-status');
  try {
    await navigator.clipboard.writeText(EMAIL);
    status.textContent = 'Copied';
  } catch {
    status.textContent = 'Please select the address and copy it';
  }
});
