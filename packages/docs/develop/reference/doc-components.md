---
title: Documentation Components
description: Guide to using custom Vue components in Pixelflare documentation
---

<script setup>
import NextSteps from '../../.vitepress/components/NextSteps.vue'
import Tabs from '../../.vitepress/components/Tabs.vue'
import TabList from '../../.vitepress/components/TabList.vue'
import TabPanel from '../../.vitepress/components/TabPanel.vue'
import Callout from '../../.vitepress/components/Callout.vue'
</script>

# Documentation Components

This page demonstrates the custom Vue components available in our documentation.

## Callout Component

Enhanced callout boxes with icons for drawing attention to important information.

### Usage

```vue
<Callout type="tip" title="Pro Tip">
This is a helpful tip for users!
</Callout>
```

### Examples

<Callout type="info" title="Information">
This is an informational callout with the default info icon.
</Callout>

<Callout type="tip" title="Helpful Tip">
Use this for tips and best practices.
</Callout>

<Callout type="warning" title="Warning">
Important warnings that users should be aware of.
</Callout>

<Callout type="danger" title="Critical">
Critical information that requires immediate attention.
</Callout>

<Callout type="success" title="Success">
Positive confirmation or success messages.
</Callout>

### Custom Icons

<Callout type="info" title="Custom Icon" icon="lucide:rocket">
You can override the default icon with any Lucide icon.
</Callout>

## Tabs Component

Perfect for showing code examples in multiple languages or platforms.

### Usage

```vue-html
<Tabs>
  <template #default="{ activeTab, setActiveTab }">
    <TabList :tabs="[
      { label: 'JavaScript', icon: '📜' },
      { label: 'TypeScript', icon: '📘' }
    ]" />

    <TabPanel :index="0">
      JavaScript content here
    </TabPanel>

    <TabPanel :index="1">
      TypeScript content here
    </TabPanel>
  </template>
</Tabs>
```

### Example

<Tabs :defaultTab="0">
  <TabList
    :tabs="[
      { label: 'Bash', icon: '🐧' },
      { label: 'PowerShell', icon: '💻' },
      { label: 'Node.js', icon: '🟢' }
    ]"
  />

  <TabPanel :index="0">

```bash
# Clone the repository
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

  </TabPanel>

  <TabPanel :index="1">

```powershell
# Clone the repository
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

  </TabPanel>

  <TabPanel :index="2">

```javascript
// Using the Pixelflare SDK
import { Pixelflare } from '@pixelflare/sdk';

const client = new Pixelflare({
  apiKey: 'your-api-key',
  endpoint: 'https://your-instance.com',
});

// Upload an image
await client.upload({
  file: imageFile,
  visibility: 'public',
});
```

  </TabPanel>
</Tabs>

## Next Steps Component

Guide users to related pages with smart navigation cards.

### Usage

```vue
<NextSteps
  title="What's Next?"
  :steps="[
    {
      title: 'Deploy to Production',
      description: 'Learn how to deploy your instance',
      link: '/deploy',
      icon: 'lucide:rocket',
      type: 'primary',
    },
    {
      title: 'Configure Features',
      description: 'Set up authentication, analytics, and more',
      link: '/deploy/config',
      icon: 'lucide:settings',
    },
  ]"
/>
```

### Example

<NextSteps
  title="Explore More"
  :steps="[
    {
      title: 'Component Library',
      description: 'Browse all available Svelte components',
      link: '/develop/reference/components',
      icon: 'lucide:package',
      type: 'primary'
    },
    {
      title: 'TypeScript Types',
      description: 'View TypeScript type definitions',
      link: '/develop/reference/typescript-types',
      icon: 'lucide:file-type'
    },
    {
      title: 'Configuration',
      description: 'Learn about configuration options',
      link: '/develop/reference/configuration-constants',
      icon: 'lucide:settings'
    }
  ]"
/>

## Markdown Containers

VitePress also supports built-in markdown containers:

::: info
This is an info box using markdown syntax.
:::

::: tip
This is a tip using markdown syntax.
:::

::: warning
This is a warning using markdown syntax.
:::

::: danger
This is a danger box using markdown syntax.
:::

## Component Props

### Callout Props

| Prop    | Type                                                              | Default   | Description             |
| ------- | ----------------------------------------------------------------- | --------- | ----------------------- |
| `type`  | `'info' \| 'tip' \| 'warning' \| 'danger' \| 'note' \| 'success'` | `'info'`  | The callout variant     |
| `title` | `string`                                                          | Type name | Custom title text       |
| `icon`  | `string`                                                          | Auto      | Custom Lucide icon name |

### Tabs Props

| Prop         | Type      | Default            | Description                     |
| ------------ | --------- | ------------------ | ------------------------------- |
| `defaultTab` | `number`  | `0`                | Initially active tab index      |
| `persist`    | `boolean` | `false`            | Save active tab to localStorage |
| `storageKey` | `string`  | `'vitepress-tabs'` | localStorage key name           |

### NextSteps Props

| Prop    | Type         | Description                           |
| ------- | ------------ | ------------------------------------- |
| `steps` | `NextStep[]` | Array of navigation items             |
| `title` | `string`     | Section title (default: "Next Steps") |

#### NextStep Interface

```typescript
interface NextStep {
  title: string; // Card title
  description: string; // Card description
  link: string; // Target URL
  icon?: string; // Optional Lucide icon
  type?: 'primary' | 'secondary'; // Visual emphasis
}
```
