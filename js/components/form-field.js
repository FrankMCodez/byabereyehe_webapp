/**
 * Form fields with labels, hints and inline errors, plus validation helpers.
 *
 *   field({ name: 'email', label: 'Email', type: 'email', required: true })
 *   const data = validateForm(form, { email: [rules.required(), rules.email()] });
 *   if (!data) return;   // errors are shown next to each field
 */
import { html } from '../core/dom.js';

const errId = (name) => `err-${name}`;
const hintId = (name) => `hint-${name}`;

function describedBy(name, hint) {
  return hint ? `${hintId(name)} ${errId(name)}` : errId(name);
}

export function field(opts) {
  const { name, label, type = 'text', value = '', required = false, hint = '', options = [], placeholder = '', autocomplete = '', inputmode = '', rows = 3, min, max, step } = opts;
  const req = required ? html` <span class="req" aria-hidden="true">*</span>` : '';
  const hintEl = hint ? html`<span class="field-hint" id="${hintId(name)}">${hint}</span>` : '';
  const errorEl = html`<span class="field-error" id="${errId(name)}" hidden></span>`;

  if (type === 'checkbox') {
    return html`<div class="form-field field-check">
      <label class="check-row"><input type="checkbox" name="${name}"${value ? html` checked` : ''} aria-describedby="${describedBy(name, hint)}"> <span>${label}</span></label>
      ${hintEl}${errorEl}
    </div>`;
  }

  if (type === 'radio') {
    return html`<fieldset class="form-field field-radio" aria-describedby="${describedBy(name, hint)}">
      <legend>${label}${req}</legend>
      <div class="radio-row">
        ${options.map((o) => html`<label class="radio-pill"><input type="radio" name="${name}" value="${o.value}"${String(o.value) === String(value) ? html` checked` : ''}> <span>${o.label}</span></label>`)}
      </div>
      ${hintEl}${errorEl}
    </fieldset>`;
  }

  let control;
  const common = html`id="f-${name}" name="${name}"${required ? html` required aria-required="true"` : ''} aria-describedby="${describedBy(name, hint)}"`;
  if (type === 'select') {
    control = html`<select ${common}>${options.map((o) => html`<option value="${o.value}"${String(o.value) === String(value) ? html` selected` : ''}>${o.label}</option>`)}</select>`;
  } else if (type === 'textarea') {
    control = html`<textarea ${common} rows="${rows}" placeholder="${placeholder}">${value}</textarea>`;
  } else {
    control = html`<input ${common} type="${type}" value="${value}" placeholder="${placeholder}"${autocomplete ? html` autocomplete="${autocomplete}"` : ''}${inputmode ? html` inputmode="${inputmode}"` : ''}${min !== undefined ? html` min="${min}"` : ''}${max !== undefined ? html` max="${max}"` : ''}${step !== undefined ? html` step="${step}"` : ''}>`;
  }
  return html`<div class="form-field">
    <label for="f-${name}">${label}${req}</label>
    ${control}
    ${hintEl}${errorEl}
  </div>`;
}

/** Read a form into a plain object. Checkboxes become booleans. */
export function readForm(form) {
  const data = {};
  Array.from(form.elements).forEach((el) => {
    if (!el.name || el.disabled) return;
    if (el.type === 'checkbox') data[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; else if (!(el.name in data)) data[el.name] = ''; }
    else data[el.name] = el.value.trim();
  });
  return data;
}

function showError(form, name, message) {
  const err = form.querySelector(`#${errId(name)}`);
  const input = form.elements[name];
  if (err) { err.textContent = message || ''; err.hidden = !message; }
  const inputs = input && input.length !== undefined && !input.tagName ? Array.from(input) : [input];
  inputs.filter(Boolean).forEach((el) => el.setAttribute('aria-invalid', message ? 'true' : 'false'));
}

/** Validate with { name: [rule, …] }. Shows inline errors; returns data or null. */
export function validateForm(form, ruleMap = {}) {
  const data = readForm(form);
  let firstInvalid = null;
  Object.entries(ruleMap).forEach(([name, rules]) => {
    const message = rules.map((rule) => rule(data[name], data)).find(Boolean) || '';
    showError(form, name, message);
    if (message && !firstInvalid) firstInvalid = name;
  });
  if (firstInvalid) {
    const el = form.elements[firstInvalid];
    const target = el && el.length !== undefined && !el.tagName ? el[0] : el;
    if (target && target.focus) target.focus();
    return null;
  }
  return data;
}

export function clearErrors(form) {
  form.querySelectorAll('.field-error').forEach((e) => { e.textContent = ''; e.hidden = true; });
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.setAttribute('aria-invalid', 'false'));
}

export const rules = {
  required: (msg = 'This field is required.') => (v) => (v === '' || v === undefined || v === null || v === false ? msg : ''),
  email: (msg = 'Enter a valid email address.') => (v) => (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? msg : ''),
  phoneRW: (msg = 'Enter a Rwandan mobile number, e.g. 078 123 4567.') => (v) => (v && !/^(?:\+?250|0)?7\d{8}$/.test(String(v).replace(/[\s-]/g, '')) ? msg : ''),
  minLength: (n, msg) => (v) => (v && v.length < n ? msg || `Use at least ${n} characters.` : ''),
  pattern: (re, msg) => (v) => (v && !re.test(v) ? msg : ''),
  matches: (other, msg = "These don't match.") => (v, data) => (v !== data[other] ? msg : ''),
  min: (n, msg) => (v) => (v !== '' && Number(v) < n ? msg || `Must be at least ${n}.` : ''),
};
