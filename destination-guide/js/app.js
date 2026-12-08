// The Destination Guide page: renders the destination cards and keeps the
// page state (the interest filter and the opened destination) that the
// assistant reads and changes through site-actions.js.
import { GuideData } from "./guide-data.js";

/**
 * The page object the actions wrap. One instance lives on the page.
 */
export class GuidePage {
  constructor() {
    this.interestFilter = "";
    this.openDestinationId = "";
  }

  /**
   * The state the assistant reads: the guide's facts plus the page's filter.
   *
   * :return: Plain JSON state.
   */
  getState() {
    return {
      site: "Nusantara Destination Guide",
      interests: GuideData.INTERESTS,
      destinations: GuideData.summaries(),
      interestFilter: this.interestFilter,
      openDestinationId: this.openDestinationId,
      partners: GuideData.PARTNERS,
    };
  }

  /**
   * Search destinations, the same lookup the page's filter buttons run.
   *
   * :param interest: An interest id, or "" for any.
   * :param maxDays: The visitor's day count, or 0 for any.
   * :return: The matching summaries.
   */
  search(interest, maxDays) {
    return { ok: true, results: GuideData.search(interest || "", maxDays || 0) };
  }

  /**
   * One destination in full.
   *
   * :param id: The destination id.
   * :return: The destination, or {ok: false, reason}.
   */
  getDestination(id) {
    const destination = GuideData.byId(id);
    if (!destination) {
      return { ok: false, reason: `The guide has no destination with id "${id}".`, field: "id" };
    }
    return { ok: true, destination: destination };
  }

  /**
   * Set the page's interest filter and re-render the cards.
   *
   * :param interest: An interest id, or "" for all.
   * :return: The updated state, or {ok: false, reason}.
   */
  setInterestFilter(interest) {
    if (interest && !GuideData.INTERESTS.includes(interest)) {
      return { ok: false, reason: `"${interest}" is not an interest the guide filters by.`, field: "interest" };
    }
    this.interestFilter = interest || "";
    this.render();
    return { ok: true, ...this.getState() };
  }

  /**
   * Open one destination's detail on the page.
   *
   * :param id: The destination id.
   * :return: The updated state, or {ok: false, reason}.
   */
  openDestination(id) {
    const found = this.getDestination(id);
    if (!found.ok) {
      return found;
    }
    this.openDestinationId = id;
    this.render();
    return { ok: true, ...this.getState() };
  }

  /**
   * Render the cards and the open detail into the page. No-op without a DOM.
   */
  render() {
    if (typeof document === "undefined") {
      return;
    }
    const list = document.getElementById("destination-list");
    if (list) {
      const shown = GuideData.search(this.interestFilter, 0);
      list.textContent = shown.map((d) => `${d.name} (${d.region}) — ${d.highlight}`).join("\n");
    }
    const detail = document.getElementById("destination-detail");
    if (detail) {
      const destination = GuideData.byId(this.openDestinationId);
      detail.textContent = destination
        ? `${destination.name}: ${destination.attractions.join(", ")}. Best season: ${destination.bestSeason}. Ideal stay: ${destination.idealDays.min}–${destination.idealDays.max} days.`
        : "Pick a destination to see its attractions, best season and ideal stay.";
    }
    const filterNote = document.getElementById("filter-note");
    if (filterNote) {
      filterNote.textContent = this.interestFilter ? `Showing: ${this.interestFilter}` : "Showing: all destinations";
    }
  }
}

/**
 * The page singleton, shared by the page script, site.js and the actions.
 */
export class App {
  static page = new GuidePage();
}

// Wire the page's own controls to the same operations the assistant calls.
if (typeof document !== "undefined") {
  App.page.render();
  for (const button of document.querySelectorAll("[data-interest]")) {
    button.addEventListener("click", () => App.page.setInterestFilter(button.getAttribute("data-interest")));
  }
  for (const button of document.querySelectorAll("[data-destination]")) {
    button.addEventListener("click", () => App.page.openDestination(button.getAttribute("data-destination")));
  }
}
