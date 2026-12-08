// Registers the Destination Guide's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// names in "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the page (App.page in js/app.js), so the
// assistant and the manual UI share one set of rules. Operations return
// {ok: false, reason, field} when they refuse input, before changing
// anything, and throw only on unexpected failures.
// js/app.js is imported by the same URL index.html uses, so there is one page state.
import { App } from "./js/app.js";
import { GuideData } from "./js/guide-data.js";

/**
 * Describes the guide's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.searchAction());
    actions.register(SiteActions.getDestinationAction());
    actions.register(SiteActions.setFilterAction());
    actions.register(SiteActions.openDestinationAction());
  }

  /**
   * Describe the read action that returns the guide's facts and page state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_guide_state",
      description: "Read the guide's destinations (id, name, region, interests, best season, ideal stay, highlight), the interest filters, the page's current filter and opened destination, and the partner sites with their links. Call it before answering about destinations, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the destination search.
   *
   * :return: The action definition.
   */
  static searchAction() {
    return {
      name: "search_destinations",
      description: "Search the guide's destinations by interest and by how many days the visitor has. A destination fits when its minimum ideal stay is not longer than the days given. Returns matching destination summaries. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          interest: {
            type: "string",
            enum: ["", ...GuideData.INTERESTS],
            description: "An interest to filter by, or empty for any.",
          },
          maxDays: {
            type: "integer",
            minimum: 0,
            maximum: 60,
            description: "How many days the visitor has, or 0 for any.",
          },
        },
      },
      execute: SiteActions.search,
    };
  }

  /**
   * Run the search through the page's own lookup.
   *
   * :param args: The validated arguments with interest and maxDays.
   * :return: The matching summaries.
   */
  static search(args) {
    return App.page.search(args.interest || "", args.maxDays || 0);
  }

  /**
   * Describe the single-destination read.
   *
   * :return: The action definition.
   */
  static getDestinationAction() {
    return {
      name: "get_destination",
      description: "Read one destination in full: attractions, best season, ideal stay and highlight. Call it with an id from website_get_guide_state or website_search_destinations. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: GuideData.ids(),
            description: "Destination id from website_get_guide_state.",
          },
        },
      },
      execute: SiteActions.getDestination,
    };
  }

  /**
   * Read one destination through the page's own lookup.
   *
   * :param args: The validated arguments with id.
   * :return: The destination, or {ok: false, reason}.
   */
  static getDestination(args) {
    return App.page.getDestination(args.id);
  }

  /**
   * Describe the reversible filter write.
   *
   * :return: The action definition.
   */
  static setFilterAction() {
    return {
      name: "set_interest_filter",
      description: "Call it only when the visitor asks. Set the page's interest filter so the destination cards on the page show only that interest, or all of them when empty. Returns the updated state. Does not change any destination data.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["interest"],
        properties: {
          interest: {
            type: "string",
            enum: ["", ...GuideData.INTERESTS],
            description: "The interest to show, or empty for all destinations.",
          },
        },
      },
      execute: SiteActions.setFilter,
    };
  }

  /**
   * Set the filter through the page's own operation.
   *
   * :param args: The validated arguments with interest.
   * :return: The updated state, or {ok: false, reason}.
   */
  static setFilter(args) {
    return App.page.setInterestFilter(args.interest);
  }

  /**
   * Describe the reversible open-destination write.
   *
   * :return: The action definition.
   */
  static openDestinationAction() {
    return {
      name: "open_destination",
      description: "Call it only when the visitor asks. Open one destination's detail on the page (attractions, best season, ideal stay). Returns the updated state. Does not change any destination data.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: GuideData.ids(),
            description: "Destination id from website_get_guide_state.",
          },
        },
      },
      execute: SiteActions.openDestination,
    };
  }

  /**
   * Open the destination through the page's own operation.
   *
   * :param args: The validated arguments with id.
   * :return: The updated state, or {ok: false, reason}.
   */
  static openDestination(args) {
    return App.page.openDestination(args.id);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
