<template>
  <VPopup v-model="open" fixed class="export-comment-popup" :trigger-element="triggerElement">
    <div class="export-comment-panel">
      <div class="export-comment-panel-header">
        <span class="title">B站评论区导出工具</span>
        <div class="close-btn" title="关闭" @click="open = false">
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <line x1="5" y1="5" x2="19" y2="19" />
            <line x1="19" y1="5" x2="5" y2="19" />
          </svg>
        </div>
      </div>

      <!-- Tabs -->
      <div v-show="!exporting && !showDashboard" class="tab-selectors">
        <div class="tab-selector" :class="{ active: tab === 'video' }" @click="switchTab('video')">
          视频导出
        </div>
        <div class="tab-selector" :class="{ active: tab === 'up' }" @click="switchTab('up')">
          UP主批量
        </div>
      </div>

      <!-- 视频导出表单 -->
      <div v-show="tab === 'video' && !exporting && !showDashboard" class="tab-content">
        <div class="form-group">
          <label>视频 BV 号 / 链接</label>
          <input
            v-model="videoBvid"
            type="text"
            placeholder="例如: BV1VJ4m1jk34K 或 视频链接"
            @keyup.enter="startVideoExport()"
          />
        </div>
        <div class="form-group">
          <label>排序方式</label>
          <div class="segmented-control">
            <label v-for="opt in videoOrderOptions" :key="opt.value" class="segmented-item">
              <input v-model="videoOrder" type="radio" name="video-order" :value="opt.value" />
              <span>{{ opt.label }}</span>
            </label>
          </div>
        </div>
        <div class="form-group">
          <label class="checkbox-label">
            <input v-model="videoSubcomments" type="checkbox" />
            <span>包含楼中楼子评论</span>
          </label>
        </div>
        <div class="form-group">
          <label class="checkbox-label">
            <input v-model="videoRandomDelay" type="checkbox" />
            <span>随机延迟（防风控）</span>
          </label>
        </div>
        <div class="form-row">
          <div class="form-group half">
            <label>主评论限制数量</label>
            <input v-model.number="videoLimit" type="number" placeholder="不限" min="1" />
          </div>
          <div class="form-group half">
            <label>请求间隔延迟 (ms)</label>
            <input v-model.number="videoDelay" type="number" min="200" />
          </div>
        </div>
        <button class="action-btn primary-btn" :disabled="exporting" @click="startVideoExport()">
          开始导出
        </button>
      </div>

      <!-- UP主批量导出表单 -->
      <div v-show="tab === 'up' && !exporting && !showDashboard" class="tab-content">
        <div class="form-group">
          <label>UP主 Mid / 主页链接</label>
          <input
            v-model="upMid"
            type="text"
            placeholder="例如: 123344555 或 主页链接"
            @keyup.enter="startUpExport()"
          />
        </div>
        <div class="form-group">
          <label>视频排序方式</label>
          <div class="segmented-control">
            <label v-for="opt in upOrderOptions" :key="opt.value" class="segmented-item">
              <input v-model="upOrder" type="radio" name="up-order" :value="opt.value" />
              <span>{{ opt.label }}</span>
            </label>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group half">
            <label>爬取视频页数 (30条/页)</label>
            <input v-model.number="upPages" type="number" min="1" />
          </div>
          <div class="form-group half">
            <label>跳过前几页</label>
            <input v-model.number="upSkip" type="number" min="0" />
          </div>
        </div>
        <div class="form-group">
          <label class="checkbox-label">
            <input v-model="upSubcomments" type="checkbox" />
            <span>包含楼中楼子评论</span>
          </label>
        </div>
        <div class="form-group">
          <label class="checkbox-label">
            <input v-model="upRandomDelay" type="checkbox" />
            <span>随机延迟（防风控）</span>
          </label>
        </div>
        <div class="form-row">
          <div class="form-group half">
            <label>单视频主评论限制</label>
            <input v-model.number="upVideoLimit" type="number" placeholder="不限" min="1" />
          </div>
          <div class="form-group half">
            <label>请求间隔延迟 (ms)</label>
            <input v-model.number="upDelay" type="number" min="200" />
          </div>
        </div>
        <button class="action-btn primary-btn" :disabled="exporting" @click="startUpExport()">
          开始批量导出
        </button>
      </div>

      <!-- 进度面板 -->
      <div v-show="exporting" class="progress-overlay">
        <div class="progress-header">
          <h4>{{ progressTitle }}</h4>
          <span class="speed">{{ progressSpeed }}</span>
        </div>
        <div class="progress-bar-container">
          <div class="progress-bar-fill" :style="{ width: progressPercent + '%' }"></div>
        </div>
        <div class="stats-summary">
          <div>
            已抓取主评论: <span class="badge">{{ statsMain }}</span>
          </div>
          <div>
            已抓取子评论: <span class="badge">{{ statsSub }}</span>
          </div>
        </div>
        <div ref="consoleLog" class="console-log">
          <div v-for="(log, index) in logs" :key="index" :class="['log-line', log.type]">
            [{{ log.time }}] {{ log.msg }}
          </div>
        </div>
        <button class="action-btn danger-btn" @click="cancelExport()">取消导出</button>
      </div>

      <!-- 统计面板 -->
      <div v-show="showDashboard" class="dashboard-overlay">
        <div class="dashboard-header">
          <h4>📊 导出完成数据统计</h4>
          <button class="text-btn" @click="showDashboard = false">返回设置</button>
        </div>
        <div v-if="durationText" class="dash-duration">✅ {{ durationText }}</div>
        <div class="dashboard-summary-cards">
          <div class="summary-card">
            <span class="card-num">{{ totalComments }}</span>
            <span class="card-label">总下载评论数</span>
          </div>
          <div class="summary-card">
            <span class="card-num">{{ statsMain }}</span>
            <span class="card-label">主评论</span>
          </div>
          <div class="summary-card">
            <span class="card-num">{{ statsSub }}</span>
            <span class="card-label">楼中楼评论</span>
          </div>
        </div>
        <div class="dashboard-charts">
          <div class="chart-section">
            <h5>📍 IP属地分布 (Top 5)</h5>
            <div v-if="topIps.length" class="chart-container">
              <div v-for="item in topIps" :key="item.loc" class="chart-bar-row">
                <div class="chart-bar-label" :title="item.loc">{{ item.loc }}</div>
                <div class="chart-bar-bg">
                  <div class="chart-bar-fill" :style="{ width: item.fillPct + '%' }"></div>
                </div>
                <div class="chart-bar-val">{{ item.count }}次 ({{ item.pct }}%)</div>
              </div>
            </div>
            <div v-else class="no-data">无 IP 地理位置数据</div>
          </div>
          <div class="chart-section-row">
            <div class="chart-section half">
              <h5>用户等级分布</h5>
              <div class="level-stats-container">
                <div v-for="item in levelStats" :key="item.level" class="level-row">
                  <div :class="['level-label', 'lv' + item.level]">LV{{ item.level }}</div>
                  <div class="level-bar-bg">
                    <div
                      :class="['level-bar-fill', 'lv' + item.level]"
                      :style="{ width: item.fillPct + '%' }"
                    ></div>
                  </div>
                  <div class="level-val">{{ item.count }} ({{ item.pct }}%)</div>
                </div>
              </div>
            </div>
            <div class="chart-section half">
              <h5>性别比例</h5>
              <div class="gender-stats-container">
                <div class="gender-item male">
                  <svg
                    class="g-svg"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <circle cx="10" cy="14" r="5" />
                    <line x1="19" y1="5" x2="13.6" y2="10.4" />
                    <polyline points="14 5 19 5 19 10" />
                  </svg>
                  <span class="g-label">男</span>
                  <span class="g-pct">{{ genderPct.male }}%</span>
                  <span class="g-count">({{ statsSex['男'] }})</span>
                </div>
                <div class="gender-item female">
                  <svg
                    class="g-svg"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <circle cx="12" cy="9" r="5" />
                    <line x1="12" y1="14" x2="12" y2="21" />
                    <line x1="9" y1="18" x2="15" y2="18" />
                  </svg>
                  <span class="g-label">女</span>
                  <span class="g-pct">{{ genderPct.female }}%</span>
                  <span class="g-count">({{ statsSex['女'] }})</span>
                </div>
                <div class="gender-item secret">
                  <svg
                    class="g-svg"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span class="g-label">保密</span>
                  <span class="g-pct">{{ genderPct.secret }}%</span>
                  <span class="g-count">({{ statsSex['保密'] }})</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <button class="action-btn primary-btn" @click="downloadAgain()">重新下载 CSV 文件</button>
      </div>
    </div>
  </VPopup>
