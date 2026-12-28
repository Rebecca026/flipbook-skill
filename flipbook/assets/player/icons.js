
const art={
prev:'<path d="m14.5 5-7 7 7 7"/>',
next:'<path d="m9.5 5 7 7-7 7"/>',
arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
cross:'<path d="m6 6 12 12M6 18 18 6"/>',
right:'<path d="M6 18 18 6M7 6h11v11"/>',
home:'<path d="m3 11 9-8 9 8m-16-2v11h5v-6h4v6h5V9"/>',
audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
check:'<path d="m4 12 5 5L20 6"/>',
ears:'<path d="M3 15v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="5" height="8" rx="2"/><rect x="16" y="12" width="5" height="8" rx="2"/>',
book:'<path d="M12 6c-3-2-6-2-10-2v14c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v14"/>',
max:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
min:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5m-16 0h5v5"/>',
star:'<path d="m12 2 3 6.6 7 .9-5.2 5 .98 7-5.8-3.4-5.8 3.4.98-7L2 9.5l7-.9Z"/>',
plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
pin:'<path d="M12 22C9 18 4 13 4 9a8 8 0 1 1 16 0c0 4-5 9-8 13Z"/><circle cx="12" cy="9" r="2.7"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M11 11h1v5m-1 0h2m-1-9v.3"/>',
search:'<circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5 5"/>',
map:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15M15 6v15"/>',
eye:'<path d="M1.5 12Q12-3 22.5 12 12 27 1.5 12Z"/><circle cx="12" cy="12" r="3.3"/>',
};
function ic(n){return `<svg class="ico ${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[n]||art.right}</svg>`}
