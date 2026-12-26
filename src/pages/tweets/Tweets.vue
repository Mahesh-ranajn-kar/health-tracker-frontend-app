<template>
  <section class="community" aria-labelledby="community-title">
    <header class="community-heading">
      <h1 id="community-title">Community</h1>
      <p>Share your progress and encourage other PulseTrack members.</p>
    </header>

    <a-card class="composer">
      <form class="composer-form" @submit.prevent="publish">
        <a-avatar class="member-avatar" :src="currentUser?.profileImage || undefined">
          {{ currentUser?.name?.charAt(0) }}
        </a-avatar>
        <div class="composer-body">
          <a-textarea
            v-model:value="draft"
            aria-label="Community update"
            placeholder="What progress would you like to share?"
            :maxlength="500"
            :auto-size="{ minRows: 3, maxRows: 8 }"
            :disabled="saving"
            show-count
          />
          <a-button type="primary" html-type="submit" :loading="saving" :disabled="!draft.trim() || loading">Post update</a-button>
        </div>
      </form>
    </a-card>

    <a-alert v-if="feedError" :message="feedError" type="error" show-icon>
      <template #action><a-button size="small" @click="loadFeed(Boolean(nextPost))">Retry</a-button></template>
    </a-alert>
    <a-skeleton v-if="loading && !posts.length" active avatar />
    <a-empty v-else-if="!feedError && !posts.length" description="No posts yet" />

    <a-alert v-if="focusedError" :message="focusedError" type="warning" show-icon />
    <a-card v-for="post in displayedPosts" :key="post.id" :id="`post-${post.id}`" class="post-card"
      :class="{ 'focused-post': post.id === Number(route.query.postId) }">
      <article :aria-label="`Post by ${post.author.name}`">
        <header class="post-heading">
          <a-avatar class="member-avatar" :src="post.author.profileImage || undefined">{{ post.author.name.charAt(0) }}</a-avatar>
          <div class="post-author">
            <strong>{{ post.author.name }}</strong>
            <time :datetime="post.createdAt">{{ formatDateTime(post.createdAt) }}</time>
          </div>
          <a-popconfirm v-if="canDelete(post)" title="Delete this post and its replies?" ok-text="Delete" @confirm="removePost(post)">
            <a-button type="text" danger aria-label="Delete post"><i class="fa-regular fa-trash-can" aria-hidden="true" /></a-button>
          </a-popconfirm>
        </header>
        <p class="post-content">{{ post.content }}</p>
        <footer class="post-actions">
          <a-button
            type="text"
            :class="{ liked: post.liked }"
            :aria-label="post.liked ? 'Unlike post' : 'Like post'"
            :aria-pressed="post.liked"
            :loading="liking.has(post.id)"
            @click="toggleLike(post)"
          >
            <i :class="post.liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'" aria-hidden="true" />
            {{ post.likesCount }}
          </a-button>
          <a-button type="text" @click="openComments(post)">
            <i class="fa-regular fa-comment" aria-hidden="true" />
            {{ post.commentsCount }} {{ post.commentsCount === 1 ? 'reply' : 'replies' }}
          </a-button>
        </footer>
      </article>
    </a-card>

    <a-button v-if="nextPost && !feedError" class="load-more" :loading="loading" @click="loadFeed(true)">Load more posts</a-button>

    <a-modal v-model:open="commentsOpen" title="Replies" :footer="null" @cancel="closeComments">
      <div v-if="activePost" class="thread-original">
        <strong>{{ activePost.author.name }}</strong>
        <p class="post-content">{{ activePost.content }}</p>
      </div>
      <div class="reply-list">
        <a-alert v-if="commentsError" :message="commentsError" type="error" show-icon>
          <template #action><a-button size="small" @click="loadComments(Boolean(nextComment))">Retry</a-button></template>
        </a-alert>
        <a-skeleton v-if="commentsLoading && !comments.length" active avatar />
        <p v-else-if="!commentsError && !comments.length" class="empty-replies">No replies yet.</p>
        <article v-for="comment in comments" :key="comment.id" class="reply">
          <header class="post-heading">
            <a-avatar class="member-avatar" size="small" :src="comment.author.profileImage || undefined">{{ comment.author.name.charAt(0) }}</a-avatar>
            <div class="post-author">
              <strong>{{ comment.author.name }}</strong>
              <time :datetime="comment.createdAt">{{ formatDateTime(comment.createdAt) }}</time>
            </div>
          </header>
          <p class="post-content">{{ comment.content }}</p>
        </article>
        <a-button v-if="nextComment && !commentsError" type="link" :loading="commentsLoading" @click="loadComments(true)">Load more replies</a-button>
      </div>
      <form class="reply-form" @submit.prevent="submitComment">
        <a-textarea
          v-model:value="commentDraft"
          aria-label="Write a reply"
          placeholder="Write a reply…"
          :maxlength="300"
          :rows="2"
          :disabled="commentSaving"
          show-count
        />
        <a-button type="primary" html-type="submit" :loading="commentSaving" :disabled="!commentDraft.trim()">Reply</a-button>
      </form>
    </a-modal>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { message } from 'ant-design-vue'
