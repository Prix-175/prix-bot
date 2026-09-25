/* Loaded root commands ko name se store aur find karta hai. */
export class CommandRegistry {
  #commands = new Map();
  register(command) {
    if (!command?.data?.name || typeof command.execute !== "function") throw new TypeError("Invalid command definition");
    if (this.#commands.has(command.data.name)) throw new Error(`Duplicate command: ${command.data.name}`);
    this.#commands.set(command.data.name, Object.freeze(command));
    return this;
  }
  get(name) {
    return this.#commands.get(name);
  }
  list() {
    return [...this.#commands.values()];
  }
  json() {
    return this.list().map(command => command.data.toJSON());
  }
}
