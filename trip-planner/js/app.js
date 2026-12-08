// The Trip Planner page: keeps the itinerary form's state, a version counter
// and the saved itineraries, which the assistant reads and changes through
// site-actions.js. Saved itineraries live only in this page until refresh.
import { PlannerData } from "./planner-data.js";

/**
 * The page object the actions wrap. One instance lives on the page.
 */
export class PlannerPage {
  constructor() {
    this.form = { destinationIds: [], days: 0, travelers: 1, style: "family", budgetIdr: 0 };
    this.saved = [];
    this.version = 0;
    this.saveCount = 0;
  }

  /**
   * The state the assistant reads: the planner's facts plus the page's form,
   * its version and the saved itineraries.
   *
   * :return: Plain JSON state.
   */
  getState() {
    return {
      site: "Nusantara Trip Planner",
      destinations: PlannerData.DESTINATIONS,
      styles: PlannerData.STYLES,
      styleNotes: PlannerData.STYLE_NOTES,
      rules: PlannerData.RULES,
      form: { ...this.form, destinationIds: [...this.form.destinationIds] },
      savedItineraries: this.saved.map((entry) => ({ ...entry })),
      version: this.version,
      partners: PlannerData.PARTNERS,
    };
  }

  /**
   * Fill the itinerary form. Refuses an empty or duplicated destination list
   * and unknown styles before changing anything; pacing and budget are
   * checked by checkItinerary, so the visitor can still edit towards a fix.
   *
   * :param form: {destinationIds, days, travelers, style, budgetIdr}.
   * :return: The updated state, or {ok: false, reason, field}.
   */
  fillForm(form) {
    const ids = form.destinationIds || [];
    if (!ids.length) {
      return { ok: false, reason: "Pick at least one destination.", field: "destinationIds" };
    }
    const seen = new Set();
    for (const id of ids) {
      if (!PlannerData.ids().includes(id)) {
        return { ok: false, reason: `The planner does not offer a destination with id "${id}".`, field: "destinationIds" };
      }
      if (seen.has(id)) {
        return { ok: false, reason: `Destination "${id}" is listed twice.`, field: "destinationIds" };
      }
      seen.add(id);
    }
    if (!PlannerData.STYLES.includes(form.style)) {
      return { ok: false, reason: `"${form.style}" is not a trip style the planner knows.`, field: "style" };
    }
    this.form = {
      destinationIds: [...ids],
      days: form.days,
      travelers: form.travelers,
      style: form.style,
      budgetIdr: form.budgetIdr || 0,
    };
    this.version += 1;
    this.render();
    return { ok: true, ...this.getState() };
  }

  /**
   * Clear the itinerary form back to its defaults.
   *
   * :return: The updated state.
   */
  clearForm() {
    this.form = { destinationIds: [], days: 0, travelers: 1, style: "family", budgetIdr: 0 };
    this.version += 1;
    this.render();
    return { ok: true, ...this.getState() };
  }

