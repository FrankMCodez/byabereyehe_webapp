/**
 * Share a link: the device share sheet where available, otherwise copy to clipboard.
 */
import { toast } from '../components/toast.js';

export async function shareLink({ title, text, url }) {
  const absolute = new URL(url, window.location.href).href;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: absolute });
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') return; // user closed the sheet
    }
  }
  try {
    await navigator.clipboard.writeText(absolute);
    toast('Link copied');
  } catch {
    window.prompt('Copy this link:', absolute);
  }
}
