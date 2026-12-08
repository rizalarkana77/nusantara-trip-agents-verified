// The Budget Estimator page: keeps the estimate form's state and the last
// estimate, which the assistant reads and changes through site-actions.js.
import { CostData } from "./cost-data.js";

/**
 * The page object the actions wrap. One instance lives on the page.
 */
export class EstimatorPage {
  constructor() {
    this.form = { destinationId: "", days: 0, travelers: 1, style: "midrange" };
    this.lastEstimate = null;
  }

  /**
   * The state the assistant reads: the cost tables plus the page's form.
   *
   * :return: Plain JSON state.
   */
  getState() {
    return {
      site: "Nusantara Budget Estimator",
      currency: "IDR",
      styles: CostData.STYLES,
      styleNotes: CostData.STYLE_NOTES,
      destinations: CostData.summary(),
      form: { ...this.form },
      lastEstimate: this.lastEstimate,
      partners: CostData.PARTNERS,
    };
  }

  /**
   * Estimate a trip, the same computation the page's form runs.
   *
   * :param destinationId: The destination id.
   * :param days: How many days.
   * :param travelers: How many people.
   * :param style: A travel style.
   * :return: The estimate, or {ok: false, reason, field}.
   */
  estimate(destinationId, days, travelers, style) {
    return CostData.estimate(destinationId, days, travelers, style);
  }

  /**
   * Fill the page's estimate form and show the resulting estimate.
   * Refuses with the estimator's own reason when the values do not compute.
   *
   * :param destinationId: The destination id.
   * :param days: How many days.
   * :param travelers: How many people.
   * :param style: A travel style.
   * :return: The updated state, or {ok: false, reason, field}.
   */
  setForm(destinationId, days, travelers, style) {
    const result = CostData.estimate(destinationId, days, travelers, style);
    if (!result.ok) {
      return result;
    }
    this.form = { destinationId: destinationId, days: days, travelers: travelers, style: style };
    this.lastEstimate = result.estimate;
    this.render();
    return { ok: true, ...this.getState() };
  }

  /**
   * Render the last estimate into the page. No-op without a DOM.
   */
  render() {
    if (typeof document === "undefined") {
      return;
    }
    const box = document.getElementById("estimate-result");
    if (!box) {
      return;
    }
    const estimate = this.lastEstimate;
    box.textContent = estimate
      ? `${estimate.destinationName}, ${estimate.days} days, ${estimate.travelers} traveler(s), ${estimate.style}: ` +
        `IDR ${estimate.dailyPerPerson.toLocaleString("en-US")} per person per day, ` +
        `flights IDR ${estimate.flightsPerPerson.toLocaleString("en-US")} return from Jakarta, ` +
        `total IDR ${estimate.totalAllTravelers.toLocaleString("en-US")} for everyone. ${estimate.note}`
      : "No estimate yet. Fill the form or ask the assistant.";
    const select = document.getElementById("estimate-destination");
    if (select) {
      select.value = this.form.destinationId;
    }
    const days = document.getElementById("estimate-days");
    if (days) {
      days.value = this.form.days ? String(this.form.days) : "";
    }
    const travelers = document.getElementById("estimate-travelers");
    if (travelers) {
      travelers.value = String(this.form.travelers);
    }
    const style = document.getElementById("estimate-style");
    if (style) {
      style.value = this.form.style;
    }
  }
}

/**
 * The page singleton, shared by the page script, site.js and the actions.
 */
export class App {
  static page = new EstimatorPage();
}

// Wire the page's own form to the same operation the assistant calls.
if (typeof document !== "undefined") {
  App.page.render();
  const form = document.getElementById("estimate-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const destination = document.getElementById("estimate-destination");
      const days = document.getElementById("estimate-days");
      const travelers = document.getElementById("estimate-travelers");
      const style = document.getElementById("estimate-style");
      App.page.setForm(
        destination ? destination.value : "",
        days ? Number(days.value) : 0,
        travelers ? Number(travelers.value) : 1,
        style ? style.value : "midrange",
      );
    });
  }
}
