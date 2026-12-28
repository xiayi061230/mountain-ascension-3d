const icons={
 sword:'<path d="M20 5l-3 9-8 8-3-3 8-8zM5 15l8 8M3 22l3-3"/>',
 volley:'<path d="M6 21L18 4l1 5-10 14M2 16L9 4l1 5-6 10M14 21l7-12 1 4-5 9"/>',
 wing:'<path d="M12 20C9 9 3 4 1 5c1 8 3 12 9 15M12 20C15 9 21 4 23 5c-1 8-3 12-9 15M4 9l6 7M20 9l-6 7"/>',
 bloodWing:'<path d="M12 22c-3 0-5-2-5-5s5-10 5-10 5 7 5 10-2 5-5 5zM8 13C5 9 2 6 1 6c0 5 1 10 5 12M16 13c3-4 6-7 7-7 0 5-1 10-5 12M13 2L9 7h4l-1 5 5-7h-4z"/>',
 thunder:'<path d="M13 2L4 14h7l-1 8 10-12h-8z"/>',
 array:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M12 1v22M1 12h22M4 4l16 16M4 20L20 4"/><path d="M12 5l6 12H6z"/>',
 dash:'<path d="M2 6h10l-4 5h8M5 17h10l-4 4M13 3l8 9-8 9"/>',
 lock:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
 fly:'<path d="M2 18L21 7l-6 9-9 4zM5 7l8-4 8 1M2 14l8-4"/>',
 interact:'<path d="M12 2l9 10-9 10-9-10zM12 6v7M12 17h.1"/>',
 shield:'<path d="M12 2l8 4v7c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>',
 fire:'<path d="M11 2c2 6-5 7-5 12a7 7 0 1 0 14 0c0-4-2-7-5-9 1 5-4 7-4 7z"/>',
 ice:'<path d="M12 1v22M2 6l20 12M2 18L22 6M9 4l3 3 3-3M9 20l3-3 3 3"/>',
 spirit:'<path d="M12 2l3.5 6.5 7 3.5-7 3.5L12 22l-3.5-6.5L2 12l6.5-3.5z"/><circle cx="12" cy="12" r="3"/>'
};
function svg(path){return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>')+'")'}
export function setIcon(el,id){if(el?.style?.setProperty)el.style.setProperty('--icon',svg(icons[id]||icons.spirit))}
