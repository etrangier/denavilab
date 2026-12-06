// En el navegador no hay sistema de archivos: los datos entran empaquetados (ver entrada.ts).
// esbuild reemplaza `node:fs` por este módulo; si algo intenta leer un archivo, falla con un mensaje claro.
const sinFs = (): never => { throw new Error('El motor en el navegador no lee archivos: los datos van empaquetados.'); };
export const readFileSync = sinFs;
export const readdirSync = sinFs;
export const statSync = sinFs;
export const writeFileSync = sinFs;
export const mkdirSync = sinFs;
export const existsSync = () => false;
export default { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync };

// node:os y node:path, para los módulos que leen carpetas en Node pero que en el navegador solo interpretan texto.
export const homedir = () => '';
export const join = (...xs: string[]) => xs.join('/');
