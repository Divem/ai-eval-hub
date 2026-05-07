import type { vendors } from "@/lib/db/schema";
import { runVendorPipeline } from "../pipeline";

// 阿里页面用 .ant-table 渲染，需要等表格 hydrate
// 默认管道在 fetchPage 时会用 networkidle，对 .ant-table 已够用；
// 若实际跑下来发现表格没出来，在这里改用特殊 selector
export const runPipeline = (v: typeof vendors.$inferSelect) => runVendorPipeline(v);
