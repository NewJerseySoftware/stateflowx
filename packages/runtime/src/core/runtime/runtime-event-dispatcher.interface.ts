import { RuntimeEvent } from "../events/runtime-event.js";


/**
 * Describes entries in the private dispatcher list read by Runtime.initialize.
 * The list stays empty: addEventDispatcher subscribes directly to the bus.
 */
export interface RuntimeEventDispatcher {
    /** The initialization listener awaits dispatch, but the bus does not await the listener. */
    dispatch(event: RuntimeEvent): Promise<void>;
}