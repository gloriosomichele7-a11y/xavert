const email = "support@xavert.com";
const selector = ':is(.xavert-site-footer__link, .xavert-footer-support, #mobile-more a)[href="mailto:' + email + '"]';
const dialog = document.createElement("dialog");
dialog.id = "xavert-contact";
dialog.setAttribute("aria-labelledby", "contact-title");
dialog.setAttribute("aria-describedby", "contact-question");
dialog.innerHTML = `
  <div class="contact-heading">
    <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>
    <button type="button" aria-label="Close"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
  </div>
  <h2 id="contact-title">Contact <span translate="no">XAVERT</span></h2>
  <p id="contact-question">Questions, suggestions or technical issues?</p>
  <input readonly dir="ltr" translate="no" class="notranslate" aria-label="Email address" value="${email}">
  <button type="button" autofocus>
    <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>
    <span>Copy email</span>
  </button>
  <p role="status"></p>
  <a href="mailto:${email}">Open email app</a>
  <p>If no app opens, copy the address and use your email service.</p>`;

const [close, copy] = dialog.querySelectorAll("button");
const address = dialog.querySelector("input");
const status = dialog.querySelector("[role=status]");
let session = 0;
close.onclick = () => dialog.close();
address.onclick = () => address.select();
copy.onclick = async () => {
  const current = ++session;
  try {
    await navigator.clipboard.writeText(email);
    if (current === session && dialog.open) status.textContent = "Email copied.";
  } catch {
    if (current !== session || !dialog.open) return;
    address.focus();
    address.select();
    status.textContent = "Use Copy on your device or press Ctrl+C or Command+C.";
  }
};

// Keep tool shortcuts from editing the document while Contact has focus.
dialog.addEventListener("keydown", event => event.stopPropagation());
document.addEventListener("click", event => {
  const trigger = event.target.closest?.(selector);
  if (!trigger || !dialog.showModal || event.defaultPrevented) return;
  event.preventDefault();
  if (dialog.open) return;
  const more = trigger.closest("#mobile-more");
  const origin = more ? document.querySelector("#mobile-tabs button") : trigger;
  more?.close();
  origin?.focus({preventScroll:true});
  if (!dialog.isConnected) document.body.append(dialog);
  session++;
  status.textContent = "";
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.onclose = () => {
    if (!dialog.open && origin?.isConnected) origin.focus({preventScroll:true});
  };
});
