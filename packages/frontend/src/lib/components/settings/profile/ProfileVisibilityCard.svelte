<script lang="ts">
  import { onMount } from 'svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { getProfile, updateProfile } from '$lib/api/client';
  import type { ProfileResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';

  let profile = $state<ProfileResource | null>(null);
  let loading = $state(true);
  let saving = $state(false);

  onMount(async () => {
    try {
      profile = await getProfile();
    } catch (error) {
      handleError(error, {
        operation: 'load profile',
        component: 'ProfileVisibilityCard',
        toast: 'Failed to load profile',
      });
    } finally {
      loading = false;
    }
  });

  async function handleVisibilityChange() {
    if (!profile || saving) return;

    saving = true;
    try {
      profile = await updateProfile({
        name: profile.name || null,
        profile_picture: profile.profile_picture || null,
        bio: profile.bio || null,
        website: profile.website || null,
        github: profile.github || null,
        profile_visibility: profile.profile_visibility || null,
      });

      toast.success('Profile visibility updated');
    } catch (error) {
      handleError(error, {
        operation: 'update profile visibility',
        component: 'ProfileVisibilityCard',
        toast: 'Failed to update profile visibility',
      });
    } finally {
      saving = false;
    }
  }
</script>

<SettingsCard
  id="profile-visibility"
  title={t(m.profile_visibility)}
  description="Control whether your public profile is accessible to others. When set to private, your profile page will not be viewable."
>
  {#if loading}
    <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
      <span class="loading loading-spinner"></span>
      <span>{t(m.profile_loadingProfile)}</span>
    </div>
  {:else if profile}
    <div class="mt-4">
      <div class="mb-2">
        <span class="text-sm font-medium">{t(m.profile_visibility)}</span>
      </div>
      <select
        id="profile-visibility"
        bind:value={profile.profile_visibility}
        onchange={handleVisibilityChange}
        disabled={saving}
        class="select select-bordered w-full max-w-xs"
      >
        <option value="public">{t(m.profile_visibilityPublic)}</option>
        <option value="private">{t(m.profile_visibilityPrivate)}</option>
      </select>
      {#if saving}
        <div class="mt-2">
          <span class="text-sm opacity-70 flex items-center gap-2">
            <span class="loading loading-spinner loading-xs"></span>
            Saving...
          </span>
        </div>
      {/if}
    </div>
  {/if}
</SettingsCard>
