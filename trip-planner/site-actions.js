// Registers the Trip Planner's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// names in "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the page (App.page in js/app.js), so the
// assistant and the manual UI share one set of rules. Operations return
// {ok: false, reason, field} when they refuse input, before changing
// anything, and throw only on unexpected failures.
// js/app.js is imported by the same URL index.html uses, so there is one page state.
import { App } from "./js/app.js";
import { PlannerData } from "./js/planner-data.js";

/**
 * Describes the planner's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.checkAction());
    actions.register(SiteActions.fillFormAction());
    actions.register(SiteActions.clearFormAction());
    actions.register(SiteActions.saveAction());
  }

  /**
   * Describe the read action that returns the planner's facts and page state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_planner_state",
      description: "Read the planner's destination choices, trip styles and what they mean, the pacing rules, the current itinerary form with its version, the saved itineraries, and the partner sites (Destination Guide and Budget Estimator) with their links. Call it before answering about the form or partners, and again in each turn that needs it: the visitor can also use the page. Destination facts and costs are not here: ask the partner sites for those.",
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
   * Describe the itinerary check read.
   *
   * :return: The action definition.
   */
  static checkAction() {
    return {
      name: "check_itinerary",
      description: "Check the itinerary now in the form against the planner's pacing and budget rules, without changing anything. Returns ok with a summary, or ok false with the reason. Call it after filling the form and before offering to save.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.check,
    };
  }

  /**
   * Check the current form through the page's own check.
   *
   * :return: The check result.
   */
  static check() {
    return App.page.checkItinerary();
  }

  /**
   * Describe the reversible form-fill write.
   *
   * :return: The action definition.
   */
  static fillFormAction() {
    return {
      name: "fill_itinerary_form",
      description: "Call it only when the visitor asks. Put destinations, days, travelers, trip style and budget into the itinerary form on the page, replacing what is there. Returns the updated state with the new version, or ok false with a reason. Does not save anything; check the result with website_check_itinerary.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["destinationIds", "days", "travelers", "style"],
        properties: {
          destinationIds: {
            type: "array",
            minItems: 1,
            maxItems: 8,
            items: {
              type: "string",
              enum: PlannerData.ids(),
            },
            description: "Destination ids for the trip, each once.",
          },
          days: {
            type: "integer",
            minimum: 0,
            maximum: 90,
            description: "Total trip days. The site's check refuses counts outside 1 to 60 with its own message.",
          },
          travelers: {
            type: "integer",
            minimum: 0,
            maximum: 30,
            description: "How many people. The site's check refuses counts outside 1 to 20 with its own message.",
          },
          style: {
            type: "string",
            enum: PlannerData.STYLES,
            description: "Trip style: honeymoon, family, backpacker, photography, culinary or adventure.",
          },
          budgetIdr: {
            type: "integer",
            minimum: 0,
            description: "The visitor's total budget in IDR, or 0 when they gave none.",
          },
        },
      },
      execute: SiteActions.fillForm,
    };
  }

  /**
   * Fill the form through the page's own operation.
   *
   * :param args: The validated arguments.
   * :return: The updated state, or {ok: false, reason, field}.
   */
  static fillForm(args) {
    return App.page.fillForm({
      destinationIds: args.destinationIds,
      days: args.days,
      travelers: args.travelers,
      style: args.style,
      budgetIdr: args.budgetIdr || 0,
    });
  }

  /**
   * Describe the reversible form-clear write.
   *
   * :return: The action definition.
   */
  static clearFormAction() {
    return {
      name: "clear_itinerary_form",
      description: "Call it only when the visitor asks. Clear the itinerary form on the page back to its defaults. Returns the updated state with the new version. Saved itineraries stay saved.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.clearForm,
    };
  }

  /**
   * Clear the form through the page's own operation.
   *
   * :return: The updated state.
   */
  static clearForm() {
    return App.page.clearForm();
  }

  /**
   * Describe the irreversible save.
   *
   * :return: The action definition.
   */
  static saveAction() {
    return {
      name: "save_itinerary",
      description: "Save the itinerary now in the form with its own code (such as NTA-7KQ2), kept on this page. In the turn you call it, first call website_get_planner_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion and any itinerary its check refuses. Returns the receipt with the code.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedVersion"],
        properties: {
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest version in this turn: from website_get_planner_state, or from a form change made after that read.",
          },
        },
      },
      execute: SiteActions.save,
    };
  }

  /**
   * Save through the same function the page's Save button uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The receipt, or {ok: false, reason, field}.
   */
  static save(args) {
    return App.page.saveItinerary(args.expectedVersion);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
