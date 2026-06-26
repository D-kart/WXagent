import { useState } from 'react'
import { View, Text, Input, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { fetchArticle, analyzeArticle, type EngineType } from '../../services/api'
import './index.scss'

export default function IndexPage() {
  const [url, setUrl] = useState('')
  const [engine, setEngine] = useState<EngineType>('deepseek')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState('')

  const handlePaste = async () => {
    try {
      const clip = await Taro.getClipboardData()
      if (clip.data) {
        setUrl(clip.data)
      }
    } catch {
      // ignore
    }
  }

  const handleAnalyze = async () => {
    if (!url.trim()) {
      Taro.showToast({ title: '请输入文章链接', icon: 'none' })
      return
    }

    if (!url.includes('mp.weixin.qq.com') && !url.startsWith('http')) {
      Taro.showToast({ title: '请输入有效的文章 URL', icon: 'none' })
      return
    }

    setLoading(true)

    try {
      // Step 1: 抓取文章
      setStep('正在抓取文章内容...')
      const article = await fetchArticle(url.trim())

      // Step 2: AI 分析
      setStep('AI 正在分析文章...')
      const result = await analyzeArticle(
        article.content,
        engine,
        {
          title: article.title,
          author: article.author,
          publishTime: article.publishTime,
        }
      )

      // Step 3: 跳转结果页
      setStep('')
      setLoading(false)

      // 通过 URL params 传递结果（简单方案）
      Taro.navigateTo({
        url: `/pages/result/index?data=${encodeURIComponent(JSON.stringify({
          article: { title: article.title, author: article.author },
          result,
        }))}`,
      })
    } catch {
      setLoading(false)
      setStep('')
    }
  }

  return (
    <View className='index-page'>
      {/* Header */}
      <View className='header'>
        <Text className='header-icon'>🔍</Text>
        <Text className='header-title'>小微 AEO 评分器</Text>
        <Text className='header-desc'>
          评估公众号文章被微信 AI Agent「小微」引用的潜力
        </Text>
      </View>

      {/* URL Input */}
      <View className='section'>
        <Text className='section-label'>文章链接</Text>
        <View className='input-row'>
          <Input
            className='url-input'
            type='text'
            placeholder='粘贴微信公众号文章链接'
            value={url}
            onInput={(e) => setUrl(e.detail.value)}
          />
          <View className='paste-btn' onClick={handlePaste}>
            <Text>粘贴</Text>
          </View>
        </View>
      </View>

      {/* Engine Selection */}
      <View className='section'>
        <Text className='section-label'>AI 引擎</Text>
        <View className='engine-group'>
          <View
            className={`engine-btn ${engine === 'deepseek' ? 'active' : ''}`}
            onClick={() => setEngine('deepseek')}
          >
            <Text>DeepSeek</Text>
          </View>
          <View
            className={`engine-btn ${engine === 'glm' ? 'active' : ''}`}
            onClick={() => setEngine('glm')}
          >
            <Text>GLM</Text>
          </View>
          <View
            className={`engine-btn ${engine === 'qwen' ? 'active' : ''}`}
            onClick={() => setEngine('qwen')}
          >
            <Text>Qwen</Text>
          </View>
        </View>
      </View>

      {/* Analyze Button */}
      <View className='action-section'>
        <Button
          className='analyze-btn'
          loading={loading}
          disabled={loading}
          onClick={handleAnalyze}
        >
          {loading ? step : '开始分析'}
        </Button>
      </View>

      {/* Tips */}
      <View className='tips'>
        <Text className='tips-title'>评分维度</Text>
        <View className='tip-item'>
          <Text className='tip-icon'>📖</Text>
          <Text className='tip-text'>可读性 — 结构清晰、段落合理</Text>
        </View>
        <View className='tip-item'>
          <Text className='tip-icon'>❓</Text>
          <Text className='tip-text'>FAQ 结构 — 问答格式、明确问句</Text>
        </View>
        <View className='tip-item'>
          <Text className='tip-icon'>🏷️</Text>
          <Text className='tip-text'>实体标注 — 专有名词、数据、时间</Text>
        </View>
        <View className='tip-item'>
          <Text className='tip-icon'>🎯</Text>
          <Text className='tip-text'>引用潜力 — 被小微 Agent 引用概率</Text>
        </View>
      </View>
    </View>
  )
}
