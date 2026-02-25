'use client'

import React, { useState, useCallback, useRef } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { FiEdit3, FiSearch, FiImage, FiCopy, FiDownload, FiRefreshCw, FiCheck, FiAlertCircle, FiChevronDown, FiSend } from 'react-icons/fi'
import { HiOutlineSparkles, HiOutlineDocumentText, HiOutlineChartBar, HiOutlinePhotograph } from 'react-icons/hi'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// ─── Agent IDs ───────────────────────────────────────────────────────
const CONTENT_WRITER_AGENT_ID = '699f0ae28330198bb4d92348'
const SEO_ANALYST_AGENT_ID = '699f0ae332f194e3b7d6d1fc'
const GRAPHIC_GENERATOR_AGENT_ID = '699f0ae370edc65e84c9229d'

// ─── Interfaces ──────────────────────────────────────────────────────
interface ContentWriterResult {
  content_type?: string
  title?: string
  content?: string
  word_count?: number
  tone?: string
  suggestions?: string[]
}

interface SEOKeyword {
  keyword?: string
  relevance?: string
  search_intent?: string
}

interface SEOAnalystResult {
  topic?: string
  keywords?: SEOKeyword[]
  optimization_tips?: string[]
  meta_title?: string
  meta_description?: string
  competitor_insights?: string[]
  summary?: string
}

interface GraphicGeneratorResult {
  graphic_type?: string
  style?: string
  description?: string
  prompt_used?: string
}

interface ArtifactFile {
  file_url?: string
}

// ─── Sample Data ─────────────────────────────────────────────────────
const SAMPLE_CONTENT: ContentWriterResult = {
  content_type: 'Blog Post',
  title: 'Q3 Product Launch: Revolutionizing Your Workflow',
  content: '# Introducing Our Latest Innovation\n\nWe are thrilled to announce the launch of our newest product that will transform the way your team collaborates and delivers results.\n\n## Why This Matters\n\nIn today\'s fast-paced business environment, efficiency is everything. Our Q3 product launch addresses the key pain points that modern teams face:\n\n- **Streamlined Communication** - Reduce email clutter by 60%\n- **Automated Workflows** - Save up to 15 hours per week\n- **Real-time Analytics** - Make data-driven decisions instantly\n- **Seamless Integration** - Works with your existing tech stack\n\n## Key Features\n\n### 1. Smart Dashboard\nOur AI-powered dashboard learns your preferences and surfaces the most important metrics first.\n\n### 2. Collaboration Hub\nBring your entire team together in one place with threaded discussions, file sharing, and task management.\n\n### 3. Advanced Reporting\nGenerate beautiful, insightful reports in seconds with our drag-and-drop report builder.\n\n## Getting Started\n\nReady to transform your workflow? Visit our website to schedule a demo and see the product in action. Early adopters receive an exclusive 30% discount for the first year.\n\n*Join the thousands of teams already making the switch.*',
  word_count: 485,
  tone: 'Professional',
  suggestions: [
    'Consider adding customer testimonials to build trust and credibility.',
    'Include a clear pricing comparison table for different tiers.',
    'Add a FAQ section to address common objections.',
    'Create a companion infographic for social media sharing.'
  ]
}

