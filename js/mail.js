// The address is put together here, so that address collectors do not find it in the page.
const to = ['1002376832', 'educ.org.il'].join('@');
export function mail(a, subject) { a.textContent = to; a.href = `mailto:${to}?subject=${encodeURIComponent(subject)}`; }
const s = document.querySelector('#mail-acc'); if (s) mail(s, 'עיר על הקצה: פנייה בנושא נגישות');
