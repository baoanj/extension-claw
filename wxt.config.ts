import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Claw - Script Executor',
    description: 'Execute custom JavaScript on any webpage with DOM element tagging',
    permissions: [
      'sidePanel',
      'activeTab',
      'scripting',
      'tabs',
      'storage'
    ],
    host_permissions: ['<all_urls>'],
    side_panel: {
      default_path: 'sidepanel.html'
    },
    action: {
      default_title: 'Open Claw Script Executor'
    },
    web_accessible_resources: [
      {
        resources: ['claw-main-world.js'],
        matches: ['<all_urls>']
      }
    ]
  }
});