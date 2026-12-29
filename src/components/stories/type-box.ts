// The type drawer's measures (JeuStory, TypeBox), in units: hundredths of the screen's
// height, or of its width on portrait. Two modules and their rims fill the 100.

/** the blue rim between two boxes */
export const RIM = 3.2;
/** a one-module box's side, inside its rim */
export const MODULE = 45.2;
/** the inside of a box `n` modules long */
export const span = (n: number): number => +(n * (MODULE + RIM) - RIM).toFixed(2);
