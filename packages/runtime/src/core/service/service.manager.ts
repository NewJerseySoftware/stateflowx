import { ServiceConfig }
  from './service-config.interface.js';

/** Keeps service instances by name for lookup by flow and workflow handlers. */
export class ServiceManager {

  private services = new Map<string, ServiceConfig>();

  readonly enabled: boolean;

  /**
   * Registers initial services in array order. Registration is enabled by
   * default. A disabled manager ignores both initial and later registrations.
   */
  constructor(
    services: ServiceConfig[] = [],
    enabled = true
  ) {

    this.enabled = enabled;

    if (!this.enabled) return;

    services.forEach((service) => {
      this.register(service);
    });

  }

  /**
   * Stores the original object under its current name. Reusing a name replaces
   * the instance without moving the name in the listing. Renaming the object
   * later does not change the stored key.
   */
  register(service: ServiceConfig): void {
    if (!this.enabled) return;

    this.services.set(service.name, service);
  }


  /** Returns the registered instance, or `undefined` for an unknown name or disabled manager. */
  get(name: string): ServiceConfig | undefined {
    if (!this.enabled) return;

    return this.services.get(name);
  }


  /** Returns a fresh array in first-registration order, empty when disabled. */
  list(): string[] {
    if (!this.enabled) return [];

    return [...this.services.keys()];
  }
}
