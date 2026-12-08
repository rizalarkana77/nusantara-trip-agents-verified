// Planning data and itinerary rules for the Nusantara Trip Planner.
// Pure data and functions: the page, the actions module and the bridge all
// use this module. Destination facts live on the Destination Guide site and
// costs on the Budget Estimator site; the planner holds only the destination
// ids its own form offers, the trip styles, and the pacing rules.

/**
 * The planner's own data: destination choices for the form, trip styles,
 * pacing rules, and the partner sites.
 */
export class PlannerData {
  /**
   * The destinations the itinerary form offers. Facts about them (attractions,
   * seasons, ideal stays) come from the Destination Guide, not from here.
   */
  static DESTINATIONS = [
    { id: "bali", name: "Bali" },
    { id: "yogyakarta", name: "Yogyakarta" },
    { id: "labuan-bajo", name: "Labuan Bajo" },
    { id: "bromo", name: "Mount Bromo" },
    { id: "raja-ampat", name: "Raja Ampat" },
    { id: "bandung", name: "Bandung" },
    { id: "lombok", name: "Lombok" },
    { id: "danau-toba", name: "Lake Toba" },
  ];

  /**
   * Destinations with long transfers: a trip that includes one needs enough
   * days for the journey in and out.
   */
  static REMOTE_IDS = ["raja-ampat", "labuan-bajo"];

  /**
   * The trip styles the form offers, with what each one means.
   */
  static STYLES = ["honeymoon", "family", "backpacker", "photography", "culinary", "adventure"];

  static STYLE_NOTES = {
    honeymoon: "Slow pace, scenic stays, private tours.",
    family: "Easy transfers, child-friendly stops, early nights.",
    backpacker: "Hostels, local transport, flexible days.",
    photography: "Sunrise and golden-hour stops, viewpoint time.",
    culinary: "Markets, warungs and regional dishes first.",
    adventure: "Treks, dives and long activity days.",
  };

  /**
   * The pacing rules the planner enforces, in words the page shows.
   */
  static RULES = [
    "At most 2 destinations per 3 days of travel, so no stop is rushed.",
    "Raja Ampat and Labuan Bajo need at least 4 trip days in total, for the long transfers.",
    "A stated budget must be at least IDR 1,000,000 per person; real costs come from the Budget Estimator.",
  ];

  /**
   * The partner sites this planner links to and its assistant can ask.
   * The guide runs on localhost and the estimator on [::1] locally; replace
   * these with the hosted https URLs before publishing.
   */
  static PARTNERS = [
    {
      name: "Nusantara Destination Guide",
      url: "http://localhost:8081/",
      offers: "Destination attractions, best seasons and ideal stays.",
    },
    {
      name: "Nusantara Budget Estimator",
      url: "http://[::1]:8083/",
      offers: "Transport, accommodation, food and activity cost estimates per destination.",
    },
  ];

  /**
   * The destination ids, for action schemas.
   *
   * :return: The ids.
   */
  static ids() {
    return PlannerData.DESTINATIONS.map((destination) => destination.id);
  }

  /**
   * The most destinations a trip of this length may hold: 2 per 3 days,
   * rounded so a 1-day trip still holds one.
   *
   * :param days: The trip length in days.
   * :return: The destination cap.
   */
  static maxDestinations(days) {
    return Math.max(1, Math.floor((days * 2) / 3));
  }

  /**
   * Check an itinerary against the planner's rules. Used by the page's Check
   * button, by save (which refuses what this refuses) and by the assistant's
   * confirmation dialog. Changes nothing.
   *
   * :param form: {destinationIds, days, travelers, style, budgetIdr}.
   * :return: {ok: true, summary} or {ok: false, reason, field}.
   */
  static checkItinerary(form) {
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
    if (!Number.isInteger(form.days) || form.days < 1 || form.days > 60) {
      return { ok: false, reason: "Days must be a whole number from 1 to 60.", field: "days" };
    }
    if (!Number.isInteger(form.travelers) || form.travelers < 1 || form.travelers > 20) {
      return { ok: false, reason: "Travelers must be a whole number from 1 to 20.", field: "travelers" };
    }
    if (!PlannerData.STYLES.includes(form.style)) {
      return { ok: false, reason: `"${form.style}" is not a trip style the planner knows.`, field: "style" };
    }
    const cap = PlannerData.maxDestinations(form.days);
    if (ids.length > cap) {
      return {
        ok: false,
        reason: `${ids.length} destinations in ${form.days} days is too rushed: at most ${cap} fit (2 per 3 days). Add days or drop a destination.`,
        field: "destinationIds",
      };
    }
    const remote = ids.filter((id) => PlannerData.REMOTE_IDS.includes(id));
    if (remote.length && form.days < 4) {
      return {
        ok: false,
        reason: `${remote.join(", ")} needs at least 4 trip days in total for the long transfers; this trip has ${form.days}.`,
        field: "days",
      };
    }
    const budget = form.budgetIdr || 0;
    if (budget < 0) {
      return { ok: false, reason: "The budget cannot be negative.", field: "budgetIdr" };
    }
    if (budget > 0 && budget < 1000000 * form.travelers) {
      return {
        ok: false,
        reason: `IDR ${budget.toLocaleString("en-US")} is under the planner's floor of IDR 1,000,000 per person for ${form.travelers} traveler(s). Raise the budget or leave it at 0 for no budget.`,
        field: "budgetIdr",
      };
    }
    const names = ids.map((id) => PlannerData.DESTINATIONS.find((d) => d.id === id).name);
    return {
      ok: true,
      summary: {
        destinations: names,
        destinationIds: [...ids],
        days: form.days,
        travelers: form.travelers,
        style: form.style,
        budgetIdr: budget,
      },
    };
  }
}
