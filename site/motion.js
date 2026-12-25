// Small, short animations, skipped when the device asks for less motion.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const ease = { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' };

export const fade = node => {
  if (!still.matches) node.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], ease);
};
