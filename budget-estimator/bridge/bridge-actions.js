// The actions the Budget Estimator shares with other agent sites, through
// its action bridge. The build names this file in bridge/agent-manifest.json.
// When the Trip Planner's assistant calls this site, the bridge loads it in a
// hidden frame on this site's origin, which has no page. Only the names in
// the manifest's "actions.agentTools" reach a partner's agents.
//
// The reads use the estimator's own data module (js/cost-data.js) directly:
// nothing here touches the page or one visitor's state.
import { CostData } from "../js/cost-data.js";

/**
 * Shares the estimator's reads with the partner sites that call its network.
 *
 * Each read runs here, in a hidden frame on the estimator's origin, with the
 * estimator's own code, and returns the same facts the page's own actions do.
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
    actions.register(BridgeActions.estimateAction());
  }

  /**
   * Describe the shared read of the cost tables.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      // The page's own action has the same name and input, so the network's
      // instructions fit both.
      name: "get_estimator_state",
      description: "Read the estimator's cost tables (per destination: daily totals per person for each travel style, and the one-way flight estimate from Jakarta), what each style means, and the partner sites with their links. Changes nothing. Call it before answering about costs.",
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
   * Return the cost tables, as the page's get_estimator_state returns them,
   * without the one visitor's form state the bridge cannot see.
   *
   * :return: The estimator's data as plain JSON.
   */
  static readState() {
    return {
      site: "Nusantara Budget Estimator",
      currency: "IDR",
      styles: CostData.STYLES,
      styleNotes: CostData.STYLE_NOTES,
      destinations: CostData.summary(),
      partners: CostData.PARTNERS,
    };
  }

  /**
   * Describe the shared estimate read.
   *
   * :return: The action definition.
   */
  static estimateAction() {
    return {
      name: "estimate_trip",
      description: "Estimate one trip's cost in IDR from this site's tables: daily accommodation, food, local transport and activities for the destination and style, times days and travelers, plus return flights from Jakarta. Returns the breakdown and totals, or ok false with a reason. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["destinationId", "days", "travelers", "style"],
        properties: {
          destinationId: {
            type: "string",
            enum: CostData.ids(),
            description: "Destination id from website_get_estimator_state.",
          },
          days: {
            type: "integer",
            minimum: 0,
            maximum: 90,
            description: "How many days at the destination. The site refuses counts outside 1 to 60 with its own message.",
          },
          travelers: {
            type: "integer",
            minimum: 0,
            maximum: 30,
            description: "How many people. The site refuses counts outside 1 to 20 with its own message.",
          },
          style: {
            type: "string",
            enum: CostData.STYLES,
            description: "Travel style: backpacker, midrange or comfort.",
          },
        },
      },
      execute: BridgeActions.estimate,
    };
  }

  /**
   * Estimate from the estimator's tables.
   *
   * :param args: The validated arguments.
   * :return: The estimate, or {ok: false, reason, field}.
   */
  static estimate(args) {
    return CostData.estimate(args.destinationId, args.days, args.travelers, args.style);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
