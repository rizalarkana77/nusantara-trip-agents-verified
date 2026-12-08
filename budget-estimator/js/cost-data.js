// Cost data and estimation rules for the Nusantara Budget Estimator.
// Pure data and functions: the page, the actions module and the bridge all
// use this module, so there is one source of truth and no DOM access here.
// All amounts are Indonesian rupiah (IDR) per person.

/**
 * Daily cost tables per destination and travel style, plus the one-way
 * flight estimate from Jakarta. These are planning estimates, not quotes:
 * the site says so on the page and the assistant repeats it.
 */
export class CostData {
  /**
   * The travel styles a visitor can estimate with.
   */
  static STYLES = ["backpacker", "midrange", "comfort"];

  /**
   * What each style means, in one line.
   */
  static STYLE_NOTES = {
    backpacker: "Hostels or guesthouses, warung food, local transport, shared tours.",
    midrange: "Mid-range hotels, a mix of warung and restaurants, private day transport.",
    comfort: "Resorts or boutique hotels, restaurants, private driver and private tours.",
  };

  /**
   * Per-destination costs. daily[style] is one person's day: accommodation,
   * food, local transport and activities. flightFromJakarta is a one-way
   * economy estimate per person, for the trip total.
   */
  static COSTS = {
    bali: {
      name: "Bali",
      flightFromJakarta: 600000,
      daily: {
        backpacker: { accommodation: 150000, food: 100000, localTransport: 75000, activities: 100000 },
        midrange: { accommodation: 600000, food: 300000, localTransport: 200000, activities: 300000 },
        comfort: { accommodation: 2000000, food: 800000, localTransport: 600000, activities: 1000000 },
      },
    },
    yogyakarta: {
      name: "Yogyakarta",
      flightFromJakarta: 500000,
      daily: {
        backpacker: { accommodation: 100000, food: 75000, localTransport: 50000, activities: 75000 },
        midrange: { accommodation: 350000, food: 200000, localTransport: 150000, activities: 200000 },
        comfort: { accommodation: 1000000, food: 500000, localTransport: 400000, activities: 600000 },
      },
    },
    "labuan-bajo": {
      name: "Labuan Bajo",
      flightFromJakarta: 1200000,
      daily: {
        backpacker: { accommodation: 200000, food: 125000, localTransport: 100000, activities: 300000 },
        midrange: { accommodation: 700000, food: 350000, localTransport: 250000, activities: 800000 },
        comfort: { accommodation: 2500000, food: 900000, localTransport: 800000, activities: 2500000 },
      },
    },
    bromo: {
      name: "Mount Bromo",
      flightFromJakarta: 550000,
      daily: {
        backpacker: { accommodation: 100000, food: 75000, localTransport: 150000, activities: 100000 },
        midrange: { accommodation: 400000, food: 200000, localTransport: 300000, activities: 250000 },
        comfort: { accommodation: 1200000, food: 500000, localTransport: 800000, activities: 700000 },
      },
    },
    "raja-ampat": {
      name: "Raja Ampat",
      flightFromJakarta: 2500000,
      daily: {
        backpacker: { accommodation: 300000, food: 150000, localTransport: 200000, activities: 400000 },
        midrange: { accommodation: 1000000, food: 400000, localTransport: 500000, activities: 1000000 },
        comfort: { accommodation: 3500000, food: 1000000, localTransport: 1500000, activities: 3000000 },
      },
    },
    bandung: {
      name: "Bandung",
      flightFromJakarta: 200000,
      daily: {
        backpacker: { accommodation: 100000, food: 100000, localTransport: 50000, activities: 75000 },
        midrange: { accommodation: 400000, food: 250000, localTransport: 150000, activities: 200000 },
        comfort: { accommodation: 1200000, food: 600000, localTransport: 400000, activities: 600000 },
      },
    },
    lombok: {
      name: "Lombok",
      flightFromJakarta: 700000,
      daily: {
        backpacker: { accommodation: 125000, food: 100000, localTransport: 75000, activities: 150000 },
        midrange: { accommodation: 500000, food: 300000, localTransport: 200000, activities: 400000 },
        comfort: { accommodation: 1800000, food: 800000, localTransport: 600000, activities: 1200000 },
      },
    },
    "danau-toba": {
      name: "Lake Toba",
      flightFromJakarta: 800000,
      daily: {
        backpacker: { accommodation: 100000, food: 75000, localTransport: 100000, activities: 75000 },
        midrange: { accommodation: 350000, food: 200000, localTransport: 250000, activities: 200000 },
        comfort: { accommodation: 1000000, food: 500000, localTransport: 700000, activities: 600000 },
      },
    },
  };

