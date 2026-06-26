import * as cheerio from "cheerio";
import type { ArticleData } from "./schema";

const USER_AGENTS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.44(0x18002c2e) NetType/WIFI Language/zh_CN",
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.44",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
];

function getRandomUA(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * 抓取微信公众号文章并解析为结构化数据
 */
export async function fetchArticle(url: string): Promise<ArticleData> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": getRandomUA(),
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`抓取文章失败: HTTP ${response.status}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  // 提取标题
  const title =
    $("h1.rich_media_title").text().trim() ||
    $("#activity-name").text().trim() ||
    $("title").text().trim() ||
    "未知标题";

  // 提取作者/公众号名称
  const author =
    $("#js_name").text().trim() ||
    $(".rich_media_meta_nickname").text().trim() ||
    "";

  // 提取发布时间 (微信文章通常在 meta 或 script 中)
  let publishTime = "";
  const timeMatch = html.match(/var\s+ct\s*=\s*"(\d+)"/);
  if (timeMatch) {
    publishTime = new Date(parseInt(timeMatch[1]) * 1000).toISOString();
  }

  // 提取封面图
  const coverImage =
    $('meta[property="og:image"]').attr("content") ||
    $('meta[property="twitter:image"]').attr("content") ||
    "";

  // 提取正文内容
  const contentEl = $("#js_content");
  // 移除 script/style 标签
  contentEl.find("script, style, svg").remove();
  // 获取纯文本，保留段落分隔
  let content = "";
  contentEl.find("p, section, h1, h2, h3, h4, li").each((_, el) => {
    const text = $(el).text().trim();
    if (text) content += text + "\n";
  });

  // 如果上面没取到，降级取整个 content 的文本
  if (!content.trim()) {
    content = contentEl.text().trim();
  }

  // 截取前 3000 字，控制 AI token 成本
  if (content.length > 3000) {
    content = content.slice(0, 3000) + "\n...(内容已截取前 3000 字)";
  }

  if (!content.trim()) {
    throw new Error("无法提取文章内容，可能文章需要登录或已被删除");
  }

  return {
    title,
    content,
    author: author || undefined,
    publishTime: publishTime || undefined,
    coverImage: coverImage || undefined,
    sourceUrl: url,
  };
}
