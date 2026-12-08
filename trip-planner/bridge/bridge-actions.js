// The actions the Trip Planner shares with other agent sites, through its
// action bridge. The build names this file in bridge/agent-manifest.json.
// When another site's assistant calls this planner, the bridge loads it in a
// hidden frame on this site's origin, which has no page. Only the names in
// the manifest's "actions.agentTools" reach a partner's agents.
//
// The read uses the planner's own data module (js/planner-data.js) directly:
// nothing here touches the page or one visitor's form.
import { PlannerData } from "../js/planner-data.js";

/**
 * Shares the planner's reads with the partner sites that call its network.
 *
 * Each read runs here, in a hidden frame on the planner's origin, with the
 * planner's own code, and returns the same facts the page's own action does.
 */
class BridgeActions {
  /**
   * The sites allowed to call these reads, as exact origins with the port.
   * The guide runs on localhost and the estimator on [::1] locally; replace
   * with their hosted https origins before publishing.
   */
  static CALLERS = [
    "http://localhost:8081",
    "http://[::1]:8083",
  ];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  /**
   * Describe the shared read of the planner's facts.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      // The page's own action has the same name and input, so the network's
      // instructions fit both.
      name: "get_planner_state",
      description: "Read the planner's destination choices, trip styles and what they mean, the pacing rules, and the partner sites with their links. Changes nothing. Destination facts and costs are not here: they live on the partner sites.",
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
   * Return the planner's facts, as the page's get_planner_state returns them,
   * without the one visitor's form state the bridge cannot see.
   *
   * :return: The planner's data as plain JSON.
   */
  static readState() {
    return {
      site: "Nusantara Trip Planner",
      destinations: PlannerData.DESTINATIONS,
      styles: PlannerData.STYLES,
      styleNotes: PlannerData.STYLE_NOTES,
      rules: PlannerData.RULES,
      partners: PlannerData.PARTNERS,
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
