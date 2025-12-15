<script setup lang="ts">
import { useData } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import Breadcrumbs from '../components/Breadcrumbs.vue';

const { Layout } = DefaultTheme;
const { frontmatter } = useData();
</script>

<template>
  <Layout>
    <!-- Add breadcrumbs before content -->
    <template #doc-before>
      <Breadcrumbs v-if="!frontmatter.breadcrumbs" />
    </template>
  </Layout>
</template>
