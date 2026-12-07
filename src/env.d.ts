/// <reference types="astro/client" />
// The one Lenis instance, shared on window so component scripts (menu, committee) can pause it without importing it.
interface Window { __lenis?: import('lenis').default }
