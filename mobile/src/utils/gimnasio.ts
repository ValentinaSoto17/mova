/**
 * Reglas del gimnasio: categorías de entrenamiento en casa que NO se muestran.
 * MOVA es una app de gimnasio, así que estas categorías quedan fuera del catálogo y del stock.
 */
export const CATEGORIAS_EN_CASA = ['Calistenia', 'Rehabilitación'];

/** true si la categoría es de entrenamiento en casa y debe ocultarse. */
export function ocultarCategoria(nombre?: string | null): boolean {
  return !!nombre && CATEGORIAS_EN_CASA.includes(nombre);
}