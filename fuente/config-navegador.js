// Ficha del negocio y ajustes del bot cuando corre en el navegador (sustituye a src/config.js del bot).
import negocioJson from 'bot-ficha';
export const RAIZ = '/';
export const DIR_DATOS = '/datos';
export const PUERTO = 0;
export const BASE_URL = globalThis.location?.origin || '';
export const negocio = negocioJson;
export const cloud = { token: '', phoneId: '', verifyToken: '', appSecret: '', version: 'v23.0' };
