// Ícones de traço, 24x24, no mesmo desenho em todo o app.
const P = {
  prev: '<path d="M14.5 5 8 12l6.5 7"/>', next: '<path d="M9.5 5 16 12l-6.5 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  more: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 21h4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.3 11v5M13.7 11v5"/>',
  edit: '<path d="M4.5 19.5l1-4L16 5l3 3L8.500 18.500z"/>', tomorrow: '<path d="M4 12h13M12 6.500 17.500 12 12 17.500M20.500 5v14"/>',
  move: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  agenda: '<rect x="4" y="5.500" width="16" height="15" rx="2.500"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4"/>',
  tasks: '<path d="M4 6.500l1.800 1.800L9 5M4 16.500l1.800 1.800L9 15M12.500 7H20M12.500 17H20"/>',
  goals: '<path d="M6 21V4M6 5h11.500l-2.500 4 2.500 4H6"/>',
  habits: '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M20 3.500v4h-4M8.800 12.200l2.300 2.300 4.300-4.600"/>',
  money: '<rect x="3.500" y="6.500" width="17" height="12.500" rx="2.500"/><path d="M3.500 10.500h17M15.500 15h1.500"/>',
  cart: '<path d="M3.500 5H6l2.200 10.500h9.600L20 8H6.700"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16.500" cy="19" r="1.300"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.700a2.500 2.500 0 1 1 3.600 2.200c-.700.400-1.100.900-1.100 1.700M12 16.700v.100"/>',
  save: '<path d="M12 4v11M7.500 8 12 3.500 16.500 8M5 14v5.500h14V14"/>', open: '<path d="M12 3.500v11M7.500 10.500 12 15l4.500-4.500M5 14v5.500h14V14"/>',
  refresh: '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M20 3.500v4h-4"/>'
}
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`
