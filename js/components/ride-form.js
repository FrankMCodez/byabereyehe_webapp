/**
 * Ride request form shared by the public Ride Me Home page (guests) and the
 * General user Rides page. bindRideForm(form, { onSubmit(data) }) keeps the
 * fare estimate live and validates inline.
 */
import { html, render, $ } from '../core/dom.js';
import { money } from '../core/format.js';
import { SAFETY_FEATURES } from '../data/rides.js';
import { rideTypes, estimateFare, rideType } from '../services/rides.js';
import { field, validateForm, rules } from './form-field.js';

export function rideFormFields({ from = '', to = '', car = '', type = 'driver' } = {}) {
  const types = rideTypes();
  return html`
    ${field({ name: 'type', label: 'Ride type', type: 'radio', value: type, options: types.filter((t) => t.available).map((t) => ({ value: t.value, label: t.short })), hint: types.find((t) => !t.available) ? `${types.filter((t) => !t.available).map((t) => t.short).join(', ')}: coming later` : '' })}
    ${field({ name: 'from', label: 'Pickup', value: from, required: true, placeholder: 'e.g. Paddock Lounge, Kigali' })}
    ${field({ name: 'to', label: 'Destination', value: to, required: true, autocomplete: 'street-address', placeholder: 'e.g. Kicukiro, Kigali' })}
    <div data-ride-type="driver">${field({ name: 'car', label: 'Your car (the driver drives it)', value: car, placeholder: 'e.g. Toyota RAV4 · RAE 123A', hint: 'Night drivers drive your own car home.' })}</div>
    <div class="row">${SAFETY_FEATURES.map((s) => html`<span class="badge badge-cat">✓ ${s}</span>`)}</div>
    <div class="notice">
      <span class="small">Estimated fare</span>
      <div class="fare" data-fare aria-live="polite"></div>
      <span class="small">Night rate. Your driver confirms the final fare before the trip starts.</span>
    </div>`;
}

export function bindRideForm(form, { onSubmit }) {
  const refresh = () => {
    const type = form.elements.type.value || 'driver';
    form.querySelectorAll('[data-ride-type]').forEach((el) => { el.hidden = el.dataset.rideType !== type; });
    render($('[data-fare]', form), rideType(type).available ? money(estimateFare(type, form.elements.from.value, form.elements.to.value)) : 'Coming later');
  };
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = form.elements.type.value || 'driver';
    const data = validateForm(form, {
      from: [rules.required('Enter a pickup point.')],
      to: [rules.required('Enter a destination.')],
      ...(type === 'driver' ? { car: [rules.required('Tell your driver which car they will drive.')] } : {}),
    });
    if (data) onSubmit({ ...data, type });
  });
  refresh();
}
