/** Star ratings: read-only text and an accessible radio-button input. */
import { html } from '../core/dom.js';

/** '★★★★☆' for screen and print; the number is shown next to it by callers. */
export function starsText(rating) {
  const full = Math.round(Number(rating) || 0);
  return html`<span class="stars-text" aria-label="${rating} out of 5 stars">${'★'.repeat(full)}${'☆'.repeat(5 - full)}</span>`;
}

/** Radio stars, same markup as the trip rating (styled in dashboard.css). */
export function starInput(name, legend) {
  return html`<fieldset class="form-field">
    <legend>${legend} <span class="req" aria-hidden="true">*</span></legend>
    <div class="stars" role="radiogroup" aria-label="${legend}">${[1, 2, 3, 4, 5].map((n) => html`<label class="star"><input type="radio" name="${name}" value="${n}" class="visually-hidden"><span aria-hidden="true">★</span><span class="visually-hidden">${n} star${n > 1 ? 's' : ''}</span></label>`)}</div>
    <span class="field-error" id="err-${name}" hidden></span>
  </fieldset>`;
}
