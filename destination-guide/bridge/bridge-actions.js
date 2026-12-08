// The actions the Destination Guide shares with other agent sites, through
// its action bridge. The build names this file in bridge/agent-manifest.json.
// When the Trip Planner's assistant calls this site, the bridge loads it in a
// hidden frame on this site's origin, which has no page. Only the names in
// the manifest's "actions.agentTools" reach a partner's agents.
//
// The reads use the guide's own data module (js/guide-data.js) directly:
// nothing here touches the page or one visitor's state.
import { GuideData } from "../js/guide-data.js";

/**
 * Shares the guide's reads with the partner sites that call its network.
 *
 * Each read runs here, in a hidden frame on the guide's origin, with the
 * guide's own code, and returns the same facts the page's own actions do.
 */
class BridgeActions {
  /**
   * The sites allowed to call these reads, as exact origins with the port.
   * The Trip Planner runs on 127.0.0.1 locally; replace with its hosted
   * https origin before publishing.
   */
  static CALLERS = [
    "http://127.0.0.1:8080",
  ];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.searchAction());
    actions.register(BridgeActions.getDestinationAction());
  }

  /**
   * Describe the shared read of the guide's facts.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      // The page's own action has the same name and input, so the network's
      // instructions fit both.
      name: "get_guide_state",
      description: "Read the guide's destinations (id, name, region, interests, best season, ideal stay, highlight), the interest filters, and the partner sites with their links. Changes nothing. Call it before answering about destinations.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Return the guide's facts, as the page's get_guide_state returns them,
   * without the one visitor's filter state the bridge cannot see.
   *
   * :return: The guide's data as plain JSON.
   */
  static readState() {
    return {
      site: "Nusantara Destination Guide",
      interests: GuideData.INTERESTS,
      destinations: GuideData.summaries(),
      partners: GuideData.PARTNERS,
    };
  }

  /**
   * Describe the shared destination search.
   *
   * :return: The action definition.
   */
  static searchAction() {
    return {
      name: "search_destinations",
      description: "Search the guide's destinations by interest and by how many days the visitor has. A destination fits when its minimum ideal stay is not longer than the days given. Returns matching destination summaries. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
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
      execute: BridgeActions.search,
    };
  }

  /**
   * Run the search on the guide's data.
   *
   * :param args: The validated arguments with interest and maxDays.
   * :return: The matching summaries.
   */
  static search(args) {
    return { ok: true, results: GuideData.search(args.interest || "", args.maxDays || 0) };
  }

  /**
   * Describe the shared single-destination read.
   *
   * :return: The action definition.
   */
  static getDestinationAction() {
    return {
      name: "get_destination",
      description: "Read one destination in full: attractions, best season, ideal stay and highlight. Call it with an id from website_get_guide_state or website_search_destinations. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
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
      execute: BridgeActions.getDestination,
    };
  }

  /**
   * Read one destination from the guide's data.
   *
   * :param args: The validated arguments with id.
   * :return: The destination, or {ok: false, reason}.
   */
  static getDestination(args) {
    const destination = GuideData.byId(args.id);
    if (!destination) {
      return { ok: false, reason: `The guide has no destination with id "${args.id}".`, field: "id" };
    }
    return { ok: true, destination: destination };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
