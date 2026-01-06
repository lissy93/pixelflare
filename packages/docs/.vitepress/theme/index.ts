import DefaultTheme from 'vitepress/theme';
import MermaidLayout from './MermaidLayout.vue';
import GitHubFileEmbed from '../components/GitHubFileEmbed.vue';
import SponsorsAndContributors from '../components/SponsorsAndContributors.vue';
import './custom.css';
import type { Theme } from 'vitepress';

export default {
  extends: DefaultTheme,
  Layout: MermaidLayout,
  enhanceApp({ app }) {
    app.component('GitHubFileEmbed', GitHubFileEmbed);
    app.component('SponsorsAndContributors', SponsorsAndContributors);
  },
} satisfies Theme;
