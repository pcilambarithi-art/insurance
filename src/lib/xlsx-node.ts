import { createRequire } from "node:module";
import type * as XlsxType from "xlsx";

const require = createRequire(import.meta.url);
export const XLSX: typeof XlsxType = require("xlsx");
