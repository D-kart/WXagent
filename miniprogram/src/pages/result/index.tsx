import { useState, useEffect } from 'react'
import { View, Text, Button, Canvas } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import type { AnalyzeResult } from '../../services/api'
import './index.scss'

interface PageData {
  article: { title: string; author?: string }
  result: AnalyzeResult
}

// 等级颜色映射
const gradeColors: Record<string, string> = {
  S: '#ff4757',
  A: '#07C160',
  B: '#ffa502',
  C: '#747d8c',
  D: '#57606f',
}

const gradeLabels: Record<string, string> = {
  S: '极优 — 高度可被引用',
  A: '良好 — 较高引用潜力',
  B: '一般 — 需优化',
  C: '较差 — 需大幅改进',
  D: '差 — 几乎不会被引用',
}

export default function ResultPage() {
  const router = useRouter()
  const [data, setData] = useState<PageData | null>(null)

  useEffect(() => {
    const raw = router.params.data
    if (raw) {
      try {
        setData(JSON.parse(decodeURIComponent(raw)))
      } catch {
        Taro.showToast({ title: '数据解析失败', icon: 'none' })
      }
    }
  }, [])

  if (!data) {
    return (
      <View className='result-page loading'>
        <Text>加载中...</Text>
      </View>
    )
  }

  const { article, result } = data
  const gradeColor = gradeColors[result.grade] || '#666'

  const scores = [
    { label: '可读性', value: result.readability_score, icon: '📖' },
    { label: 'FAQ 结构', value: result.faq_structure_score, icon: '❓' },
    { label: '实体标注', value: result.entity_annotation_score, icon: '🏷️' },
    { label: '引用潜力', value: result.citation_potential_score, icon: '🎯' },
  ]

  // 绘制雷达图
  const drawRadar = () => {
    const query = Taro.createSelectorQuery()
    query.select('#radarCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const dpr = Taro.getSystemInfoSync().pixelRatio
        canvas.width = res[0].width * dpr
        canvas.height = res[0].height * dpr
        ctx.scale(dpr, dpr)

        const cx = res[0].width / 2
        const cy = res[0].height / 2
        const r = Math.min(cx, cy) - 30
        const values = scores.map(s => s.value / 100)
        const labels = scores.map(s => s.label)
        const n = 4

        // 绘制背景网格
        for (let level = 1; level <= 4; level++) {
          ctx.beginPath()
          const lr = (r * level) / 4
          for (let i = 0; i <= n; i++) {
            const angle = (Math.PI * 2 * i) / n - Math.PI / 2
            const x = cx + lr * Math.cos(angle)
            const y = cy + lr * Math.sin(angle)
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.closePath()
          ctx.strokeStyle = '#e0e0e0'
          ctx.lineWidth = 1
          ctx.stroke()
        }

        // 绘制轴线
        for (let i = 0; i < n; i++) {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
          ctx.strokeStyle = '#ccc'
          ctx.stroke()
        }

        // 绘制数据区域
        ctx.beginPath()
        for (let i = 0; i <= n; i++) {
          const idx = i % n
          const angle = (Math.PI * 2 * idx) / n - Math.PI / 2
          const x = cx + r * values[idx] * Math.cos(angle)
          const y = cy + r * values[idx] * Math.sin(angle)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        ctx.fillStyle = 'rgba(7, 193, 96, 0.2)'
        ctx.fill()
        ctx.strokeStyle = '#07C160'
        ctx.lineWidth = 2
        ctx.stroke()

        // 绘制数据点
        for (let i = 0; i < n; i++) {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2
          const x = cx + r * values[i] * Math.cos(angle)
          const y = cy + r * values[i] * Math.sin(angle)
          ctx.beginPath()
          ctx.arc(x, y, 4, 0, Math.PI * 2)
          ctx.fillStyle = '#07C160'
          ctx.fill()
        }

        // 绘制标签
        ctx.font = '12px sans-serif'
        ctx.fillStyle = '#333'
        ctx.textAlign = 'center'
        for (let i = 0; i < n; i++) {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2
          const x = cx + (r + 22) * Math.cos(angle)
          const y = cy + (r + 22) * Math.sin(angle)
          ctx.fillText(labels[i], x, y + 4)
        }
      })
  }

  useEffect(() => {
    if (data) {
      setTimeout(drawRadar, 300)
    }
  }, [data])

  const handleReanalyze = () => {
    Taro.navigateBack()
  }

  return (
    <View className='result-page'>
      {/* 文章信息 */}
      <View className='article-info'>
        <Text className='article-title'>{article.title}</Text>
        {article.author && <Text className='article-author'>{article.author}</Text>}
      </View>

      {/* 总评 */}
      <View className='grade-section'>
        <View className='grade-circle' style={{ borderColor: gradeColor }}>
          <Text className='grade-letter' style={{ color: gradeColor }}>
            {result.grade}
          </Text>
          <Text className='grade-score'>{result.total_score}分</Text>
        </View>
        <Text className='grade-label' style={{ color: gradeColor }}>
          {gradeLabels[result.grade]}
        </Text>
        <Text className='grade-engine'>
          引擎: {result.engine === 'deepseek' ? 'DeepSeek' : result.engine === 'glm' ? '智谱 GLM' : '通义千问'}
        </Text>
      </View>

      {/* 雷达图 */}
      <View className='radar-section'>
        <Canvas
          id='radarCanvas'
          type='2d'
          className='radar-canvas'
        />
      </View>

      {/* 四维评分 */}
      <View className='scores-section'>
        <Text className='section-title'>评分详情</Text>
        {scores.map((score) => (
          <View key={score.label} className='score-item'>
            <View className='score-header'>
              <Text className='score-icon'>{score.icon}</Text>
              <Text className='score-label'>{score.label}</Text>
              <Text className='score-value'>{score.value}</Text>
            </View>
            <View className='score-bar-bg'>
              <View
                className='score-bar'
                style={{
                  width: `${score.value}%`,
                  backgroundColor: score.value >= 75 ? '#07C160' : score.value >= 50 ? '#ffa502' : '#ff4757',
                }}
              />
            </View>
          </View>
        ))}
      </View>

      {/* AI 总结 */}
      <View className='summary-section'>
        <Text className='section-title'>AI 总结</Text>
        <Text className='summary-text'>{result.summary}</Text>
      </View>

      {/* 改进建议 */}
      <View className='improvements-section'>
        <Text className='section-title'>改进建议</Text>
        {result.improvements.map((item, idx) => (
          <View key={idx} className='improvement-card'>
            <View className='improvement-header'>
              <Text className='improvement-num'>{idx + 1}</Text>
              <Text className='improvement-title'>{item.title}</Text>
            </View>
            <Text className='improvement-desc'>{item.description}</Text>
          </View>
        ))}
      </View>

      {/* 操作按钮 */}
      <View className='actions'>
        <Button className='btn-primary' onClick={handleReanalyze}>
          重新分析
        </Button>
      </View>
    </View>
  )
}
