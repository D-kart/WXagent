import Taro from '@tarojs/taro'

// 后端服务地址 — 部署后替换为你的服务器域名
const BASE_URL = 'http://localhost:3000'

// ========== 类型定义 ==========
export interface ArticleData {
  title: string
  content: string
  author?: string
  publishTime?: string
  coverImage?: string
  sourceUrl: string
}

export interface Improvement {
  title: string
  description: string
}

export type EngineType = 'glm' | 'deepseek' | 'qwen'

export interface AnalyzeResult {
  readability_score: number
  faq_structure_score: number
  entity_annotation_score: number
  citation_potential_score: number
  total_score: number
  grade: 'S' | 'A' | 'B' | 'C' | 'D'
  improvements: Improvement[]
  summary: string
  engine: EngineType
}

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// ========== 请求封装 ==========
async function request<T>(path: string, data: Record<string, unknown>): Promise<T> {
  try {
    const res = await Taro.request({
      url: `${BASE_URL}${path}`,
      method: 'POST',
      data,
      header: { 'Content-Type': 'application/json' },
      timeout: 60000,
    })

    const body = res.data as ApiResponse<T>

    if (!body.success) {
      throw new Error(body.error || '请求失败')
    }

    return body.data as T
  } catch (err) {
    const msg = err instanceof Error ? err.message : '网络请求失败'
    Taro.showToast({ title: msg, icon: 'none', duration: 3000 })
    throw err
  }
}

// ========== API 方法 ==========
export async function fetchArticle(url: string): Promise<ArticleData> {
  return request<ArticleData>('/api/fetch', { url })
}

export async function analyzeArticle(
  content: string,
  engine: EngineType = 'deepseek',
  metadata?: { title?: string; author?: string; publishTime?: string }
): Promise<AnalyzeResult> {
  return request<AnalyzeResult>('/api/analyze', { content, engine, metadata })
}