  /**
   * The other Nusantara Trip Agents sites, linked from this page.
   * The planner runs on 127.0.0.1 and the guide on localhost locally;
   * replace these with the hosted https URLs before publishing.
   */
  static PARTNERS = [
    {
      name: "Nusantara Trip Planner",
      url: "http://127.0.0.1:8080/",
      offers: "Builds a day-by-day itinerary from destinations, days and budget.",
    },
    {
      name: "Nusantara Destination Guide",
      url: "http://localhost:8081/",
      offers: "Destination attractions, best seasons and ideal stays.",
    },
  ];

  /**
   * The destination ids with cost tables, for action schemas.
   *
   * :return: The ids.
   */
  static ids() {
    return Object.keys(CostData.COSTS);
  }

  /**
   * One day's total for a destination and style.
   *
   * :param destinationId: The destination id.
   * :param style: A travel style.
   * :return: The daily total in IDR, or null when unknown.
   */
  static dailyTotal(destinationId, style) {
    const entry = CostData.COSTS[destinationId];
    if (!entry || !entry.daily[style]) {
      return null;
    }
    const day = entry.daily[style];
    return day.accommodation + day.food + day.localTransport + day.activities;
  }

  /**
   * Estimate a trip: daily costs times days and travelers, plus return
   * flights from Jakarta. Refuses unknown ids and out-of-range counts with
   * the site's own reason, before computing anything.
   *
   * :param destinationId: The destination id.
   * :param days: How many days at the destination.
   * :param travelers: How many people.
   * :param style: A travel style.
   * :return: The estimate, or {ok: false, reason, field}.
   */
  static estimate(destinationId, days, travelers, style) {
    const entry = CostData.COSTS[destinationId];
    if (!entry) {
      return { ok: false, reason: `The estimator has no cost table for "${destinationId}".`, field: "destinationId" };
    }
    if (!CostData.STYLES.includes(style)) {
      return { ok: false, reason: `"${style}" is not a travel style the estimator knows.`, field: "style" };
    }
    if (!Number.isInteger(days) || days < 1 || days > 60) {
      return { ok: false, reason: "Days must be a whole number from 1 to 60.", field: "days" };
    }
    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 20) {
      return { ok: false, reason: "Travelers must be a whole number from 1 to 20.", field: "travelers" };
    }
    const day = entry.daily[style];
    const dailyPerPerson = day.accommodation + day.food + day.localTransport + day.activities;
    const flightsPerPerson = entry.flightFromJakarta * 2;
    const totalPerPerson = dailyPerPerson * days + flightsPerPerson;
    return {
      ok: true,
      estimate: {
        destinationId: destinationId,
        destinationName: entry.name,
        style: style,
        styleNote: CostData.STYLE_NOTES[style],
        days: days,
        travelers: travelers,
        currency: "IDR",
        dailyBreakdownPerPerson: { ...day },
        dailyPerPerson: dailyPerPerson,
        flightsPerPerson: flightsPerPerson,
        totalPerPerson: totalPerPerson,
        totalAllTravelers: totalPerPerson * travelers,
        note: "Planning estimate from this site's cost tables, not a quote. Flights are return economy estimates from Jakarta.",
      },
    };
  }

  /**
   * The cost tables as a summary the assistant can quote.
   *
   * :return: Per-destination daily totals per style and flight estimates.
   */
  static summary() {
    return CostData.ids().map((id) => {
      const entry = CostData.COSTS[id];
      const dailyTotals = {};
      for (const style of CostData.STYLES) {
        dailyTotals[style] = CostData.dailyTotal(id, style);
      }
      return {
        id: id,
        name: entry.name,
        flightFromJakartaOneWay: entry.flightFromJakarta,
        dailyTotalsPerPerson: dailyTotals,
      };
    });
  }
}
