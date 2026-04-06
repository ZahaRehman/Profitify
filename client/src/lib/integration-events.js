/** Fired after Printify/Printful connect/disconnect on Integrations so layout overlays can refresh. */
export const INTEGRATIONS_CHANGED_EVENT = "crowvex-integrations-changed";

export function dispatchIntegrationsChanged() {
  window.dispatchEvent(new Event(INTEGRATIONS_CHANGED_EVENT));
}
