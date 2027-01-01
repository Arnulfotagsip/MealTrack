/** Runs in the page head: the browser can offer the install before React has loaded. */
export const INSTALL_SCRIPT = `(()=>{const n=()=>dispatchEvent(new Event("installchange"));addEventListener("beforeinstallprompt",e=>{e.preventDefault();window.installPrompt=e;n()});addEventListener("appinstalled",()=>{window.installPrompt=null;window.appInstalled=true;n()})})()`;
