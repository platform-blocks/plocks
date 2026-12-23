/**
 * The web DOM Jest preset: `preset: '@plocks/test-utils/web'`. jsdom,
 * react-native-web, `.web.*` files first, the plocks resolver and the web
 * setup module. A plain Jest config object.
 */
declare const preset: Readonly<Record<string, unknown>>;
export = preset;
