<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';
import { useData } from 'vitepress';

const { Layout } = DefaultTheme;
const { page } = useData();
</script>

<template>
  <div class="layout-wrapper">
    <a href="#VPContent" class="skip-to-content">
      Skip to content
    </a>
    <Layout />
  </div>
</template>

<style>
.skip-to-content {
  position: absolute;
  top: -100px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 0.75rem 1.5rem;
  background: var(--vp-c-brand-1);
  color: white;
  font-weight: 600;
  border-radius: 8px;
  text-decoration: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: top 0.3s ease;
}

.skip-to-content:focus {
  top: 1rem;
  outline: 3px solid var(--vp-c-brand-2);
  outline-offset: 2px;
}

.skip-to-content:focus-visible {
  top: 1rem;
}
</style>
