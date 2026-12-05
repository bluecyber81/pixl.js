<template>
  <section class="game-guide">
    <h4>{{ gameTitle(game, de) }} · {{ game.platform }}</h4>
    <p>{{ de ? game.de : game.en }}</p>
    <a :href="game.source" target="_blank" rel="noopener noreferrer">{{ de ? 'Spielhinweis von Nintendo' : 'Nintendo game guide' }}</a>
    <a v-if="game.editionSource" :href="game.editionSource" target="_blank" rel="noopener noreferrer">{{ de ? 'Nintendo zur Switch 2 Edition' : 'Nintendo Switch 2 Edition details' }}</a>
    <p v-if="game.communityLink">{{ de ? game.communityDe : game.communityEn }}</p>
    <a v-if="game.communityLink" :href="game.communityLink" target="_blank" rel="noopener noreferrer">{{ de ? 'Air Riders Stat Tracker 0.2.0 (Community)' : 'Air Riders Stat Tracker 0.2.0 (community)' }}</a>
  </section>
</template>

<script setup>
import { gameTitle } from '../data/game-guides.js';
defineProps({ game: { type: Object, required: true }, de: Boolean });
</script>

<style scoped>
.game-guide { margin: .85rem 0; padding: .75rem 1rem; background: #edf5f6; border-left: 3px solid #348487; border-radius: 4px; }
h4 { margin: 0; font-size: .9rem; }
p, a { font-size: .82rem; line-height: 1.5; }
p { margin: .35rem 0; }
a { display: inline-block; padding: .35rem 0; margin-right: 1rem; color: #165b70; text-underline-offset: .15em; }
</style>
