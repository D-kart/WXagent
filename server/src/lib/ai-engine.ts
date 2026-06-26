import OpenAI from "openai";
import type { AnalyzeResult } from "./schema";

// ========== 引擎配置 ==========
type EngineType = "glm" | "deepseek" | "qwen";

interface EngineConfig {
  apiKey: string;
  baseURL: string;
  model: string;
  label: string;
}

function getEngineConfig(engine: EngineType): EngineConfig {
  switch (engine) {
    case "glm":
      return {
        apiKey: process.env.GLM_API_KEY || "",
        baseURL: process.env.GLM_BASE_URL || "https://open.bigmodel.cn/api/paas/v4",
        model: "glm-4-plus",
        label: "GLM",
      };
    case "deepseek":
      return {
        apiKey: process.env.DEEPSEEK_API_KEY || "",
        baseURL: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
        model: "deepseek-chat",
        label: "DeepSeek",
      };
    case "qwen":
      return {
        apiKey: process.env.QWEN_API_KEY || "",
        baseURL: process.env.QWEN_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode/v1",
        model: "qwen-max",
        label: "Qwen",
      };
  }
}

// ========== Prompt 设计 ==========
const SYSTEM_PROMPT = `你是一位专业的 AEO（Agent Engine Optimization）分析师，专门评估微信公众号文章被微信 AI Agent「小微」引用的潜力。

你需要从四个维度评估文章，每项 0-100 分：

1. **可读性分 (readability_score)**: 文章结构是否清晰、段落是否合理、语言是否简洁。AI Agent 更容易理解和引用结构良好的内容。

2. **FAQ 结构分 (faq_structure_score)**: 文章是否包含常见问答格式、是否有明确的问句和对应答案。Q&A 格式的内容最容易被 Agent 直接引用。

3. **实体标注分 (entity_annotation_score)**: 文章中是否包含明确的专有名词、数据、时间、地点等实体信息。实体丰富的内容更容易被 Agent 作为知识源引用。

4. **被引用潜力分 (citation_potential_score)**: 综合评估文章被小微 Agent 在回答用户问题时引用的可能性。考虑权威性、时效性、信息密度等因素。

你必须严格按照以下 JSON 格式输出，不要输出任何其他内容：
{
  "readability_score": <0-100>,
  "faq_structure_score": <0-100>,
  "entity_annotation_score": <0-100>,
  "citation_potential_score": <0-100>,
  "improvements": [
    {"title": "<改进项标题>", "description": "<具体改进建议>"},
    {"title": "<改进项标题>", "description": "<具体改进建议>"},
    {"title": "<改进项标题>", "description": "<具体改进建议>"}
  ],
  "summary": "<一句话总结评估结果>"
}

评分等级标准：
- S (90-100): 极优，高度可被 Agent 引用
- A (75-89): 良好，有较高引用潜力
- B (60-74): 一般，需优化后才有较好引用潜力
- C (40-59): 较差，需要大幅改进
- D (0-39): 差，几乎不会被 Agent 引用`;

function buildUserPrompt(content: string, metadata?: {
  title?: string;
  author?: string;
  publishTime?: string;
}): string {
  let prompt = "";
  if (metadata?.title) prompt += `文章标题: ${metadata.title}\n`;
  if (metadata?.author) prompt += `作者/公众号: ${metadata.author}\n`;
  if (metadata?.publishTime) prompt += `发布时间: ${metadata.publishTime}\n`;
  prompt += `\n文章内容:\n${content}`;
  return prompt;
}

function parseAIResponse(text: string, engine: EngineType): AnalyzeResult {
  // 尝试提取 JSON 块
  let jsonStr = text;
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  const parsed = JSON.parse(jsonStr.trim());

  // 计算总分
  const scores = [
    parsed.readability_score,
    parsed.faq_structure_score,
    parsed.entity_annotation_score,
    parsed.citation_potential_score,
  ];
  const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  // 计算等级
  const grade =
    avgScore >= 90 ? "S" :
    avgScore >= 75 ? "A" :
    avgScore >= 60 ? "B" :
    avgScore >= 40 ? "C" : "D";

  return {
    readability_score: clamp(parsed.readability_score ?? 50),
    faq_structure_score: clamp(parsed.faq_structure_score ?? 50),
    entity_annotation_score: clamp(parsed.entity_annotation_score ?? 50),
    citation_potential_score: clamp(parsed.citation_potential_score ?? 50),
    total_score: avgScore,
    grade: grade as AnalyzeResult["grade"],
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 5) : [],
    summary: parsed.summary || "评估完成",
    engine,
  };
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

// ========== 统一评分入口 ==========
export async function analyzeArticle(
  content: string,
  engine: EngineType = "deepseek",
  metadata?: { title?: string; author?: string; publishTime?: string }
): Promise<AnalyzeResult> {
  const config = getEngineConfig(engine);

  if (!config.apiKey) {
    throw new Error(`${config.label} API Key 未配置，请在 .env.local 中设置`);
  }

  const client = new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
  });

  const response = await client.chat.completions.create({
    model: config.model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(content, metadata) },
    ],
    temperature: 0.3,
    max_tokens: 1500,
  }, { timeout: 60000 });

  const text = response.choices[0]?.message?.content;
  if (!text) throw new Error(`${config.label} 返回为空`);

  return parseAIResponse(text, engine);
}
