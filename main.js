/**
 * Ethan Wu — Portfolio Table of Contents scroll tracking
 */

document.addEventListener('DOMContentLoaded', () => {
  initTocSpy();
});

function initTocSpy() {
  const sections = document.querySelectorAll('section[id]');
  const tocLinks = document.querySelectorAll('.page-toc .toc-link');

  if (!sections.length || !tocLinks.length) return;

  const setActive = (id) => {
    tocLinks.forEach(link => {
      if (link.getAttribute('href') === `#${id}`) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'true');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  };

  tocLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('href').slice(1);
      if (targetId) setActive(targetId);
    });
  });

  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        setActive(entry.target.getAttribute('id'));
      }
    });
  }, {
    root: null,
    rootMargin: '-15% 0px -65% 0px',
    threshold: 0
  });

  sections.forEach(section => observer.observe(section));
}
