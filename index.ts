import { defineComponentMetadata } from '@/components/define'
import { hasVideo } from '@/core/spin-query'
import { matchUrlPattern } from '@/core/utils'
import { videoUrls } from '@/core/utils/urls'
import { options } from './options'

const spaceUrlPattern = /^https:\/\/space\.bilibili\.com\//

export const component = defineComponentMetadata({
  name: 'exportComment',
  displayName: '导出评论区',
  entry: none,
  widget: {
    component: () => import('./Widget.vue').then(m => m.default),
    condition: () => hasVideo() || matchUrlPattern(spaceUrlPattern),
  },
  tags: [componentsTags.video, componentsTags.utils],
  urlInclude: [...videoUrls, spaceUrlPattern],
  options,
})
