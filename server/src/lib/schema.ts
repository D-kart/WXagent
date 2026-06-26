import { z } from "zod";

// ========== 文章抓取 ==========
export const FetchRequestSchema = z.object({
  url: z.string().url("请输入有效的文章 URL"),
});

export const ArticleDataSchema = z.object({
  title: z.string(),
  content: z.string(),
  author: z.string().optional(),
  publishTime: z.string().optional(),
  coverImage: z.string().optional(),
  sourceUrl: z.string(),
});

export type ArticleData = z.infer<typeof ArticleDataSchema>;

// ========== AI 评分 ==========
export const AnalyzeRequestSchema = z.object({
  content: z.string().min(10, "文章内容至少 10 个字符"),
  metadata: z.object({
    title: z.string().optional(),
    author: z.string().optional(),
    publishTime: z.string().optional(),
  }).optional(),
  engine: z.enum(["glm", "deepseek", "qwen"]).default("deepseek"),
});

export const AnalyzeResultSchema = z.object({
  readability_score: z.number().min(0).max(100),
  faq_structure_score: z.number().min(0).max(100),
  entity_annotation_score: z.number().min(0).max(100),
  citation_potential_score: z.number().min(0).max(100),
  total_score: z.number().min(0).max(100),
  grade: z.enum(["S", "A", "B", "C", "D"]),
  improvements: z.array(z.object({
    title: z.string(),
    description: z.string(),
  })).min(1).max(5),
  summary: z.string(),
  engine: z.enum(["glm", "deepseek", "qwen"]),
});

export type AnalyzeResult = z.infer<typeof AnalyzeResultSchema>;

// ========== 统一响应 ==========
export const ApiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z.string().optional(),
  });
