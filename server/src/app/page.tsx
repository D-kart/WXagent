export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-green-50 to-white font-sans">
      <div className="text-center px-8">
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          小微 AEO 评分器
        </h1>
        <p className="text-gray-500 mb-6">
          微信公众号文章 AEO 分析服务
        </p>
        <div className="flex flex-col gap-2 text-sm text-gray-400">
          <span>API 端点:</span>
          <code className="bg-gray-100 px-3 py-1 rounded text-xs">
            POST /api/fetch — 抓取文章
          </code>
          <code className="bg-gray-100 px-3 py-1 rounded text-xs">
            POST /api/analyze — AI 评分
          </code>
        </div>
        <p className="text-xs text-gray-300 mt-8">
          后端服务运行中 · 请通过微信小程序访问
        </p>
      </div>
    </div>
  );
}
