// Helpers para testes que inspecionam o texto do código-fonte.
// Removem espaços e quebras de linha (e, no JS, normalizam aspas) para que
// as verificações não quebrem só porque o código foi reformatado.
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** Código JS sem espaços em branco e com aspas duplas trocadas por simples. */
export const code = (path) => read(path).replace(/\s+/g, '').replace(/"/g, "'");

/** HTML/CSS sem espaços em branco (aspas preservadas). */
export const markup = (path) => read(path).replace(/\s+/g, '');
