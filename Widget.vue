<template>
  <DefaultWidget
    ref="button"
    name="导出评论区"
    icon="mdi-comment-text-multiple-outline"
    @click="togglePanel()"
  />
</template>

<script lang="ts">
import { DefaultWidget } from '@/ui'

let panel: (Vue & { open: boolean }) | null = null

export default Vue.extend({
  components: {
    DefaultWidget,
  },
  methods: {
    async createPanel() {
      if (panel) {
        return
      }
      const ExportComment = (await import('./ExportComment.vue')).default
      const Constructor = Vue.extend(ExportComment)
      panel = new Constructor({
        propsData: { triggerElement: this.$refs.button },
      }).$mount() as Vue & { open: boolean }
      document.body.insertAdjacentElement('beforeend', panel.$el)
    },
    async togglePanel() {
      await this.createPanel()
      if (panel) {
        panel.open = !panel.open
      }
    },
  },
})
</script>
