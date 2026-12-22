let timer = 0;
/** One line of status at a time, announced politely to screen readers. */
export function showToast(message: string, ms = 2800) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = message; el.classList.add('on');
  clearTimeout(timer); timer = window.setTimeout(() => el!.classList.remove('on'), ms);
}