  /**
   * Check the current form against the planner's rules, and against the
   * version the caller read, so a stale save is refused. Changes nothing.
   *
   * :param expectedVersion: The version the caller read, or undefined.
   * :return: {ok: true, summary, version} or {ok: false, reason, field}.
   */
  checkItinerary(expectedVersion) {
    if (expectedVersion !== undefined && expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `The itinerary form changed since it was read (version ${expectedVersion}, now ${this.version}). Read the state again and check the current form.`,
        field: "expectedVersion",
      };
    }
    const checked = PlannerData.checkItinerary(this.form);
    if (!checked.ok) {
      return checked;
    }
    return { ok: true, summary: checked.summary, version: this.version };
  }

  /**
   * Save the current itinerary with its own code. Runs the same check first
   * and refuses what it refuses, including a stale version.
   *
   * :param expectedVersion: The version the caller read.
   * :return: The receipt, or {ok: false, reason, field}.
   */
  saveItinerary(expectedVersion) {
    const checked = this.checkItinerary(expectedVersion);
    if (!checked.ok) {
      return checked;
    }
    this.saveCount += 1;
    const code = PlannerPage.codeFor(this.saveCount);
    const entry = { code: code, ...checked.summary };
    this.saved.push(entry);
    this.version += 1;
    this.render();
    return { ok: true, saved: entry, version: this.version };
  }

  /**
   * A deterministic itinerary code for the nth save, such as NTA-7KQ2.
   * Deterministic so tests and demos can name the code they expect.
   *
   * :param count: The save number, from 1.
   * :return: The code.
   */
  static codeFor(count) {
    const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let n = count * 7919 + 104729;
    let suffix = "";
    for (let i = 0; i < 4; i += 1) {
      suffix += alphabet[n % alphabet.length];
      n = Math.floor(n / alphabet.length);
    }
    return `NTA-${suffix}`;
  }

  /**
   * Render the form summary and saved itineraries. No-op without a DOM.
   */
  render() {
    if (typeof document === "undefined") {
      return;
    }
    const summary = document.getElementById("itinerary-summary");
    if (summary) {
      const names = this.form.destinationIds.map(
        (id) => (PlannerData.DESTINATIONS.find((d) => d.id === id) || {}).name || id,
      );
      summary.textContent = names.length
        ? `${names.join(" + ")}, ${this.form.days} days, ${this.form.travelers} traveler(s), ${this.form.style}` +
          (this.form.budgetIdr ? `, budget IDR ${this.form.budgetIdr.toLocaleString("en-US")}` : ", no budget set") +
          ` (form version ${this.version})`
        : "No itinerary in the form yet. Pick destinations or ask the assistant.";
    }
    const saved = document.getElementById("saved-itineraries");
    if (saved) {
      saved.textContent = this.saved.length
        ? this.saved.map((entry) => `${entry.code}: ${entry.destinations.join(" + ")}, ${entry.days} days, ${entry.style}`).join("\n")
        : "No saved itineraries yet.";
    }
    for (const box of document.querySelectorAll("[data-destination-checkbox]")) {
      box.checked = this.form.destinationIds.includes(box.getAttribute("data-destination-checkbox"));
    }
    const days = document.getElementById("plan-days");
    if (days) {
      days.value = this.form.days ? String(this.form.days) : "";
    }
    const travelers = document.getElementById("plan-travelers");
    if (travelers) {
      travelers.value = String(this.form.travelers);
    }
    const style = document.getElementById("plan-style");
    if (style) {
      style.value = this.form.style;
    }
    const budget = document.getElementById("plan-budget");
    if (budget) {
      budget.value = this.form.budgetIdr ? String(this.form.budgetIdr) : "";
    }
  }
}

/**
 * The page singleton, shared by the page script, site.js and the actions.
 */
export class App {
  static page = new PlannerPage();
}

// Wire the page's own form to the same operations the assistant calls.
if (typeof document !== "undefined") {
  App.page.render();
  const form = document.getElementById("plan-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const ids = [];
      for (const box of document.querySelectorAll("[data-destination-checkbox]")) {
        if (box.checked) {
          ids.push(box.getAttribute("data-destination-checkbox"));
        }
      }
      const days = document.getElementById("plan-days");
      const travelers = document.getElementById("plan-travelers");
      const style = document.getElementById("plan-style");
      const budget = document.getElementById("plan-budget");
      App.page.fillForm({
        destinationIds: ids,
        days: days ? Number(days.value) : 0,
        travelers: travelers ? Number(travelers.value) : 1,
        style: style ? style.value : "family",
        budgetIdr: budget ? Number(budget.value) || 0 : 0,
      });
    });
  }
  const checkButton = document.getElementById("plan-check");
  if (checkButton) {
    checkButton.addEventListener("click", () => {
      const result = App.page.checkItinerary();
      const note = document.getElementById("plan-check-result");
      if (note) {
        note.textContent = result.ok
          ? "This itinerary fits the planner's rules. You can save it."
          : `Not yet: ${result.reason}`;
      }
    });
  }
  const saveButton = document.getElementById("plan-save");
  if (saveButton) {
    saveButton.addEventListener("click", () => {
      const result = App.page.saveItinerary(App.page.version);
      const note = document.getElementById("plan-check-result");
      if (note) {
        note.textContent = result.ok ? `Saved as ${result.saved.code}.` : `Not saved: ${result.reason}`;
      }
    });
  }
}