const SAMPLE_SEO: SEOAnalystResult = {
  topic: 'SaaS Product Launch Marketing',
  keywords: [
    { keyword: 'product launch strategy', relevance: 'high', search_intent: 'informational' },
    { keyword: 'SaaS marketing campaign', relevance: 'high', search_intent: 'informational' },
    { keyword: 'go-to-market strategy', relevance: 'high', search_intent: 'navigational' },
    { keyword: 'product launch email template', relevance: 'medium', search_intent: 'transactional' },
    { keyword: 'launch day checklist', relevance: 'medium', search_intent: 'informational' },
    { keyword: 'beta launch best practices', relevance: 'medium', search_intent: 'informational' },
    { keyword: 'product announcement examples', relevance: 'low', search_intent: 'informational' }
  ],
  optimization_tips: [
    'Include the primary keyword "product launch strategy" in the first 100 words of your content.',
    'Use H2 and H3 headings to structure content around key subtopics for better crawlability.',
    'Add internal links to related blog posts about marketing campaigns and go-to-market strategies.',
    'Optimize images with descriptive alt text containing relevant keywords.',
    'Aim for a content length of 1,500-2,500 words for comprehensive topic coverage.',
    'Include a table of contents for improved user experience and potential featured snippets.'
  ],
  meta_title: 'Product Launch Strategy 2024: Complete SaaS Marketing Guide',
  meta_description: 'Master your SaaS product launch with proven marketing strategies. Learn go-to-market planning, email campaigns, and launch day tactics that drive adoption.',
  competitor_insights: [
    'Top competitors are using long-form pillar content (3,000+ words) with video walkthroughs embedded.',
    'Successful launches include an interactive product demo or free trial link above the fold.',
    'Leading SaaS companies publish a series of 5-7 pre-launch blog posts to build anticipation.',
    'Competitor content heavily features customer success stories and quantified ROI metrics.'
  ],
  summary: '## SEO Analysis Summary\n\nThe topic "SaaS Product Launch Marketing" has **strong search demand** with moderate competition. Focus on creating comprehensive, actionable content that targets the primary keyword cluster around "product launch strategy."\n\n### Key Recommendations\n\n- **Content Gap**: Most competitors lack detailed post-launch optimization guides. This represents a significant opportunity.\n- **Featured Snippet Opportunity**: Structure your content with clear step-by-step formatting to capture featured snippets for "how to launch a product" queries.\n- **Link Building**: Reach out to SaaS review sites and marketing blogs for guest posting opportunities that link back to your launch content.'
}

const SAMPLE_GRAPHIC: GraphicGeneratorResult = {
  graphic_type: 'Social Media Post',
  style: 'Modern',
  description: 'A vibrant social media graphic featuring the product launch announcement with bold typography and gradient backgrounds.',
  prompt_used: 'Create a Social Media Post in Modern style. Description: Product launch announcement with bold typography, gradient backgrounds in orange and purple, featuring key feature highlights.'
}

