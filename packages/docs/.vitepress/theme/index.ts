import DefaultTheme from 'vitepress/theme';
import MermaidLayout from './MermaidLayout.vue';
import LayoutWithSkip from './LayoutWithSkip.vue';
import GitHubFileEmbed from '../components/GitHubFileEmbed.vue';
import SponsorsAndContributors from '../components/SponsorsAndContributors.vue';
import NextSteps from '../components/NextSteps.vue';
import Tabs from '../components/Tabs.vue';
import TabList from '../components/TabList.vue';
import TabPanel from '../components/TabPanel.vue';
import Callout from '../components/Callout.vue';
import './custom.css';
import type { Theme } from 'vitepress';

export default {
  extends: DefaultTheme,
  Layout: MermaidLayout,
  enhanceApp({ app }) {
    // Existing components
    app.component('GitHubFileEmbed', GitHubFileEmbed);
    app.component('SponsorsAndContributors', SponsorsAndContributors);

    // New components
    app.component('NextSteps', NextSteps);
    app.component('Tabs', Tabs);
    app.component('TabList', TabList);
    app.component('TabPanel', TabPanel);
    app.component('Callout', Callout);
  },
} satisfies Theme;
