// Destination data and lookup rules for the Nusantara Destination Guide.
// Pure data and functions: the page, the actions module and the bridge all use
// this module, so there is one source of truth and no DOM access here.

/**
 * The destinations the guide covers, with the facts the assistant may quote.
 * Costs live on the Budget Estimator site, not here.
 */
export class GuideData {
  /**
   * The interests a visitor can filter by.
   */
  static INTERESTS = ["beach", "mountain", "culture", "diving", "city", "culinary", "nature", "lake"];

  /**
   * Every destination in the guide. idealDays is the range a first visit needs.
   */
  static DESTINATIONS = [
    {
      id: "bali",
      name: "Bali",
      region: "Bali",
      interests: ["beach", "culture", "nature"],
      attractions: ["Uluwatu Temple", "Tegalalang Rice Terrace", "Nusa Penida", "Ubud Monkey Forest", "Mount Batur sunrise trek", "Tanah Lot"],
      bestSeason: "April to October (dry season)",
      idealDays: { min: 4, max: 7 },
      highlight: "Island of temples, surf beaches and rice terraces; the easiest first stop in Indonesia.",
    },
    {
      id: "yogyakarta",
      name: "Yogyakarta",
      region: "Java",
      interests: ["culture", "city", "culinary"],
      attractions: ["Borobudur", "Prambanan", "Malioboro Street", "Keraton (Sultan's Palace)", "Goa Pindul cave tubing", "Kotagede silver workshops"],
      bestSeason: "May to September (dry season)",
      idealDays: { min: 2, max: 4 },
      highlight: "Java's cultural heart: two UNESCO temple complexes and a living sultanate in one city.",
    },
    {
      id: "labuan-bajo",
      name: "Labuan Bajo",
      region: "East Nusa Tenggara",
      interests: ["beach", "diving", "nature"],
      attractions: ["Komodo National Park", "Padar Island viewpoint", "Pink Beach", "Rinca Island dragons", "Kanawa Island snorkelling"],
      bestSeason: "April to June and September to December",
      idealDays: { min: 3, max: 5 },
      highlight: "Gateway to Komodo dragons and some of the clearest snorkelling water in the archipelago.",
    },
    {
      id: "bromo",
      name: "Mount Bromo",
      region: "East Java",
      interests: ["mountain", "nature"],
      attractions: ["Penanjakan sunrise viewpoint", "Sea of Sand", "Bromo crater rim", "Madakaripura Waterfall", "Ijen blue fire (nearby)"],
      bestSeason: "April to October (dry season)",
      idealDays: { min: 1, max: 2 },
      highlight: "A sunrise over an active volcano inside a vast caldera; usually paired with Ijen or Malang.",
    },
    {
      id: "raja-ampat",
      name: "Raja Ampat",
      region: "West Papua",
      interests: ["diving", "beach", "nature"],
      attractions: ["Wayag lagoon", "Pianemo viewpoint", "Arborek village", "Manta Point", "Kabui Bay"],
      bestSeason: "October to April (calm seas)",
      idealDays: { min: 4, max: 7 },
      highlight: "The most biodiverse reefs on Earth; remote, so transfers from Sorong take planning.",
    },
    {
      id: "bandung",
      name: "Bandung",
      region: "West Java",
      interests: ["city", "culinary", "mountain"],
      attractions: ["Tangkuban Perahu volcano", "Kawah Putih crater lake", "Braga Street", "Dago Pakar", "Saung Angklung Udjo"],
      bestSeason: "June to August (cool and dry)",
      idealDays: { min: 2, max: 3 },
      highlight: "Cool highland city of factory outlets, Sundanese food and volcano day trips.",
    },
    {
      id: "lombok",
      name: "Lombok",
      region: "West Nusa Tenggara",
      interests: ["beach", "mountain", "nature"],
      attractions: ["Mount Rinjani", "Gili Trawangan", "Kuta Mandalika beaches", "Sendang Gile Waterfall", "Senggigi"],
      bestSeason: "May to September (dry season)",
      idealDays: { min: 3, max: 6 },
      highlight: "Bali's quieter neighbour: a volcano trek, surf beaches and the Gili islands.",
    },
    {
      id: "danau-toba",
      name: "Lake Toba",
      region: "North Sumatra",
      interests: ["nature", "culture", "lake"],
      attractions: ["Samosir Island", "Sipiso-piso Waterfall", "Batak Museum", "Tuk Tuk village", "Holbung Hill"],
      bestSeason: "May to September (dry season)",
      idealDays: { min: 2, max: 4 },
      highlight: "The world's largest volcanic lake, with Batak culture on Samosir Island in the middle.",
    },
  ];

  /**
   * The other Nusantara Trip Agents sites, linked from this page.
   * The planner runs on 127.0.0.1 and the estimator on [::1] locally; replace
   * these with the hosted https URLs before publishing.
   */
  static PARTNERS = [
    {
      name: "Nusantara Trip Planner",
      url: "http://127.0.0.1:8080/",
      offers: "Builds a day-by-day itinerary from destinations, days and budget.",
    },
    {
      name: "Nusantara Budget Estimator",
      url: "http://[::1]:8083/",
      offers: "Estimates transport, accommodation, food and activity costs per destination.",
    },
  ];

  /**
   * The destination ids, for action schemas.
   *
   * :return: The ids in guide order.
   */
  static ids() {
    return GuideData.DESTINATIONS.map((destination) => destination.id);
  }

  /**
   * Find one destination by id.
   *
   * :param id: The destination id.
   * :return: The destination, or null.
   */
  static byId(id) {
    return GuideData.DESTINATIONS.find((destination) => destination.id === id) || null;
  }

  /**
   * Search destinations by interest and by how many days the visitor has.
   * A destination fits maxDays when its minimum ideal stay is not longer.
   *
   * :param interest: An interest id, or "" for any.
   * :param maxDays: The visitor's day count, or 0 for any.
   * :return: Matching destinations as summaries.
   */
  static search(interest, maxDays) {
    return GuideData.DESTINATIONS.filter((destination) => {
      if (interest && !destination.interests.includes(interest)) {
        return false;
      }
      if (maxDays && destination.idealDays.min > maxDays) {
        return false;
      }
      return true;
    }).map(GuideData.summary);
  }

  /**
   * The short form of a destination, for lists.
   *
   * :param destination: A full destination record.
   * :return: The summary.
   */
  static summary(destination) {
    return {
      id: destination.id,
      name: destination.name,
      region: destination.region,
      interests: destination.interests,
      bestSeason: destination.bestSeason,
      idealDays: destination.idealDays,
      highlight: destination.highlight,
    };
  }

  /**
   * Every destination as a summary.
   *
   * :return: The summaries in guide order.
   */
  static summaries() {
    return GuideData.DESTINATIONS.map(GuideData.summary);
  }
}