// ─── Markdown Renderer ───────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── Error Boundary ──────────────────────────────────────────────────
class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Content Tab ─────────────────────────────────────────────────────
function ContentTab({ showSample, activeAgentId, setActiveAgentId }: { showSample: boolean; activeAgentId: string | null; setActiveAgentId: (id: string | null) => void }) {
  const [topic, setTopic] = useState('')
  const [contentType, setContentType] = useState('Blog Post')
  const [tone, setTone] = useState('Professional')
  const [audience, setAudience] = useState('')
  const [keyPoints, setKeyPoints] = useState('')
  const [wordCount, setWordCount] = useState([500])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ContentWriterResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [refinement, setRefinement] = useState('')

  const displayResult = showSample && !result ? SAMPLE_CONTENT : result

  const handleGenerate = useCallback(async (extraInstruction?: string) => {
    const currentTopic = topic.trim()
    if (!currentTopic && !extraInstruction) return
    setLoading(true)
    setError(null)
    setActiveAgentId(CONTENT_WRITER_AGENT_ID)
    try {
      const baseMessage = `Generate a ${contentType} about "${currentTopic}" in a ${tone} tone${audience ? ` for ${audience}` : ''}.${keyPoints ? ` Key points: ${keyPoints}.` : ''} Target word count: ${wordCount[0]}.`
      const message = extraInstruction ? `${baseMessage} Additional instruction: ${extraInstruction}` : baseMessage
      const res = await callAIAgent(message, CONTENT_WRITER_AGENT_ID)
      if (res.success) {
        const data = res?.response?.result as ContentWriterResult
        setResult(data ?? {})
      } else {
        setError(res?.error ?? 'Failed to generate content. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [topic, contentType, tone, audience, keyPoints, wordCount, setActiveAgentId])

  const handleCopy = useCallback(async () => {
    const text = displayResult?.content ?? ''
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* ignore */ }
  }, [displayResult])

  const handleRefine = useCallback(() => {
    if (!refinement.trim()) return
    handleGenerate(refinement.trim())
    setRefinement('')
  }, [refinement, handleGenerate])

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Left: Input Form */}
      <div className="w-full lg:w-[40%] flex-shrink-0">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <FiEdit3 className="w-5 h-5 text-primary" />
              Content Generator
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Provide details to generate high-quality marketing content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="content-topic" className="text-sm font-medium">Topic</Label>
              <Input id="content-topic" placeholder="e.g., Q3 Product Launch Email" value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-[0.875rem]" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Content Type</Label>
              <Select value={contentType} onValueChange={setContentType}>
                <SelectTrigger className="rounded-[0.875rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Blog Post">Blog Post</SelectItem>
                  <SelectItem value="Ad Copy">Ad Copy</SelectItem>
                  <SelectItem value="Social Post">Social Post</SelectItem>
                  <SelectItem value="Email">Email</SelectItem>
                  <SelectItem value="Landing Page">Landing Page</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger className="rounded-[0.875rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Casual">Casual</SelectItem>
                  <SelectItem value="Persuasive">Persuasive</SelectItem>
                  <SelectItem value="Informative">Informative</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content-audience" className="text-sm font-medium">Target Audience</Label>
              <Input id="content-audience" placeholder="e.g., Marketing Managers, SaaS Founders" value={audience} onChange={(e) => setAudience(e.target.value)} className="rounded-[0.875rem]" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="content-keypoints" className="text-sm font-medium">Key Points</Label>
              <Textarea id="content-keypoints" placeholder="List the main ideas, features, or arguments to cover..." value={keyPoints} onChange={(e) => setKeyPoints(e.target.value)} rows={3} className="rounded-[0.875rem]" />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Word Count</Label>
                <span className="text-sm font-medium text-primary">{wordCount[0]}</span>
              </div>
              <Slider min={200} max={2000} step={50} value={wordCount} onValueChange={setWordCount} className="py-1" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>200</span>
                <span>2000</span>
              </div>
            </div>

            <Button onClick={() => handleGenerate()} disabled={loading || !topic.trim()} className="w-full rounded-[0.875rem] font-medium">
              {loading ? (
                <><FiRefreshCw className="w-4 h-4 mr-2 animate-spin" /> Crafting your content...</>
              ) : (
                <><HiOutlineSparkles className="w-4 h-4 mr-2" /> Generate Content</>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Right: Output Panel */}
      <div className="w-full lg:w-[60%] flex-grow">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg h-full">
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="p-6">
              {error && (
                <div className="flex items-start gap-3 p-4 mb-4 rounded-[0.875rem] bg-destructive/10 border border-destructive/20">
                  <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Generation Failed</p>
                    <p className="text-sm text-destructive/80 mt-1">{error}</p>
                    <Button variant="outline" size="sm" onClick={() => handleGenerate()} className="mt-3 rounded-[0.875rem]">
                      <FiRefreshCw className="w-3 h-3 mr-2" /> Retry
                    </Button>
                  </div>
                </div>
              )}

              {loading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-6">
                    <FiRefreshCw className="w-5 h-5 text-primary animate-spin" />
                    <span className="text-sm font-medium text-muted-foreground">Crafting your content...</span>
                  </div>
                  <Skeleton className="h-8 w-3/4 rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-full rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-full rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-5/6 rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-full rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-2/3 rounded-[0.875rem]" />
                  <div className="mt-6" />
                  <Skeleton className="h-4 w-full rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-full rounded-[0.875rem]" />
                  <Skeleton className="h-4 w-4/5 rounded-[0.875rem]" />
                </div>
              )}

              {!loading && !displayResult && !error && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                    <HiOutlineDocumentText className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2 tracking-tight">Ready to Create</h3>
                  <p className="text-sm text-muted-foreground max-w-md mb-6 leading-relaxed">
                    Fill in the form on the left to generate compelling marketing content. Our AI will craft polished copy tailored to your needs.
                  </p>
                  <div className="space-y-2 text-left w-full max-w-sm">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Example prompts</p>
                    {['Q3 Product Launch Announcement', 'Social media campaign for Black Friday', 'Welcome email series for new subscribers'].map((ex, i) => (
                      <button key={i} onClick={() => setTopic(ex)} className="w-full text-left text-sm px-4 py-2.5 rounded-[0.875rem] bg-secondary/50 hover:bg-secondary transition-colors text-secondary-foreground">
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!loading && displayResult && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight mb-3">{displayResult?.title ?? 'Generated Content'}</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      {displayResult?.content_type && <Badge variant="default" className="rounded-full">{displayResult.content_type}</Badge>}
                      {displayResult?.tone && <Badge variant="secondary" className="rounded-full">{displayResult.tone}</Badge>}
                      {(displayResult?.word_count ?? 0) > 0 && <Badge variant="outline" className="rounded-full">{displayResult?.word_count} words</Badge>}
                    </div>
                  </div>

                  <Separator />

                  <div className="prose-sm">
                    {renderMarkdown(displayResult?.content ?? '')}
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-[0.875rem]">
                      {copied ? <><FiCheck className="w-4 h-4 mr-2 text-green-600" /> Copied</> : <><FiCopy className="w-4 h-4 mr-2" /> Copy Content</>}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleGenerate()} disabled={loading || !topic.trim()} className="rounded-[0.875rem]">
                      <FiRefreshCw className="w-4 h-4 mr-2" /> Regenerate
                    </Button>
                  </div>

                  {Array.isArray(displayResult?.suggestions) && displayResult.suggestions.length > 0 && (
                    <div className="mt-4">
                      <Separator className="mb-4" />
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                        <HiOutlineSparkles className="w-4 h-4 text-primary" />
                        Suggestions for Improvement
                      </h4>
                      <ul className="space-y-2">
                        {displayResult.suggestions.map((suggestion, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 text-xs font-medium mt-0.5">{i + 1}</span>
                            <span>{suggestion ?? ''}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-4">
                    <Separator className="mb-4" />
                    <Label className="text-sm font-medium mb-2 block">Refine your content</Label>
                    <div className="flex gap-2">
                      <Input placeholder="e.g., Make the introduction more engaging..." value={refinement} onChange={(e) => setRefinement(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleRefine()} className="rounded-[0.875rem] flex-1" />
                      <Button size="sm" onClick={handleRefine} disabled={loading || !refinement.trim()} className="rounded-[0.875rem]">
                        <FiSend className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </div>
  )
}

// ─── SEO Tab ─────────────────────────────────────────────────────────
function SEOTab({ showSample, activeAgentId, setActiveAgentId }: { showSample: boolean; activeAgentId: string | null; setActiveAgentId: (id: string | null) => void }) {
  const [topic, setTopic] = useState('')
  const [draftContent, setDraftContent] = useState('')
  const [analysisType, setAnalysisType] = useState<'topic' | 'audit'>('topic')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SEOAnalystResult | null>(null)
  const [copiedMeta, setCopiedMeta] = useState<string | null>(null)

  const displayResult = showSample && !result ? SAMPLE_SEO : result

  const handleAnalyze = useCallback(async () => {
    const input = analysisType === 'topic' ? topic.trim() : draftContent.trim()
    if (!input) return
    setLoading(true)
    setError(null)
    setActiveAgentId(SEO_ANALYST_AGENT_ID)
    try {
      const message = analysisType === 'topic'
        ? `Perform SEO analysis for the topic: "${input}". Provide keyword suggestions, optimization tips, meta tag recommendations, and competitor insights.`
        : `Audit this content for SEO optimization: "${input}". Provide keyword suggestions, optimization tips, meta tag recommendations, and competitor insights.`
      const res = await callAIAgent(message, SEO_ANALYST_AGENT_ID)
      if (res.success) {
        const data = res?.response?.result as SEOAnalystResult
        setResult(data ?? {})
      } else {
        setError(res?.error ?? 'Failed to analyze SEO. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [topic, draftContent, analysisType, setActiveAgentId])

  const handleCopyMeta = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMeta(key)
      setTimeout(() => setCopiedMeta(null), 2000)
    } catch { /* ignore */ }
  }, [])

  const getRelevanceBadgeVariant = (relevance?: string): 'default' | 'secondary' | 'outline' => {
    const r = (relevance ?? '').toLowerCase()
    if (r === 'high') return 'default'
    if (r === 'medium') return 'secondary'
    return 'outline'
  }

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-4 mb-2">
                <button onClick={() => setAnalysisType('topic')} className={cn('text-sm font-medium pb-1 border-b-2 transition-colors', analysisType === 'topic' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                  Topic Research
                </button>
                <button onClick={() => setAnalysisType('audit')} className={cn('text-sm font-medium pb-1 border-b-2 transition-colors', analysisType === 'audit' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                  Content Audit
                </button>
              </div>

              {analysisType === 'topic' ? (
                <div className="space-y-2">
                  <Label htmlFor="seo-topic" className="text-sm font-medium">Topic or Keyword</Label>
                  <Input id="seo-topic" placeholder="e.g., SaaS product launch marketing" value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()} className="rounded-[0.875rem]" />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="seo-draft" className="text-sm font-medium">Draft Content</Label>
                  <Textarea id="seo-draft" placeholder="Paste your draft content here for SEO audit..." value={draftContent} onChange={(e) => setDraftContent(e.target.value)} rows={5} className="rounded-[0.875rem]" />
                </div>
              )}
            </div>
            <div className="flex items-end">
              <Button onClick={handleAnalyze} disabled={loading || (analysisType === 'topic' ? !topic.trim() : !draftContent.trim())} className="rounded-[0.875rem] font-medium min-w-[160px]">
                {loading ? (
                  <><FiRefreshCw className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                ) : (
                  <><FiSearch className="w-4 h-4 mr-2" /> Analyze SEO</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-[0.875rem] bg-destructive/10 border border-destructive/20">
          <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-destructive">Analysis Failed</p>
            <p className="text-sm text-destructive/80 mt-1">{error}</p>
            <Button variant="outline" size="sm" onClick={handleAnalyze} className="mt-3 rounded-[0.875rem]">
              <FiRefreshCw className="w-3 h-3 mr-2" /> Retry
            </Button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <FiRefreshCw className="w-5 h-5 text-primary animate-spin" />
            <span className="text-sm font-medium text-muted-foreground">Researching keywords and analyzing competition...</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-48 rounded-[0.875rem]" />
            <Skeleton className="h-48 rounded-[0.875rem]" />
          </div>
          <Skeleton className="h-32 rounded-[0.875rem]" />
          <Skeleton className="h-24 rounded-[0.875rem]" />
        </div>
      )}

      {/* Empty State */}
      {!loading && !displayResult && !error && (
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
          <CardContent className="py-16">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <HiOutlineChartBar className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2 tracking-tight">SEO Intelligence Hub</h3>
              <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                Enter a topic for keyword research and competitive analysis, or paste existing content for an SEO audit. Get actionable recommendations including keyword opportunities, meta tag suggestions, and optimization tips.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {!loading && displayResult && (
        <div className="space-y-6">
          {/* Summary Card */}
          {displayResult?.summary && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <HiOutlineChartBar className="w-5 h-5 text-primary" />
                  Analysis Summary
                  {displayResult?.topic && <Badge variant="outline" className="rounded-full ml-2 font-normal">{displayResult.topic}</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {renderMarkdown(displayResult.summary)}
              </CardContent>
            </Card>
          )}

          {/* Keywords Table */}
          {Array.isArray(displayResult?.keywords) && displayResult.keywords.length > 0 && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Keywords</CardTitle>
                <CardDescription className="text-sm">{displayResult.keywords.length} keywords identified</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2.5 pr-4 font-medium text-muted-foreground">Keyword</th>
                        <th className="text-left py-2.5 pr-4 font-medium text-muted-foreground">Relevance</th>
                        <th className="text-left py-2.5 font-medium text-muted-foreground">Search Intent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayResult.keywords.map((kw, i) => (
                        <tr key={i} className="border-b last:border-0">
                          <td className="py-2.5 pr-4 font-medium">{kw?.keyword ?? ''}</td>
                          <td className="py-2.5 pr-4">
                            <Badge variant={getRelevanceBadgeVariant(kw?.relevance)} className="rounded-full capitalize">{kw?.relevance ?? 'N/A'}</Badge>
                          </td>
                          <td className="py-2.5 capitalize text-muted-foreground">{kw?.search_intent ?? 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Optimization Tips */}
          {Array.isArray(displayResult?.optimization_tips) && displayResult.optimization_tips.length > 0 && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Optimization Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {displayResult.optimization_tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 text-xs font-semibold">{i + 1}</span>
                      <span className="leading-relaxed">{tip ?? ''}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Meta Tag Recommendations */}
          {(displayResult?.meta_title || displayResult?.meta_description) && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Meta Tag Recommendations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {displayResult?.meta_title && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label className="text-sm font-medium">Meta Title</Label>
                      <button onClick={() => handleCopyMeta(displayResult.meta_title ?? '', 'title')} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                        {copiedMeta === 'title' ? <><FiCheck className="w-3 h-3 text-green-600" /> Copied</> : <><FiCopy className="w-3 h-3" /> Copy</>}
                      </button>
                    </div>
                    <div className="bg-muted/50 rounded-[0.875rem] px-4 py-3 text-sm font-mono border">{displayResult.meta_title}</div>
                  </div>
                )}
                {displayResult?.meta_description && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label className="text-sm font-medium">Meta Description</Label>
                      <button onClick={() => handleCopyMeta(displayResult.meta_description ?? '', 'desc')} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                        {copiedMeta === 'desc' ? <><FiCheck className="w-3 h-3 text-green-600" /> Copied</> : <><FiCopy className="w-3 h-3" /> Copy</>}
                      </button>
                    </div>
                    <div className="bg-muted/50 rounded-[0.875rem] px-4 py-3 text-sm font-mono border">{displayResult.meta_description}</div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Competitor Insights */}
          {Array.isArray(displayResult?.competitor_insights) && displayResult.competitor_insights.length > 0 && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Competitor Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {displayResult.competitor_insights.map((insight, i) => (
                    <div key={i} className="p-4 rounded-[0.875rem] bg-secondary/30 border border-secondary">
                      <p className="text-sm leading-relaxed">{insight ?? ''}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Graphics Tab ────────────────────────────────────────────────────
function GraphicsTab({ showSample, activeAgentId, setActiveAgentId }: { showSample: boolean; activeAgentId: string | null; setActiveAgentId: (id: string | null) => void }) {
  const [description, setDescription] = useState('')
  const [style, setStyle] = useState('Modern')
  const [graphicType, setGraphicType] = useState('Social Media Post')
  const [textOnImage, setTextOnImage] = useState('')
  const [aspectRatio, setAspectRatio] = useState('Square (1:1)')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<GraphicGeneratorResult | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [refinement, setRefinement] = useState('')

  const displayResult = showSample && !result ? SAMPLE_GRAPHIC : result
  const displayImageUrl = showSample && !imageUrl ? 'https://placehold.co/800x800/F97316/FFFFFF?text=Sample+Graphic' : imageUrl

  const handleGenerate = useCallback(async (extraInstruction?: string) => {
    const currentDescription = description.trim()
    if (!currentDescription && !extraInstruction) return
    setLoading(true)
    setError(null)
    setActiveAgentId(GRAPHIC_GENERATOR_AGENT_ID)
    try {
      const baseMessage = `Create a ${graphicType} in ${style} style. Description: ${currentDescription}.${textOnImage ? ` Include text: "${textOnImage}".` : ''} Aspect ratio: ${aspectRatio}.`
      const message = extraInstruction ? `${baseMessage} Additional instruction: ${extraInstruction}` : baseMessage
      const res = await callAIAgent(message, GRAPHIC_GENERATOR_AGENT_ID)
      if (res.success) {
        const data = res?.response?.result as GraphicGeneratorResult
        setResult(data ?? {})
        const files = Array.isArray(res?.module_outputs?.artifact_files) ? res.module_outputs!.artifact_files : []
        const url = (files as ArtifactFile[]).length > 0 ? (files as ArtifactFile[])[0]?.file_url ?? null : null
        setImageUrl(url)
      } else {
        setError(res?.error ?? 'Failed to generate graphic. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [description, style, graphicType, textOnImage, aspectRatio, setActiveAgentId])

  const handleRefine = useCallback(() => {
    if (!refinement.trim()) return
    handleGenerate(refinement.trim())
    setRefinement('')
  }, [refinement, handleGenerate])

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Left: Input Panel */}
      <div className="w-full lg:w-[35%] flex-shrink-0">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <FiImage className="w-5 h-5 text-primary" />
              Visual Creator
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Describe the visual you need and let AI generate it
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="graphic-desc" className="text-sm font-medium">Description</Label>
              <Textarea id="graphic-desc" placeholder="Describe what the graphic should depict..." value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="rounded-[0.875rem]" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Style</Label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger className="rounded-[0.875rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Modern">Modern</SelectItem>
                  <SelectItem value="Minimalist">Minimalist</SelectItem>
                  <SelectItem value="Bold">Bold</SelectItem>
                  <SelectItem value="Illustrative">Illustrative</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Graphic Type</Label>
              <Select value={graphicType} onValueChange={setGraphicType}>
                <SelectTrigger className="rounded-[0.875rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Social Media Post">Social Media Post</SelectItem>
                  <SelectItem value="Blog Hero">Blog Hero</SelectItem>
                  <SelectItem value="Ad Banner">Ad Banner</SelectItem>
                  <SelectItem value="Infographic">Infographic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="graphic-text" className="text-sm font-medium">Text on Image (optional)</Label>
              <Input id="graphic-text" placeholder="e.g., 50% Off This Weekend" value={textOnImage} onChange={(e) => setTextOnImage(e.target.value)} className="rounded-[0.875rem]" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Aspect Ratio</Label>
              <Select value={aspectRatio} onValueChange={setAspectRatio}>
                <SelectTrigger className="rounded-[0.875rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Square (1:1)">Square (1:1)</SelectItem>
                  <SelectItem value="Landscape (16:9)">Landscape (16:9)</SelectItem>
                  <SelectItem value="Portrait (9:16)">Portrait (9:16)</SelectItem>
                  <SelectItem value="Wide Banner (3:1)">Wide Banner (3:1)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={() => handleGenerate()} disabled={loading || !description.trim()} className="w-full rounded-[0.875rem] font-medium">
              {loading ? (
                <><FiRefreshCw className="w-4 h-4 mr-2 animate-spin" /> Generating visual...</>
              ) : (
                <><HiOutlineSparkles className="w-4 h-4 mr-2" /> Generate Graphic</>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Right: Preview Area */}
      <div className="w-full lg:w-[65%] flex-grow">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-lg h-full">
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="p-6">
              {error && (
                <div className="flex items-start gap-3 p-4 mb-4 rounded-[0.875rem] bg-destructive/10 border border-destructive/20">
                  <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Generation Failed</p>
                    <p className="text-sm text-destructive/80 mt-1">{error}</p>
                    <Button variant="outline" size="sm" onClick={() => handleGenerate()} className="mt-3 rounded-[0.875rem]">
                      <FiRefreshCw className="w-3 h-3 mr-2" /> Retry
                    </Button>
                  </div>
                </div>
              )}

              {loading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-6">
                    <FiRefreshCw className="w-5 h-5 text-primary animate-spin" />
                    <span className="text-sm font-medium text-muted-foreground">Generating your visual...</span>
                  </div>
                  <Skeleton className="w-full aspect-square max-w-lg mx-auto rounded-[0.875rem]" />
                  <div className="flex gap-3 justify-center mt-4">
                    <Skeleton className="h-10 w-32 rounded-[0.875rem]" />
                    <Skeleton className="h-10 w-32 rounded-[0.875rem]" />
                  </div>
                </div>
              )}

              {!loading && !displayResult && !error && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                    <HiOutlinePhotograph className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2 tracking-tight">Visual Studio</h3>
                  <p className="text-sm text-muted-foreground max-w-md leading-relaxed mb-6">
                    Create stunning marketing visuals powered by AI. Describe your concept, pick a style and format, and get a production-ready graphic in seconds.
                  </p>
                  <div className="grid grid-cols-2 gap-3 max-w-sm w-full">
                    {['Social media banner', 'Product hero image', 'Ad campaign visual', 'Blog feature image'].map((ex, i) => (
                      <button key={i} onClick={() => setDescription(ex)} className="text-left text-sm px-4 py-3 rounded-[0.875rem] bg-secondary/50 hover:bg-secondary transition-colors text-secondary-foreground">
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!loading && displayResult && (
                <div className="space-y-6">
                  {displayImageUrl && (
                    <div className="flex flex-col items-center">
                      <div className="rounded-[0.875rem] overflow-hidden shadow-lg border max-w-lg w-full">
                        <img src={displayImageUrl} alt={displayResult?.description ?? 'Generated graphic'} className="w-full h-auto object-contain" />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {displayResult?.graphic_type && <Badge variant="default" className="rounded-full">{displayResult.graphic_type}</Badge>}
                    {displayResult?.style && <Badge variant="secondary" className="rounded-full">{displayResult.style}</Badge>}
                  </div>

                  {displayResult?.description && (
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">{displayResult.description}</p>
                    </div>
                  )}

                  {displayResult?.prompt_used && (
                    <div className="max-w-lg mx-auto">
                      <Label className="text-xs font-medium text-muted-foreground mb-1 block">Prompt Used</Label>
                      <div className="bg-muted/50 rounded-[0.875rem] px-4 py-3 text-xs font-mono border text-muted-foreground">{displayResult.prompt_used}</div>
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-3">
                    {displayImageUrl && (
                      <a href={displayImageUrl} download target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" className="rounded-[0.875rem]">
                          <FiDownload className="w-4 h-4 mr-2" /> Download
                        </Button>
                      </a>
                    )}
                    <Button variant="outline" size="sm" onClick={() => handleGenerate()} disabled={loading || !description.trim()} className="rounded-[0.875rem]">
                      <FiRefreshCw className="w-4 h-4 mr-2" /> Regenerate
                    </Button>
                  </div>

                  <div className="max-w-lg mx-auto">
                    <Separator className="mb-4" />
                    <Label className="text-sm font-medium mb-2 block">Refine your visual</Label>
                    <div className="flex gap-2">
                      <Input placeholder="e.g., Make the colors warmer..." value={refinement} onChange={(e) => setRefinement(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleRefine()} className="rounded-[0.875rem] flex-1" />
                      <Button size="sm" onClick={handleRefine} disabled={loading || !refinement.trim()} className="rounded-[0.875rem]">
                        <FiSend className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </div>
  )
}

// ─── Agent Status Card ───────────────────────────────────────────────
function AgentStatusCard({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CONTENT_WRITER_AGENT_ID, name: 'Content Writer', icon: FiEdit3, purpose: 'Generates blog posts, emails, ad copy, and social content' },
    { id: SEO_ANALYST_AGENT_ID, name: 'SEO Analyst', icon: FiSearch, purpose: 'Keyword research, meta tags, and optimization insights' },
    { id: GRAPHIC_GENERATOR_AGENT_ID, name: 'Graphic Generator', icon: FiImage, purpose: 'Creates marketing visuals and graphics' }
  ]

  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center gap-6 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Agents</span>
          {agents.map((agent) => {
            const isActive = activeAgentId === agent.id
            const Icon = agent.icon
            return (
              <div key={agent.id} className="flex items-center gap-2">
                <span className={cn('w-2 h-2 rounded-full flex-shrink-0 transition-colors', isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30')} />
                <Icon className={cn('w-3.5 h-3.5', isActive ? 'text-primary' : 'text-muted-foreground')} />
                <span className={cn('text-xs font-medium', isActive ? 'text-primary' : 'text-muted-foreground')}>{agent.name}</span>
                <span className="hidden lg:inline text-xs text-muted-foreground/60 max-w-[200px] truncate">{agent.purpose}</span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────
export default function Page() {
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  return (
    <InlineErrorBoundary>
      <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)' }}>
        {/* Header */}
        <header className="sticky top-0 z-40 backdrop-blur-[16px] bg-white/60 border-b border-white/[0.18] shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[0.875rem] bg-primary flex items-center justify-center">
                  <HiOutlineSparkles className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold tracking-tight text-foreground">Marketing Command Center</h1>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-sm text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Tabs defaultValue="content" className="space-y-6">
            <TabsList className="bg-white/60 backdrop-blur-sm border border-white/[0.18] rounded-[0.875rem] p-1">
              <TabsTrigger value="content" className="rounded-[0.625rem] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 font-medium text-sm">
                <FiEdit3 className="w-4 h-4" />
                <span className="hidden sm:inline">Content</span>
              </TabsTrigger>
              <TabsTrigger value="seo" className="rounded-[0.625rem] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 font-medium text-sm">
                <FiSearch className="w-4 h-4" />
                <span className="hidden sm:inline">SEO</span>
              </TabsTrigger>
              <TabsTrigger value="graphics" className="rounded-[0.625rem] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 font-medium text-sm">
                <FiImage className="w-4 h-4" />
                <span className="hidden sm:inline">Graphics</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="mt-0">
              <ContentTab showSample={showSample} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            </TabsContent>

            <TabsContent value="seo" className="mt-0">
              <SEOTab showSample={showSample} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            </TabsContent>

            <TabsContent value="graphics" className="mt-0">
              <GraphicsTab showSample={showSample} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            </TabsContent>
          </Tabs>

          {/* Agent Status */}
          <div className="mt-6">
            <AgentStatusCard activeAgentId={activeAgentId} />
          </div>
        </main>
      </div>
    </InlineErrorBoundary>
  )
}