import { usePulseStore } from '../../stores/pulse.js'
import { isAdminUser } from '../../stores/viewUser.js'
import { formatDateTime } from '../../utils/utils.js'
import { tweetService } from './tweetService.js'

const { currentUser } = storeToRefs(usePulseStore())
const route = useRoute()
const posts = ref([])
const focusedPost = ref(null)
const focusedError = ref('')
const displayedPosts = computed(() => {
  const post = focusedPost.value
  return post && !posts.value.some(item => item.id === post.id) ? [post, ...posts.value] : posts.value
})
let focusVersion = 0

watch(() => route.query.postId, async rawId => {
  const version = ++focusVersion
  const id = Number(rawId)
  focusedPost.value = null
  focusedError.value = ''
  if (!Number.isInteger(id) || id <= 0) return
  try {
    const found = await tweetService.get(id)
    if (version !== focusVersion) return
    focusedPost.value = found
    await nextTick()
    document.getElementById(`post-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  } catch {
    if (version === focusVersion) focusedError.value = 'This post could not be loaded. It may have been deleted.'
  }
}, { immediate: true })
const nextPost = ref(null)
const draft = ref('')
const loading = ref(false)
const saving = ref(false)
const feedError = ref('')
const liking = reactive(new Set())

const commentsOpen = ref(false)
const activePost = ref(null)
const comments = ref([])
const nextComment = ref(null)
const commentDraft = ref('')
const commentsLoading = ref(false)
const commentSaving = ref(false)
const commentsError = ref('')
let threadVersion = 0

function errorText(error, fallback) {
  return error.response?.data?.message || fallback
}

async function loadFeed(more = false) {
  if (loading.value) return
  loading.value = true
  feedError.value = ''
  try {
    const page = await tweetService.list(more ? nextPost.value : undefined)
    posts.value = more ? [...posts.value, ...page.items] : page.items
    nextPost.value = page.nextCursor
  } catch (error) {
    feedError.value = errorText(error, 'Could not load community posts.')
  } finally {
    loading.value = false
  }
}

async function publish() {
  const content = draft.value.trim()
  if (!content || saving.value || loading.value) return
  saving.value = true
  try {
    const post = await tweetService.publish(content)
    posts.value.unshift(post)
    draft.value = ''
  } catch (error) {
    message.error(errorText(error, 'Could not publish your post.'))
  } finally {
    saving.value = false
  }
}

async function toggleLike(post) {
  if (liking.has(post.id)) return
  liking.add(post.id)
  try {
    Object.assign(post, await tweetService.setLike(post.id, !post.liked))
  } catch (error) {
    message.error(errorText(error, 'Could not update your like.'))
  } finally {
    liking.delete(post.id)
  }
}

function canDelete(post) {
  return post.userId === currentUser.value?.id || isAdminUser(currentUser.value)
}

async function removePost(post) {
  try {
    await tweetService.remove(post.id)
    posts.value = posts.value.filter(item => item.id !== post.id)
    if (focusedPost.value?.id === post.id) focusedPost.value = null
  } catch (error) {
    message.error(errorText(error, 'Could not delete the post.'))
  }
}

function openComments(post) {
  threadVersion += 1
  activePost.value = post
  comments.value = []
  nextComment.value = null
  commentDraft.value = ''
  commentsLoading.value = false
  commentSaving.value = false
  commentsOpen.value = true
  loadComments()
}

function closeComments() {
  threadVersion += 1
  activePost.value = null
}

async function loadComments(more = false) {
  if (commentsLoading.value || !activePost.value) return
  const version = threadVersion
  const postId = activePost.value.id
  commentsLoading.value = true
  commentsError.value = ''
  try {
    const page = await tweetService.listComments(postId, more ? nextComment.value : undefined)
    if (version !== threadVersion) return
    const previous = more ? comments.value : []
    const byId = new Map([...previous, ...page.items].map(reply => [reply.id, reply]))
    comments.value = [...byId.values()].sort((a, b) => a.id - b.id)
    nextComment.value = page.nextCursor
  } catch (error) {
    if (version === threadVersion) commentsError.value = errorText(error, 'Could not load replies.')
  } finally {
    if (version === threadVersion) commentsLoading.value = false
  }
}

async function submitComment() {
  const content = commentDraft.value.trim()
  const post = activePost.value
  if (!content || !post || commentSaving.value || commentsLoading.value) return
  const version = threadVersion
  commentSaving.value = true
  try {
    const result = await tweetService.addComment(post.id, content)
    post.commentsCount = result.commentsCount
    if (version === threadVersion) {
      comments.value.push(result.comment)
      commentDraft.value = ''
    }
  } catch (error) {
    message.error(errorText(error, 'Could not publish your reply.'))
  } finally {
    if (version === threadVersion) commentSaving.value = false
  }
}

onMounted(loadFeed)
</script>

<style scoped>
.community { max-width: 720px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.focused-post { outline: 2px solid var(--pt-primary); outline-offset: 2px; }
.community-heading { padding: 2px 0 6px; }
.community-heading h1 { margin: 0; font-size: clamp(24px, 4vw, 32px); line-height: 1.15; letter-spacing: -.025em; }
.community-heading p { margin: 6px 0 0; color: var(--pt-muted); }
.composer-form, .post-heading { display: flex; align-items: flex-start; gap: 12px; }
.composer-body, .post-author { flex: 1; min-width: 0; }
.composer-body, .reply-form { display: grid; gap: 16px; }
.composer-body .ant-btn, .reply-form .ant-btn { justify-self: end; }
.member-avatar { flex-shrink: 0; color: var(--pt-primary); background: var(--pt-primary-soft); }
.post-author { display: grid; gap: 3px; overflow-wrap: anywhere; }
.post-author time, .empty-replies { color: var(--pt-muted); font-size: 13px; }
.post-content { margin: 12px 0; overflow-wrap: anywhere; white-space: pre-wrap; line-height: 1.6; }
.post-actions { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 6px; border-top: 1px solid var(--pt-border); }
.post-actions i { margin-inline-end: 4px; }
.post-actions .liked { color: #e11d48; }
.load-more { justify-self: center; }
.thread-original, .reply { padding: 10px 0; border-bottom: 1px solid var(--pt-border); }
.reply-list { max-height: 38vh; overflow-y: auto; margin: 0 0 16px; }
.empty-replies { margin: 12px 0; }
@media (max-width: 480px) {
  .composer :deep(.ant-card-body), .post-card :deep(.ant-card-body) { padding: 12px; }
  .composer-form { gap: 8px; }
}
</style>
