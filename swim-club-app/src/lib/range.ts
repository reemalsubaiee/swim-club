/** A number or time range kept left-to-right inside Arabic text (otherwise "13-17" shows as "17-13").
 *  U+2066 / U+2069 are Unicode "left-to-right isolate" marks; U+2013 is an en dash. */
export const rng = (a: string | number, b: string | number) => `⁦${a}–${b}⁩`;
