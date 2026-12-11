/** Progressive enhancements for account forms: password reveal, strength meter, CNPJ formatting, loading state. */
const eye = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const eyeOff = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.4 6.9C3.9 8.6 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

function strength(value: string) {
  if (!value) return 0;
  let score = value.length >= 15 ? 2 : value.length >= 10 ? 1 : 0;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value) || /[^\w\s]/.test(value) || /\s/.test(value)) score++;
  return Math.max(1, Math.min(4, value.length < 15 ? Math.min(score, 2) : score));
}
const labels = ["", "Fraca", "Razoável", "Boa", "Excelente"];

export function enhanceForms(root: ParentNode = document) {
  root.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach((input) => {
    if (input.closest(".field-pass")) return;
    const wrap = document.createElement("span"); wrap.className = "field-pass";
    input.replaceWith(wrap); wrap.append(input);
    const toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "field-pass__toggle"; toggle.innerHTML = eye; toggle.setAttribute("aria-label", "Mostrar senha");
    toggle.addEventListener("click", () => { const show = input.type === "password"; input.type = show ? "text" : "password"; toggle.innerHTML = show ? eyeOff : eye; toggle.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha"); input.focus(); });
    wrap.append(toggle);
    if (input.autocomplete === "new-password" && input.name !== "confirmation") {
      const meter = document.createElement("span"); meter.className = "strength"; meter.innerHTML = "<i></i><i></i><i></i><i></i>"; meter.setAttribute("aria-hidden", "true");
      const label = document.createElement("span"); label.className = "strength-label"; label.setAttribute("aria-live", "polite");
      wrap.after(meter, label);
      input.addEventListener("input", () => { const level = strength(input.value); meter.dataset.level = String(level); label.textContent = input.value ? `Força da senha: ${labels[level]}${input.value.length < 15 ? ` · faltam ${15 - input.value.length} caracteres` : ""}` : ""; });
    }
  });
  root.querySelectorAll<HTMLInputElement>('input[name="cnpj"]').forEach((input) => {
    input.addEventListener("input", () => {
      const raw = input.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 14);
      // Only format when the value is purely numeric or alphanumeric CNPJ-shaped; keep caret sane by formatting on the full value.
      const parts = [raw.slice(0, 2), raw.slice(2, 5), raw.slice(5, 8), raw.slice(8, 12), raw.slice(12, 14)];
      let out = parts[0];
      if (parts[1]) out += "." + parts[1]; if (parts[2]) out += "." + parts[2]; if (parts[3]) out += "/" + parts[3]; if (parts[4]) out += "-" + parts[4];
      if (out !== input.value) input.value = out;
    });
  });
  root.querySelectorAll<HTMLFormElement>("form").forEach((form) => {
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!submit) return;
    new MutationObserver(() => submit.classList.toggle("is-loading", submit.disabled)).observe(submit, { attributes: true, attributeFilter: ["disabled"] });
  });
}