</template>

<script lang="ts">
import { VPopup } from '@/ui'
import { videoChange } from '@/core/observer'
import { getComponentSettings } from '@/core/settings'
import { getFriendlyTitle } from '@/core/utils/title'
import { DownloadPackage } from '@/core/download'
import { Toast } from '@/core/toast'
import {
  CommentRecord,
  delay,
  escapeCSVField,
  fetchCommentsPage,
  fetchSubCommentsPage,
  fetchUpVideosPage,
  getCachedWbiKeys,
  mapReplyItem,
  parseMidInput,
  parseOidInput,
  randomDelay,
  sanitizeFilename,
  updateStats,
} from './utils'

const LOG_MAX_LINES = 180

export default Vue.extend({
  components: {
    VPopup,
  },
  props: {
    triggerElement: {
      type: HTMLElement,
      default: null,
    },
  },
  data() {
    const settings = getComponentSettings('exportComment')
    return {
      open: false,
      tab: 'video',
      // 视频导出
      videoBvid: '',
      videoOrder: settings.options.defaultOrder || '3',
      videoSubcomments: settings.options.includeSubcomments,
      videoLimit: null as number | null,
      videoDelay: settings.options.defaultDelay,
      videoRandomDelay: true,
      // UP 批量导出
      upMid: '',
      upOrder: 'pubdate',
      upPages: 3,
      upSkip: 0,
      upSubcomments: settings.options.includeSubcomments,
      upVideoLimit: null as number | null,
      upDelay: settings.options.defaultDelay,
      upRandomDelay: true,
      // 进度
      exporting: false,
      shouldCancel: false,
      progressTitle: '正在准备导出...',
      progressSpeed: '0 / ?',
      progressPercent: 0,
      // 统计
      statsMain: 0,
      statsSub: 0,
      statsLevel: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } as Record<number, number>,
      statsSex: { 男: 0, 女: 0, 保密: 0 } as Record<string, number>,
      statsIp: {} as Record<string, number>,
      logs: [] as Array<{ time: string; msg: string; type: string }>,
      // 结果
      showDashboard: false,
      currentExportedComments: [] as CommentRecord[],
      currentFilename: '',
      exportStartTime: 0,
    }
  },
  computed: {
    totalComments(): number {
      return this.statsMain + this.statsSub
    },
    videoOrderOptions() {
      return [
        { value: '3', label: '热度优先' },
        { value: '2', label: '时间优先' },
      ]
    },
    upOrderOptions() {
      return [
        { value: 'pubdate', label: '最新投稿' },
        { value: 'click', label: '最多播放' },
        { value: 'stow', label: '最多收藏' },
      ]
    },
    durationText(): string {
      if (!this.showDashboard || !this.exportStartTime) {
        return ''
      }
      return `导出完成，耗时 ${this.formatDuration(Date.now() - this.exportStartTime)}，共 ${
        this.totalComments
      } 条评论`
    },
    topIps() {
      if (!this.totalComments) {
        return []
      }
      const sorted = Object.entries(this.statsIp)
        .map(([loc, count]) => ({ loc, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
      const maxCount = sorted[0]?.count || 1
      return sorted.map(item => ({
        loc: item.loc,
        count: item.count,
        pct: Math.round((item.count / this.totalComments) * 100),
        fillPct: Math.round((item.count / maxCount) * 100),
      }))
    },
    levelStats() {
      const levels = [1, 2, 3, 4, 5, 6]
      const lvlTotal = levels.reduce((sum, lvl) => sum + (this.statsLevel[lvl] || 0), 0)
      const maxCount = Math.max(...levels.map(lvl => this.statsLevel[lvl] || 0), 1)
      return levels.map(level => {
        const count = this.statsLevel[level] || 0
        return {
          level,
          count,
          pct: lvlTotal ? Math.round((count / lvlTotal) * 100) : 0,
          fillPct: Math.round((count / maxCount) * 100),
        }
      })
    },
    genderPct() {
      if (!this.totalComments) {
        return { male: 0, female: 0, secret: 0 }
      }
      const m = this.statsSex['男'] || 0
      const f = this.statsSex['女'] || 0
      const s = this.statsSex['保密'] || 0
      return {
        male: Math.round((m / this.totalComments) * 100),
        female: Math.round((f / this.totalComments) * 100),
        secret: Math.round((s / this.totalComments) * 100),
      }
    },
  },
  watch: {
    open(value: boolean) {
      if (value) {
        this.detectContext()
      }
    },
  },
  mounted() {
    videoChange(() => this.detectContext())
  },
  methods: {
    detectContext() {
      if (unsafeWindow.bvid) {
        this.videoBvid = unsafeWindow.bvid
      } else {
        const bvMatch = location.href.match(/video\/(BV[a-zA-Z0-9]{10})/i)
        if (bvMatch) {
          this.videoBvid = bvMatch[1]
        }
      }
      const midMatch = location.href.match(/space\.bilibili\.com\/(\d+)/i)
      if (midMatch) {
        this.upMid = midMatch[1]
      }
    },
    switchTab(name: string) {
      if (this.exporting) {
        return
      }
      this.tab = name
    },
    addLog(msg: string, type = 'info') {
      const time = new Date().toTimeString().split(' ')[0]
      this.logs.push({ time, msg, type })
      if (this.logs.length > LOG_MAX_LINES) {
        this.logs.shift()
      }
      this.$nextTick(() => {
        const consoleEl = this.$refs.consoleLog as HTMLElement
        if (consoleEl) {
          consoleEl.scrollTop = consoleEl.scrollHeight
        }
      })
    },
    cancelExport() {
      this.shouldCancel = true
      this.addLog('正在取消导出进程，等待当前请求完成...', 'warn')
    },
    updateProgress(count: number, total: number) {
      this.progressSpeed = `${count} / ${total || '?'}`
      this.progressPercent = total > 0 ? Math.min(100, Math.round((count / total) * 100)) : 30
    },
    resetStats() {
      this.statsMain = 0
      this.statsSub = 0
      this.statsLevel = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }
      this.statsSex = { 男: 0, 女: 0, 保密: 0 }
      this.statsIp = {}
      this.logs = []
      this.progressPercent = 0
      this.progressSpeed = '0 / ?'
      this.showDashboard = false
    },
    pushStats(cmt: CommentRecord) {
      updateStats(
        {
          main: this.statsMain,
          sub: this.statsSub,
          ip: this.statsIp,
          level: this.statsLevel,
          sex: this.statsSex,
        },
        cmt,
      )
    },
    async exportVideoComments(
      oid: string,
      bvid: string,
      mode: number,
      includeSub: boolean,
      limit: number,
      delayMs: number,
      options: { stopOnLimit?: boolean; useRandomDelay?: boolean } = {},
    ): Promise<CommentRecord[]> {
      const { stopOnLimit = true, useRandomDelay = true } = options
      const allComments: CommentRecord[] = []
      const rpidSet = new Set<string>()
      let imgKey: string | undefined
      let subKey: string | undefined
      try {
        this.addLog('正在解析 Wbi Key...', 'info')
        const keys = await getCachedWbiKeys()
        imgKey = keys.imgKey
        subKey = keys.subKey
        this.addLog('Wbi Key 解析成功。', 'success')
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        this.addLog(`获取 Wbi Key 失败: ${message}，将直接请求可能受限的 API。`, 'warn')
      }
      let paginationStr = ''
      let round = 0
      let totalCount = 0
      let mainCountFetched = 0
      let maxTryCount = 0
      const getDelay = () => (useRandomDelay ? randomDelay(delayMs) : delayMs)
      while (this.exporting && !this.shouldCancel) {
        round++
        this.addLog(`正在抓取视频 ${bvid} 的主评论第 ${round} 页...`, 'info')
        let cmtInfo: any
        try {
          cmtInfo = await fetchCommentsPage(oid, mode, paginationStr, imgKey, subKey)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          this.addLog(`请求第 ${round} 页主评论异常: ${message}`, 'error')
          break
        }
        if (!cmtInfo || cmtInfo.code !== 0) {
          this.addLog(`抓取主评论失败: ${cmtInfo?.message || '空响应'}`, 'error')
          break
        }
        if (round === 1) {
          totalCount = cmtInfo.data.cursor?.all_count || 0
          this.addLog(`该视频总计约 ${totalCount} 条评论（包含子评论）。`, 'info')
          this.updateProgress(this.totalComments, totalCount)
        }
        const replies = cmtInfo.data.replies || []
        const topReplies = cmtInfo.data.top_replies || []
        const currentReplies =
          round === 1 && topReplies.length ? [...topReplies, ...replies] : replies
        if (!currentReplies.length) {
          this.addLog('本页未获取到评论，抓取结束。', 'info')
          break
        }
        paginationStr = cmtInfo.data.cursor?.pagination_reply?.next_offset || ''
        let hasNewComments = false
        for (const reply of currentReplies) {
          if (this.shouldCancel) {
            break
          }
          const rpidStr = String(reply.rpid)
          if (rpidSet.has(rpidStr)) {
            continue
          }
          rpidSet.add(rpidStr)
          hasNewComments = true
          const mainCmt = mapReplyItem(reply, bvid)
          allComments.push(mainCmt)
          this.statsMain++
          this.pushStats(mainCmt)
          // 子评论
          if (includeSub && reply.rcount > 0) {
            if (reply.replies?.length === reply.rcount) {
              for (const sub of reply.replies) {
                if (rpidSet.has(String(sub.rpid))) {
                  continue
                }
                rpidSet.add(String(sub.rpid))
                const subCmt = mapReplyItem(sub, bvid)
                allComments.push(subCmt)
                this.statsSub++
                this.pushStats(subCmt)
              }
            } else {
              let subPage = 1
              while (this.exporting && !this.shouldCancel) {
                if (subPage === 1 || subPage % 5 === 0) {
                  this.addLog(`  正在抓取主评论 ${reply.rpid} 的子评论第 ${subPage} 页...`, 'info')
                }
                await delay(getDelay())
                let subInfo: any
                try {
                  subInfo = await fetchSubCommentsPage(oid, reply.rpid, subPage)
                } catch (error) {
                  const message = error instanceof Error ? error.message : String(error)
                  this.addLog(`  子评论抓取异常: ${message}`, 'error')
                  break
                }
                if (!subInfo || subInfo.code !== 0) {
                  break
                }
                const subReplies = subInfo.data.replies || []
                if (!subReplies.length) {
                  break
                }
                for (const sub of subReplies) {
                  if (rpidSet.has(String(sub.rpid))) {
                    continue
                  }
                  rpidSet.add(String(sub.rpid))
                  const subCmt = mapReplyItem(sub, bvid)
                  allComments.push(subCmt)
                  this.statsSub++
                  this.pushStats(subCmt)
                }
                if (subReplies.length < 20) {
                  break
                }
                subPage++
              }
            }
          }
          mainCountFetched++
          if (limit && mainCountFetched >= limit) {
            this.addLog(`已达到设定的主评论获取上限 (${limit}条)。`, 'warn')
            if (stopOnLimit) {
              this.shouldCancel = true
            }
            break
          }
        }
        if (!hasNewComments && currentReplies.length) {
          maxTryCount++
          this.addLog(`本页获取到的全部评论皆为重复数据 (第 ${maxTryCount} 次)...`, 'warn')
          if (maxTryCount >= 5) {
            this.addLog('连续 5 次获取到重复数据，停止抓取，防止陷入死循环。', 'warn')
            break
          }
        } else {
          maxTryCount = 0
        }
        this.updateProgress(this.totalComments, totalCount)
        if (this.shouldCancel) {
          break
        }
        await delay(getDelay())
        if (!paginationStr || cmtInfo.data.cursor?.is_end) {
          this.addLog('已到达主评论底部。', 'success')
          break
        }
      }
      return allComments
    },
    async exportUpComments(
      mid: string,
      upPages: number,
      skipPages: number,
      includeSub: boolean,
      limitPerVideo: number,
      delayMs: number,
      useRandomDelay: boolean,
    ): Promise<CommentRecord[]> {
      let imgKey: string | undefined
      let subKey: string | undefined
      try {
        this.addLog('正在解析 Wbi Key...', 'info')
        const keys = await getCachedWbiKeys()
        imgKey = keys.imgKey
        subKey = keys.subKey
        this.addLog('Wbi Key 解析成功。', 'success')
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        this.addLog(`获取 Wbi Key 失败: ${message}。将直接请求可能受限的 API。`, 'warn')
      }
      const videos: any[] = []
      const order = this.upOrder
      const startPage = skipPages + 1
      const endPage = skipPages + upPages
      for (let pageNum = startPage; pageNum <= endPage; pageNum++) {
        if (this.shouldCancel) {
          break
        }
        this.addLog(`正在抓取 UP主 投稿列表第 ${pageNum} 页...`, 'info')
        let listInfo: any
        try {
          listInfo = await fetchUpVideosPage(mid, pageNum, order, imgKey, subKey)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          this.addLog(`请求投稿列表第 ${pageNum} 页异常: ${message}`, 'error')
          break
        }
        if (!listInfo || listInfo.code !== 0) {
          this.addLog(`抓取投稿列表失败: ${listInfo?.message || '空响应'}`, 'error')
          break
        }
        const vlist = listInfo.data?.list?.vlist
        if (!vlist?.length) {
          this.addLog('没有更多视频了。', 'info')
          break
        }
        videos.push(...vlist)
        await delay(useRandomDelay ? randomDelay(delayMs) : delayMs)
      }
      this.addLog(`共成功获取到 ${videos.length} 个视频。准备启动批量导出评论...`, 'success')
      const allComments: CommentRecord[] = []
      const totalVideos = videos.length
      for (let i = 0; i < totalVideos; i++) {
        if (this.shouldCancel) {
          break
        }
        const video = videos[i]
        this.addLog('========================================', 'info')
        this.addLog(
          `[视频 ${i + 1}/${totalVideos}] 正在导出: ${video.title} (BVID: ${video.bvid})`,
          'info',
        )
        this.progressTitle = `UP 视频批量导出中... [视频 ${i + 1}/${totalVideos}]`
        try {
          const comments = await this.exportVideoComments(
            String(video.aid),
            video.bvid,
            3,
            includeSub,
            limitPerVideo,
            delayMs,
            { stopOnLimit: false, useRandomDelay },
          )
          allComments.push(...comments)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          this.addLog(`视频 ${video.bvid} 导出失败: ${message}`, 'error')
        }
        await delay((useRandomDelay ? randomDelay(delayMs) : delayMs) * 2)
      }
      return allComments
    },
    async startVideoExport() {
      if (this.exporting) {
        return
      }
      const parsed = parseOidInput(this.videoBvid)
      if (!parsed) {
        alert('请输入合法的 BV 号或视频链接！')
        return
      }
      const limit = this.videoLimit || 0
      const delayMs = Math.max(200, this.videoDelay || 600)
      this.resetStats()
      this.exporting = true
      this.shouldCancel = false
      this.progressTitle = '视频评论导出中...'
      this.exportStartTime = Date.now()
      try {
        const comments = await this.exportVideoComments(
          parsed.oid,
          parsed.bvid,
          parseInt(this.videoOrder),
          this.videoSubcomments,
          limit,
          delayMs,
          { useRandomDelay: this.videoRandomDelay },
        )
        this.exporting = false
        if (this.shouldCancel) {
          this.addLog('导出已被取消。', 'warn')
        } else {
          this.addLog('导出顺利完成！正在保存文件...', 'success')
          const title = getFriendlyTitle()
          const filename = sanitizeFilename(`${title}_${parsed.bvid}_评论.csv`)
          this.downloadCSV(comments, filename)
          this.currentExportedComments = comments
          this.currentFilename = filename
          this.showDashboard = true
        }
      } catch (error) {
        this.exporting = false
        const message = error instanceof Error ? error.message : String(error)
        this.addLog(`发生严重错误: ${message}`, 'error')
      }
    },
    async startUpExport() {
      if (this.exporting) {
        return
      }
      const mid = parseMidInput(this.upMid)
      if (!mid) {
        alert('请输入合法的 UP 主 Mid 或主页链接！')
        return
      }
      const pages = this.upPages || 3
      const skip = this.upSkip || 0
      const limit = this.upVideoLimit || 0
      const delayMs = Math.max(200, this.upDelay || 600)
      this.resetStats()
      this.exporting = true
      this.shouldCancel = false
      this.progressTitle = 'UP 视频批量导出中...'
      this.exportStartTime = Date.now()
      try {
        const comments = await this.exportUpComments(
          mid,
          pages,
          skip,
          this.upSubcomments,
          limit,
          delayMs,
          this.upRandomDelay,
        )
        this.exporting = false
        if (this.shouldCancel) {
          this.addLog('批量导出已被取消。', 'warn')
        } else {
          this.addLog('批量导出顺利完成！正在保存文件...', 'success')
          const upName = this.getUpName()
          const filename = sanitizeFilename(`UP主_${upName || mid}_视频评论.csv`)
          this.downloadCSV(comments, filename)
          this.currentExportedComments = comments
          this.currentFilename = filename
          this.showDashboard = true
        }
      } catch (error) {
        this.exporting = false
        const message = error instanceof Error ? error.message : String(error)
        this.addLog(`批量导出发生严重错误: ${message}`, 'error')
      }
    },
    getUpName() {
      const el = dq('#h-name, .h-name, .nickname') as HTMLElement
      return el ? el.innerText.trim() : ''
    },
    formatDuration(ms: number) {
      const totalSec = Math.floor(ms / 1000)
      const m = Math.floor(totalSec / 60)
      const s = totalSec % 60
      return m > 0 ? `${m}分${s}秒` : `${s}秒`
    },
    downloadCSV(comments: CommentRecord[], filename: string) {
      if (!comments.length) {
        alert('没有可导出的评论数据。')
        return
      }
      const csv = `\uFEFF${this.buildCSV(comments)}`
      DownloadPackage.single(filename, new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
      Toast.success(`共 ${comments.length} 条评论已导出。`, '导出评论区', 5000)
    },
    buildCSV(comments: CommentRecord[]) {
      const headers = [
        'bvid',
        'upname',
        'sex',
        'content',
        'pictures',
        'rpid',
        'oid',
        'mid',
        'parent',
        'fans_grade',
        'ctime',
        'like',
        'level',
        'location',
      ]
      const lines = comments.map(cmt =>
        [
          cmt.bvid,
          cmt.upname,
          cmt.sex,
          cmt.content,
          cmt.pictures,
          cmt.rpid,
          cmt.oid,
          cmt.mid,
          cmt.parent,
          cmt.fans_grade,
          cmt.ctime,
          cmt.like,
          cmt.level,
          cmt.location,
        ]
          .map(escapeCSVField)
          .join(','),
      )
      return `${headers.join(',')}\r\n${lines.join('\r\n')}\r\n`
    },
    downloadAgain() {
      this.downloadCSV(this.currentExportedComments, this.currentFilename)
    },
  },
})
</script>

<style lang="scss">
.export-comment-popup {
  top: 100px;
  left: 50%;
  transform: translateX(-50%) scale(0.95);
  transition: 0.2s ease-out;
  width: 440px;
  max-width: calc(100vw - 40px);
  &.open {
    transform: translateX(-50%);
  }
}
.export-comment-panel {
  background-color: var(--be-color-popup-bg, #fff);
  color: var(--be-color-text, #18191c);
  border-radius: 12px;
  border: 1px solid var(--be-color-border, #8882);
  box-sizing: border-box;
  box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.05);
  padding: 14px;
  max-height: calc(100vh - 140px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  text-align: left;
  & > .tab-selectors,
  & > .tab-content,
  & > .progress-overlay,
  & > .dashboard-overlay {
    flex-shrink: 0;
  }
  .export-comment-panel-header {
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--be-color-border, rgba(0, 0, 0, 0.08));
    padding-bottom: 10px;
    margin-bottom: 12px;
    .title {
      flex-grow: 1;
      font-size: 16px;
      font-weight: 700;
      color: var(--theme-color, #fb7299);
    }
    .close-btn {
      cursor: pointer;
      color: var(--be-color-text-secondary, #9499a0);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      &:hover {
        color: var(--theme-color, #fb7299);
        background: var(--theme-color-10, rgba(251, 114, 153, 0.1));
      }
    }
  }
  .tab-selectors {
    display: flex;
    background: var(--be-color-background-20, rgba(0, 0, 0, 0.04));
    border-radius: 8px;
    padding: 3px;
    gap: 4px;
    margin-bottom: 14px;
    .tab-selector {
      flex: 1;
      text-align: center;
      padding: 6px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border-radius: 6px;
      color: var(--be-color-text-secondary, #9499a0);
      user-select: none;
      &.active {
        background: var(--be-color-card-bg, #fff);
        color: var(--theme-color, #fb7299);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
      }
    }
  }
  .tab-content {
    display: flex;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
  }
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    label {
      font-size: 12px;
      font-weight: 600;
      color: var(--be-color-text-secondary, #61666d);
    }
    input[type='text'],
    input[type='number'] {
      background: var(--be-color-background-20, rgba(0, 0, 0, 0.02));
      border: 1px solid var(--be-color-border, rgba(0, 0, 0, 0.12));
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 13px;
      outline: none;
      transition: all 0.2s;
      color: var(--be-color-text, #18191c);
      &:focus {
        border-color: var(--theme-color, #fb7299);
        background: var(--be-color-card-bg, #fff);
        box-shadow: 0 0 0 3px var(--theme-color-20, rgba(251, 114, 153, 0.2));
      }
    }
  }
  .form-row {
    display: flex;
    gap: 10px;
    .form-group.half {
      flex: 1;
      width: 50%;
    }
  }
  .segmented-control {
    display: flex;
    background: var(--be-color-background-20, rgba(0, 0, 0, 0.04));
    border-radius: 6px;
    padding: 2px;
    gap: 2px;
    .segmented-item {
      flex: 1;
      cursor: pointer;
      text-align: center;
      position: relative;
      input {
        position: absolute;
        opacity: 0;
        height: 0;
        width: 0;
      }
      span {
        display: block;
        padding: 6px;
        font-size: 12px;
        font-weight: 600;
        color: var(--be-color-text-secondary, #9499a0);
        border-radius: 4px;
        transition: all 0.2s;
        user-select: none;
      }
      input:checked + span {
        background: var(--be-color-card-bg, #fff);
        color: var(--theme-color, #fb7299);
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
      }
    }
  }
  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--be-color-text-secondary, #61666d);
    cursor: pointer;
    user-select: none;
    input {
      accent-color: var(--theme-color, #fb7299);
      width: 14px;
      height: 14px;
    }
  }
  .action-btn {
    width: 100%;
    margin-top: 6px;
    border: none;
    border-radius: 8px;
    padding: 10px 16px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    outline: none;
    transition: all 0.2s;
    &.primary-btn {
      background: var(--theme-color, #fb7299);
      color: #fff;
      &:hover:not(:disabled) {
        filter: brightness(1.08);
      }
      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
    &.danger-btn {
      background: #ff4d4f;
      color: #fff;
      &:hover {
        background: #ff7875;
      }
    }
  }
  .text-btn {
    background: transparent;
    border: none;
    color: var(--theme-color, #00aeec);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  // 进度面板
  .progress-overlay {
    display: flex;
    flex-direction: column;
    gap: 12px;
    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--be-color-border, rgba(0, 0, 0, 0.08));
      padding-bottom: 6px;
      h4 {
        margin: 0;
        font-size: 14px;
        color: var(--theme-color, #fb7299);
        font-weight: 700;
      }
      .speed {
        font-size: 11px;
        color: var(--be-color-text-secondary, #9499a0);
        font-weight: 600;
      }
    }
    .progress-bar-container {
      background: var(--be-color-background-20, rgba(0, 0, 0, 0.06));
      height: 6px;
      border-radius: 10px;
      overflow: hidden;
      .progress-bar-fill {
        background: linear-gradient(
          90deg,
          var(--theme-color, #fb7299),
          var(--theme-color-60, #ff9eb6)
        );
        height: 100%;
        border-radius: 10px;
        width: 0%;
        transition: width 0.2s ease;
      }
    }
    .stats-summary {
      display: flex;
      gap: 16px;
      font-size: 12px;
      font-weight: 600;
      color: var(--be-color-text-secondary, #61666d);
      .badge {
        background: var(--theme-color-10, rgba(251, 114, 153, 0.1));
        color: var(--theme-color, #fb7299);
        padding: 2px 6px;
        border-radius: 20px;
        font-weight: 700;
      }
    }
    .console-log {
      background: var(--be-color-background-20, rgba(0, 0, 0, 0.03));
      border: 1px solid var(--be-color-border, rgba(0, 0, 0, 0.05));
      border-radius: 8px;
      padding: 10px;
      font-family: monospace;
      font-size: 11px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 5px;
      height: 140px;
      .log-line {
        word-break: break-all;
        line-height: 1.3;
        &.info {
          color: var(--be-color-text-secondary, #61666d);
        }
        &.success {
          color: #2ecc71;
          font-weight: 600;
        }
        &.error {
          color: #e74c3c;
          font-weight: 600;
        }
        &.warn {
          color: #f39c12;
        }
      }
    }
  }
  // 统计面板
  .dashboard-overlay {
    display: flex;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--be-color-border, rgba(0, 0, 0, 0.08));
      padding-bottom: 6px;
      h4 {
        margin: 0;
        font-size: 14px;
        color: var(--theme-color, #fb7299);
        font-weight: 700;
      }
    }
    .dash-duration {
      font-size: 11px;
      color: var(--be-color-text-secondary, #9499a0);
      font-weight: 600;
      text-align: center;
      padding: 2px 0;
    }
    .dashboard-summary-cards {
      display: flex;
      gap: 8px;
      .summary-card {
        flex: 1;
        background: var(--be-color-background-20, rgba(0, 0, 0, 0.02));
        border: 1px solid var(--theme-color-20, rgba(251, 114, 153, 0.15));
        border-radius: 10px;
        padding: 10px 4px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        .card-num {
          font-size: 15px;
          font-weight: 800;
          color: var(--theme-color, #fb7299);
        }
        .card-label {
          font-size: 9px;
          color: var(--be-color-text-secondary, #9499a0);
          font-weight: 600;
        }
      }
    }
    .dashboard-charts {
      display: flex;
      flex-direction: column;
      gap: 12px;
      .chart-section {
        background: var(--be-color-background-10, rgba(0, 0, 0, 0.01));
        border: 1px solid var(--be-color-border, rgba(0, 0, 0, 0.04));
        border-radius: 10px;
        padding: 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        h5 {
          margin: 0;
          font-size: 11px;
          font-weight: 700;
          color: var(--be-color-text-secondary, #61666d);
        }
        .no-data {
          font-size: 11px;
          color: var(--be-color-text-secondary, #9499a0);
          text-align: center;
          padding: 6px 0;
        }
      }
      .chart-section-row {
        display: flex;
        gap: 8px;
        .chart-section.half {
          flex: 1;
          width: 50%;
        }
      }
      .chart-container {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .chart-bar-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 10px;
        .chart-bar-label {
          width: 50px;
          text-overflow: ellipsis;
          overflow: hidden;
          white-space: nowrap;
          font-weight: 600;
        }
        .chart-bar-bg {
          flex-grow: 1;
          background: var(--be-color-background-20, rgba(0, 0, 0, 0.04));
          height: 10px;
          border-radius: 6px;
          overflow: hidden;
          .chart-bar-fill {
            background: linear-gradient(
              90deg,
              var(--theme-color, #fb7299),
              var(--theme-color-40, #ff9eb6)
            );
            height: 100%;
            border-radius: 6px;
            transition: width 0.3s ease;
          }
        }
        .chart-bar-val {
          width: 70px;
          text-align: right;
          font-weight: 700;
          color: var(--be-color-text-secondary, #61666d);
        }
      }
      .level-stats-container {
        display: flex;
        flex-direction: column;
        gap: 4px;
        .level-row {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 10px;
          .level-label {
            width: 28px;
            font-size: 9px;
            font-weight: 700;
            padding: 1px 3px;
            border-radius: 3px;
            text-align: center;
            color: #fff;
            &.lv1 {
              background: #95ddb2;
            }
            &.lv2 {
              background: #92d1e5;
            }
            &.lv3 {
              background: #ffb37c;
            }
            &.lv4 {
              background: #ff8e29;
            }
            &.lv5 {
              background: #ee6363;
            }
            &.lv6 {
              background: #ff0000;
            }
          }
          .level-bar-bg {
            flex-grow: 1;
            background: var(--be-color-background-20, rgba(0, 0, 0, 0.04));
            height: 8px;
            border-radius: 4px;
            overflow: hidden;
            .level-bar-fill {
              height: 100%;
              border-radius: 4px;
              transition: width 0.3s ease;
              &.lv1 {
                background: #95ddb2;
              }
              &.lv2 {
                background: #92d1e5;
              }
              &.lv3 {
                background: #ffb37c;
              }
              &.lv4 {
                background: #ff8e29;
              }
              &.lv5 {
                background: #ee6363;
              }
              &.lv6 {
                background: #ff0000;
              }
            }
          }
          .level-val {
            width: 54px;
            text-align: right;
            font-weight: 700;
            color: var(--be-color-text-secondary, #61666d);
            white-space: nowrap;
          }
        }
      }
      .gender-stats-container {
        display: flex;
        justify-content: space-around;
        align-items: center;
        height: 100%;
        padding: 6px 0;
        .gender-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
          font-size: 10px;
          font-weight: 600;
          &.male {
            color: #00aeec;
          }
          &.female {
            color: #fb7299;
          }
          &.secret {
            color: var(--be-color-text-secondary, #9499a0);
          }
          .g-label {
            font-size: 11px;
            font-weight: 700;
          }
          .g-pct {
            font-size: 13px;
            font-weight: 800;
          }
          .g-count {
            font-size: 9px;
            color: var(--be-color-text-secondary, #9499a0);
          }
        }
      }
    }
  }
}
</style>
