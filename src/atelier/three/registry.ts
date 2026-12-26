import type { PropName } from "./props";
import type { Mounted } from "./stage";

/** Objects now on the page, so other parts of it can work them too. */
export const live = new Map<PropName, Mounted>();
