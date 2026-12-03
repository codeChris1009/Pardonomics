// Shared by the server layout (boot script) and the client toggle.
export const THEME_STORAGE_KEY = "pardonomics-theme";

/** Runs in <head> before first paint so a stored choice never flashes the wrong theme. */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
