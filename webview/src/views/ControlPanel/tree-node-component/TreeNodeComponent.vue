<script setup lang="ts">
import InvisibleIcon from "/public/icons/invisible.svg";
import VisibleIcon from "/public/icons/visible.svg";
import { urdfStore, setLinkVisibility, type LinkTreeNode } from '@/stores/urdf-store';

defineProps<{ node: LinkTreeNode }>();
</script>

<template>
  <li>
    <div class="flex items-center justify-between w-full p-0" @mouseenter="urdfStore.hoveredLinkName = node.name"
      @mouseleave="urdfStore.hoveredLinkName = null">
      <span :class="{ 'link-hovered': urdfStore.hoveredLinkName === node.name }">{{ node.name }}</span>
      <label class="du-toggle du-toggle-sm text-primary bg-transparent">
        <input type="checkbox" :checked="urdfStore.linkVisibility[node.name]" @change="setLinkVisibility(node.name, ($event.target as HTMLInputElement).checked)" />
        <InvisibleIcon aria-label="disabled" class="w-4 h-4" />
        <VisibleIcon aria-label="enabled" class="w-4 h-4" />
      </label>
    </div>
    <ul v-if="node.children.length > 0">
      <TreeNodeComponent v-for="child in node.children" :key="child.name" :node="child" />
    </ul>
  </li>
</template>

