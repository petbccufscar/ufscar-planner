import { Platform } from "react-native";

const DEFAULT_SAGUI_BASE_URL = "https://sistemas.ufscar.br/sagui-api";
const DEFAULT_RU_API_BASE_URL = "https://petbcc.ufscar.br/ru_api";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

const isWeb = Platform.OS === "web";

const saguiBaseUrl = stripTrailingSlash(
  isWeb && process.env.EXPO_PUBLIC_SAGUI_API_URL ?
    process.env.EXPO_PUBLIC_SAGUI_API_URL :
    DEFAULT_SAGUI_BASE_URL,
);

const ruApiBaseUrl = stripTrailingSlash(
  isWeb && process.env.EXPO_PUBLIC_RU_API_URL ?
    process.env.EXPO_PUBLIC_RU_API_URL :
    DEFAULT_RU_API_BASE_URL,
);

export const SIGA_DEFERIMENTO_URL = `${saguiBaseUrl}/siga/deferimento`;
export const RU_BALANCE_URL =
  `${saguiBaseUrl}/integracoes/pwacesso/consultar-saldo`;
export const RU_MENU_URL = `${ruApiBaseUrl}/`;
export const RU_NOTICE_URL = `${ruApiBaseUrl}/notice`;
